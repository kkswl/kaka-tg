"""V3 boundary tests; host doubles never connect to MP, TMDB or 115."""
import ast
import importlib.util
import json
import re
import sys
import threading
import types
import unittest
from enum import Enum
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[3]
PLUGIN = ROOT / "plugins.v3" / "tgsearch115"


class MediaSource(str, Enum):
    TMDB = "themoviedb"
    Douban = "douban"
    Other = "acme.video"


class MediaType(str, Enum):
    MOVIE = "电影"
    TV = "电视剧"
    MUSIC = "音乐"


def resolve_media_identity(media=None, media_source=None, media_id=None):
    """Match the public V3 source/ID validation contract used by our boundary."""
    if media_source is None and media_id is None:
        get = media.get if isinstance(media, dict) else lambda key: getattr(media, key, None)
        media_source, media_id = get("media_source"), get("media_id")
    try:
        source = MediaSource(media_source)
    except (ValueError, TypeError):
        return None, None
    value = str(media_id).strip() if media_id is not None else ""
    return (source, value) if value and value != "0" else (None, None)


class MediaInfo(types.SimpleNamespace):
    def __init__(self, **kwargs):
        super().__init__(**{"names": [], "season_years": {}, **kwargs})


class MetaInfo(types.SimpleNamespace):
    def __init__(self, title="", subtitle=""):
        super().__init__(name=title, title=title, subtitle=subtitle, type=MediaType.MOVIE,
                         year=None, begin_season=None, season_list=[])


class BasePlugin:
    def __init__(self):
        self.data = {}
        self.host_config = {}

    def update_config(self, config):
        self.host_config = dict(config)
        return True

    def get_data(self, key):
        return self.data.get(key)

    def save_data(self, key, value):
        self.data[key] = value


class SubscribeOper:
    records = {}
    writes = []

    def list(self):
        return list(self.records.values())

    def get(self, sid):
        return self.records.get(sid)

    def update(self, sid, payload):
        self.writes.append((sid, payload))


class HistoryOper:
    calls = []

    def exists(self, media_source, media_id, season=None, episode_group=None):
        self.calls.append((media_source, media_id, season, episode_group))
        return False


class Chain:
    result = None
    converted = None
    calls = []
    conversions = []

    def recognize_media(self, meta=None, mtype=None, media_source=None, media_id=None,
                        episode_group=None, cache=True):
        self.calls.append((media_source, media_id))
        return self.result

    def convert_media_identity(self, target_source, media_source, media_id, mtype, season=None):
        self.conversions.append((target_source, media_source, media_id, mtype, season))
        return self.converted


