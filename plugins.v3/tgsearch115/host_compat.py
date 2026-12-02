"""Small MoviePilot V3 contract boundary; V2 code remains unchanged."""
from app.schemas.types import MediaSource, MediaType
from app.sdk.media import MetaInfo, resolve_media_identity

from .media_types import to_moviepilot_media_type


def media_identity(value):
    """Read a validated source/ID pair with the host's own normalization."""
    return resolve_media_identity(media=value)


def event_payload(event):
    """Read both historical dictionaries and V3 typed event payloads."""
    payload = getattr(event, "event_data", None)
    if isinstance(payload, dict):
        return payload
    return payload.model_dump() if hasattr(payload, "model_dump") else {}


def identity_fields(value):
    """Serialize a complete identity for plugin-owned task records."""
    source, media_id = media_identity(value)
    return {"media_source": source.value, "media_id": media_id} if source else {}


def source_specific_id(value, source):
    """Read a single-source ID for explicit TMDB-only helpers, not main identity."""
    primary_source, primary_id = media_identity(value)
    if primary_source == source:
        return primary_id
    # MediaInfo can expose cross-source IDs as auxiliary output.
    field = {MediaSource.TMDB: "tmdb_id", MediaSource.Douban: "douban_id"}.get(source)
    return str(getattr(value, field, "") or "").strip() if field else ""


def migrate_task_identity(record):
    """Idempotently migrate historical V2 ledger identities without losing records."""
    migrated = dict(record)
    source, media_id = media_identity(migrated)
    if not source:
        for candidate_source, fields in (
            (MediaSource.TMDB, ("tmdb_id", "tmdbid")),
            (MediaSource.Douban, ("douban_id", "doubanid")),
        ):
            for field in fields:
                source, media_id = resolve_media_identity(
                    media_source=candidate_source, media_id=migrated.get(field)
                )
                if source:
                    break
            if source:
                break
    if source:
        for field in ("tmdb_id", "tmdbid", "douban_id", "doubanid"):
            migrated.pop(field, None)
        migrated.update(media_source=source.value, media_id=media_id)
    return migrated


def build_subscribe_meta(subscribe):
    """Build the existing film/TV search metadata using V3's public SDK."""
    media_type = to_moviepilot_media_type(subscribe.type, MediaType)
    if media_type not in (MediaType.MOVIE, MediaType.TV):
        raise ValueError("本插件仅处理电影与电视剧订阅")
    source, media_id = media_identity(subscribe)
    if not source:
        raise ValueError("订阅缺少有效媒体来源与 ID")
    meta = MetaInfo(subscribe.name)
    meta.type = media_type
    meta.year = subscribe.year
    meta.begin_season = subscribe.season
    meta.media_source, meta.media_id = source, media_id
    return meta