class V3CompatibilityTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        """Import the entire plugin under its production namespace without core aliases."""
        def module(name, **attrs):
            result = types.ModuleType(name)
            result.__dict__.update(attrs)
            result.__path__ = []
            return result

        logger = types.SimpleNamespace(**{key: lambda *_a, **_k: None
                                        for key in ("info", "warning", "warn", "error", "debug")})
        events = types.SimpleNamespace(register=lambda _kind: lambda fn: fn,
                                       send_event=lambda *_a, **_k: None)
        helpers = types.SimpleNamespace(match_torrent=lambda **_k: True,
                                        filter_torrent=lambda *_a, **_k: True)
        labels = types.SimpleNamespace()
        source = (PLUGIN / "__init__.py").read_text(encoding="utf-8")
        for name in re.findall(r"(?:EventType|NotificationType|SystemConfigKey)\.([A-Za-z_]+)", source):
            setattr(labels, name, name)
        modules = {
            "app": module("app"), "app.sdk": module("app.sdk"),
            "app.plugins": module("app.plugins"), "app.chain": module("app.chain"),
            "app.db": module("app.db"), "app.db.oper": module("app.db.oper"),
            "app.helper": module("app.helper"), "app.schemas": module("app.schemas"),
            "app.sdk.config": module("app.sdk.config", settings=types.SimpleNamespace(PROXY={}, DOMAIN="")),
            "app.sdk.logging": module("app.sdk.logging", logger=logger),
            "app.sdk.plugin": module("app.sdk.plugin", _PluginBase=BasePlugin),
            "app.sdk.events": module("app.sdk.events", Event=types.SimpleNamespace, eventmanager=events),
            "app.sdk.media": module("app.sdk.media", MediaInfo=MediaInfo, TorrentInfo=MediaInfo,
                                    MetaInfo=MetaInfo, resolve_media_identity=resolve_media_identity),
            "app.chain.subscribe": module("app.chain.subscribe", SubscribeChain=Chain),
            "app.chain.media": module("app.chain.media", MediaChain=Chain),
            "app.chain.tmdb": module("app.chain.tmdb", TmdbChain=Chain),
            "app.db.oper.subscribe": module("app.db.oper.subscribe", SubscribeOper=SubscribeOper),
            "app.db.oper.subscribehistory": module("app.db.oper.subscribehistory", SubscribeHistoryOper=HistoryOper),
            "app.db.oper.systemconfig": module("app.db.oper.systemconfig", SystemConfigOper=types.SimpleNamespace),
            "app.helper.torrent": module("app.helper.torrent", TorrentHelper=helpers),
            "app.schemas.types": module("app.schemas.types", MediaSource=MediaSource, MediaType=MediaType,
                                        EventType=labels, NotificationType=labels, SystemConfigKey=labels),
        }
        cls.module_patch = patch.dict(sys.modules, modules)
        cls.module_patch.start()
        spec = importlib.util.spec_from_file_location("app.plugins.tgsearch115", PLUGIN / "__init__.py",
                                                     submodule_search_locations=[str(PLUGIN)])
        cls.plugin_module = importlib.util.module_from_spec(spec)
        sys.modules[spec.name] = cls.plugin_module
        spec.loader.exec_module(cls.plugin_module)
        cls.compat = sys.modules["app.plugins.tgsearch115.host_compat"]
        cls.matcher = sys.modules["app.plugins.tgsearch115.identity_matcher"]

    @classmethod
    def tearDownClass(cls):
        cls.module_patch.stop()

    def setUp(self):
        SubscribeOper.records, SubscribeOper.writes = {}, []
        HistoryOper.calls = []
        Chain.calls, Chain.result = [], None
        Chain.conversions, Chain.converted = [], None
        self.plugin = self.plugin_module.TgSearch115()
        self.plugin.init_plugin({"enabled": False, "pansou_enabled": False})

    def tearDown(self):
        self.plugin.stop_service()

    @staticmethod
    def subscription(**fields):
        return types.SimpleNamespace(**{
            "id": 7, "name": "示例", "year": "2023", "season": 0, "state": "N",
            "type": MediaType.TV, "media_source": MediaSource.TMDB, "media_id": "123",
            "episode_group": None, **fields,
        })

    def test_v2_runtime_is_unchanged_and_versions_are_separated(self):
        self.assertEqual("5.4.12", self.plugin.plugin_version)
        self.assertEqual(("vue", "frontend/dist/assets"), self.plugin.get_render_mode())
        v2 = json.loads((ROOT / "package.v2.json").read_text(encoding="utf-8"))["TgSearch115"]
        self.assertEqual("4.12.12", v2["version"])
        self.assertFalse(v2["v3"])

    def test_recognition_uses_pair_without_legacy_subscription_attributes(self):
        subscribe = self.subscription(type=MediaType.MOVIE)
        meta = self.compat.build_subscribe_meta(subscribe)
        target = MediaInfo(media_source=MediaSource.TMDB, media_id="123", type=MediaType.MOVIE)
        self.plugin._run_recognition = lambda factory, operation, label: operation(factory())
        Chain.result = target
        self.assertIs(target, self.plugin._recognize(subscribe, meta))
        self.assertEqual([(MediaSource.TMDB, "123")], Chain.calls)

    def test_special_season_zero_and_music_skip(self):
        meta = self.compat.build_subscribe_meta(self.subscription())
        self.assertEqual(0, meta.begin_season)
        self.assertEqual("123", meta.media_id)
        SubscribeOper.records = {1: self.subscription(type=MediaType.MUSIC)}
        self.assertEqual([], self.plugin._periodic_subscriptions())
        self.assertFalse(self.plugin._claim_subscription(1))
        self.assertEqual([], SubscribeOper.writes)

    def test_host_empty_config_and_partial_disable_preserve_vue_settings(self):
        channels = [{"id": "example_channel", "name": "示例频道", "enabled": True}]
        self.plugin.data["config"] = {"enabled": False, "tg_channels": channels,
                                      "pansou_enabled": False, "p115_target": "123456"}
        self.plugin.init_plugin({})
        self.assertEqual(channels, self.plugin.data["config"]["tg_channels"])
        self.plugin.init_plugin({"enabled": False, "periodic_enabled": False})
        self.assertEqual(channels, self.plugin.data["config"]["tg_channels"])
        self.assertEqual("123456", self.plugin.data["config"]["p115_target"])
        self.assertFalse(self.plugin._enabled)
        self.assertFalse(self.plugin._periodic_enabled)

    def test_first_v3_load_backs_up_settings_and_never_starts_automatic_jobs(self):
        plugin = self.plugin_module.TgSearch115()
        old = {"enabled": True, "pansou_enabled": False, "p115_target": "123456"}
        plugin.data["config"] = dict(old)
        try:
            with patch.object(plugin, "_start_coordinator") as start:
                plugin.init_plugin({})
                start.assert_not_called()
            self.assertFalse(plugin._enabled)
            self.assertEqual(old, plugin.data["v3_config_before_first_load"])
            self.assertEqual("123456", plugin.data["config"]["p115_target"])
            self.assertTrue(plugin.data["v3_initialized"])
            self.assertFalse(plugin.host_config["enabled"])
            with patch.object(plugin, "_start_coordinator") as start:
                plugin.init_plugin(plugin.host_config)
                start.assert_not_called()
            # Later explicit user enable is not silently overridden.
            with patch.object(plugin, "_start_coordinator") as start:
                plugin.init_plugin({"enabled": True})
                start.assert_called_once()
            self.assertEqual(old, plugin.data["v3_config_before_first_load"])
        finally:
            plugin.stop_service()
        self.assertEqual([], SubscribeOper.writes)

    def test_host_config_sync_failure_stops_before_starting_jobs(self):
        with patch.object(self.plugin, "update_config", return_value=False), \
                patch.object(self.plugin, "_start_coordinator") as start:
            with self.assertRaisesRegex(RuntimeError, "配置同步失败"):
                self.plugin.init_plugin({"enabled": True})
            start.assert_not_called()
        self.assertEqual([], SubscribeOper.writes)

    def test_migration_is_idempotent_preserves_unknowns_and_source_namespaces(self):
        migrate = self.compat.migrate_task_identity
        old = {"btih": "a" * 40, "tmdb_id": "123", "status": "pending_organize"}
        new = migrate(old)
        self.assertEqual({"media_source": "themoviedb", "media_id": "123"}, self.compat.identity_fields(new))
        self.assertNotIn("tmdb_id", new)
        self.assertEqual(new, migrate(new))
        unknown = {"btih": "a" * 40, "tmdb_id": "0"}
        self.assertEqual(unknown, migrate(unknown))
        extension = {"media_source": "acme.video", "media_id": "123", "tmdb_id": "999"}
        self.assertEqual("acme.video", migrate(extension)["media_source"])
        self.assertIsNone(self.compat.media_identity({"media_source": "douban"})[0])

    def test_same_numeric_id_in_different_sources_cannot_complete_a_task(self):
        ledger = self.plugin_module.CmsTaskLedger()
        record, _ = ledger.reserve("magnet:?xt=urn:btih:" + "a" * 40, "示例", self.subscription())
        ledger.update(record["btih"], "pending_organize")
        self.assertNotIn("tmdb_id", record)
        result, reason, _ = ledger.diagnose_transfer_complete("douban", "123", MediaType.TV, 0)
        self.assertIsNone(result)
        self.assertEqual("identity_mismatch", reason)
        self.assertIsNotNone(ledger.diagnose_transfer_complete("themoviedb", "123", MediaType.TV, 0)[0])
        self.assertIsNone(ledger.diagnose_transfer_complete("themoviedb", "123", MediaType.TV, 2)[0])

    def test_candidate_recognition_compares_both_source_and_id(self):
        subscribe = self.subscription(type=MediaType.MOVIE, season=None)
        target = MediaInfo(title="示例", year="2023", type=MediaType.MOVIE,
                           media_source=MediaSource.TMDB, media_id="123")
        torrent = MediaInfo(title="示例.2023.1080p.中字", description="")
        recognized = lambda *_a: target
        self.assertTrue(self.matcher.confirm_candidate_identity(subscribe, target, torrent, recognized).confirmed)
        wrong = MediaInfo(type=MediaType.MOVIE, media_source=MediaSource.TMDB, media_id="456")
        result = self.matcher.confirm_candidate_identity(subscribe, target, torrent, lambda *_a: wrong)
        self.assertFalse(result.confirmed)
        missing = MediaInfo(type=MediaType.MOVIE)
        self.assertFalse(self.matcher.confirm_candidate_identity(subscribe, target, torrent, lambda *_a: missing).confirmed)

    def test_typed_transfer_event_matches_primary_identity(self):
        self.plugin._enabled = True
        ledger = self.plugin._cms_tasks
        record, _ = ledger.reserve("magnet:?xt=urn:btih:" + "b" * 40, "示例", self.subscription())
        ledger.update(record["btih"], "pending_organize")
        payload = {"mediainfo": {"media_source": "themoviedb", "media_id": "123", "type": MediaType.TV},
                   "meta": {"begin_season": 0}}
        event = types.SimpleNamespace(event_data=types.SimpleNamespace(model_dump=lambda: payload))
        completed = []
        self.plugin._complete_task_record = lambda record, source: completed.append(record["btih"])
        self.plugin.on_transfer_complete(event)
        self.assertEqual(["b" * 40], completed)

    def test_cross_source_native_payload_requires_exact_identity_after_recognition(self):
        subscribe = self.subscription(type=MediaType.MOVIE, season=None)
        target = MediaInfo(title="示例", year="2023", type=MediaType.MOVIE,
                           media_source=MediaSource.TMDB, media_id="123")
        candidate = MediaInfo(type=MediaType.MOVIE, media_source=MediaSource.Douban, media_id="456")
        torrent = MediaInfo(title="示例.2023.1080p.中字", description="")
        Chain.converted, Chain.result = {"id": 123, "title": "示例"}, target
        result = self.matcher.confirm_candidate_identity(subscribe, target, torrent, lambda *_a: candidate)
        self.assertTrue(result.confirmed)
        self.assertEqual([(MediaSource.TMDB, "123")], Chain.calls)
        self.assertEqual([(MediaSource.TMDB, MediaSource.Douban, "456", MediaType.MOVIE, None)],
                         Chain.conversions)
        Chain.calls.clear()
        Chain.converted = {"id": 999}
        result = self.matcher.confirm_candidate_identity(subscribe, target, torrent, lambda *_a: candidate)
        self.assertFalse(result.confirmed)
        self.assertEqual([], Chain.calls)
        Chain.converted = {"id": 123, "media_source": "douban", "media_id": "0"}
        self.assertFalse(self.matcher.confirm_candidate_identity(
            subscribe, target, torrent, lambda *_a: candidate).confirmed)
        self.assertEqual([], Chain.calls)
        Chain.converted, Chain.result = {"id": 123}, None
        self.assertFalse(self.matcher.confirm_candidate_identity(
            subscribe, target, torrent, lambda *_a: candidate).confirmed)

    def test_cross_source_mapping_rejects_wrong_season_before_identity_lookup(self):
        subscribe = self.subscription(season=2)
        target = MediaInfo(title="示例", year="2023", type=MediaType.TV,
                           media_source=MediaSource.TMDB, media_id="123")
        candidate = MediaInfo(type=MediaType.TV, media_source=MediaSource.Douban, media_id="456")
        torrent = MediaInfo(title="示例.S02.2023.1080p.中字", description="")
        Chain.converted, Chain.result = {"id": 123, "season": 3}, target
        with patch.object(self.matcher, "candidate_seasons", return_value={2}):
            result = self.matcher.confirm_candidate_identity(subscribe, target, torrent, lambda *_a: candidate)
        self.assertFalse(result.confirmed)
        self.assertIn("季号", result.reason)
        self.assertEqual([], Chain.calls)

    def test_real_fastapi_registers_plugin_routes_and_serves_read_only_endpoints(self):
        try:
            from fastapi import FastAPI
            from fastapi.testclient import TestClient
        except ImportError:
            self.skipTest("Run in the isolated FastAPI test environment")
        app = FastAPI()
        routes = self.plugin.get_api()
        for route in routes:
            app.add_api_route("/plugin/TgSearch115" + route["path"], route["endpoint"], methods=route["methods"])
        with TestClient(app) as client:
            with patch.object(self.plugin, "_reconcile_cms_tasks") as reconcile:
                response = client.get("/plugin/TgSearch115/runtime/status")
                reconcile.assert_not_called()
            self.assertEqual(200, response.status_code)
            self.assertEqual("5.4.12", response.json()["plugin_version"])
            config = client.get("/plugin/TgSearch115/config/get")
            self.assertEqual(200, config.status_code)
        self.assertEqual([], SubscribeOper.writes)

    def test_backup_precedes_migration_and_survives_repeat_initialization(self):
        old = [{"btih": "c" * 40, "tmdb_id": "123", "status": "failed"}]
        self.plugin.data["cms_tasks"] = old
        self.plugin.init_plugin({"enabled": False, "pansou_enabled": False})
        self.assertEqual(old, self.plugin.data["v2_tasks_identity_backup"])
        self.assertNotIn("tmdb_id", self.plugin.data["cms_tasks"][0])
        self.plugin.init_plugin({"enabled": False, "pansou_enabled": False})
        self.assertEqual(old, self.plugin.data["v2_tasks_identity_backup"])

    def test_history_reconciliation_passes_source_id_season_and_episode_group(self):
        subscribe = self.subscription(episode_group="test-group")
        SubscribeOper.records = {subscribe.id: subscribe}
        record, _ = self.plugin._cms_tasks.reserve(
            "magnet:?xt=urn:btih:" + "d" * 40, "示例", subscribe)
        self.plugin._cms_tasks.update(record["btih"], "pending_organize")
        self.plugin._reconcile_cms_tasks()
        self.assertEqual([(MediaSource.TMDB, "123", 0, "test-group")], HistoryOper.calls)
        self.assertEqual("pending_organize", record["status"])
        self.assertEqual([], SubscribeOper.writes)

    def test_stop_and_reload_end_coordinator_and_status_threads(self):
        before = set(threading.enumerate())
        self.plugin._periodic_enabled = False
        self.plugin._offline_client = object()
        self.plugin._start_coordinator()
        started = set(threading.enumerate()) - before
        self.assertTrue(any(thread.name == "tg115-offline-status" for thread in started))
        self.plugin.init_plugin({"enabled": False, "pansou_enabled": False})
        self.assertTrue(all(not thread.is_alive() for thread in started))
        self.assertIsNone(self.plugin._coordinator)
        self.assertIsNone(self.plugin._offline_thread)
        self.assertEqual([], SubscribeOper.writes)

    def test_public_chain_calls_never_pass_source_specific_ids_to_generic_recognition(self):
        for path in PLUGIN.glob("*.py"):
            tree = ast.parse(path.read_text(encoding="utf-8"))
            for node in ast.walk(tree):
                if isinstance(node, ast.Call) and isinstance(node.func, ast.Attribute) and node.func.attr == "recognize_media":
                    self.assertFalse({"tmdbid", "doubanid"} & {kw.arg for kw in node.keywords})


if __name__ == "__main__":
    unittest.main()
