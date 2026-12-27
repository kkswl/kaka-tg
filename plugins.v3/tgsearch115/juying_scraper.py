"""Privacy-safe client for the documented Juying developer search API.

The plugin already owns an independent PanSou source, so this client asks the
aggregate endpoint for ``source=juying``. Credentials are sent only in HTTP
headers and are never included in log text.
"""
from __future__ import annotations

import concurrent.futures
import threading
import time
from typing import Any
from urllib.parse import parse_qsl, urlencode, urlparse

from app.sdk.logging import logger

from .media_types import media_type_key
from .site_scraper import SiteHit, _classify_pan

DEFAULT_JUYING_DOMAIN = "https://www.jying.top"

# 网页 API（账号密码方式）：登录与搜索端点，Django JSON 接口
_WEB_LOGIN_PATH = "/api/app/login/"
_WEB_MOVIES_PATH = "/api/app/movies/"
_WEB_MOVIE_RESOURCES_PATH = "/api/app/movie/{movie_id}/resources/"
# 账号密码模式下取资源详情的影片数量上限（1 次搜索 + N 次资源请求，控制请求量）
_WEB_MAX_MOVIES = 3
# 每部影片最多通过 access 接口换取真实链接的资源数（站点隐藏链接，需逐条换取）
_WEB_MAX_RESOLVE = 6

# 手动搜索给每个来源的总预算约 35 秒，聚影站点响应又时快时慢。
# 网页搜索内部统一使用总预算（覆盖登录+搜电影+取资源+换链全流程），
# 各环节共享剩余时间，到期即返回已拿到的部分结果（部分结果优于整体超时）。
_WEB_SEARCH_TOTAL_BUDGET = 32.0
# 单个网页请求超时：站点快时 2-4s 返回，慢时快速失败以保住搜索总预算
_WEB_TIMEOUT = 15.0
# 网页 API 的媒体类型取值（来自站点前端目录定义）
_WEB_TYPE_VALUES = {"movie", "tv", "variety", "anime", "doc", "bundle", "other"}

_TYPE_MAP = {
    "115": "115",
    "quark": "quark",
    "baidu": "baidu",
    "aliyun": "aliyun",
    "aliyundrive": "aliyun",
    "alipan": "aliyun",
    "xunlei": "xunlei",
    "cloud189": "cloud189",
    "189": "cloud189",
    "uc": "uc",
    "magnet": "magnet",
    "bt": "magnet",
    "ed2k": "magnet",
    "guangya": "guangya",
    "guangyapan": "guangya",
    "mobile": "mobile",
    "pikpak": "pikpak",
    "123": "123",
}

# 聚影 resource_type -> 中文展示名（pan_label / 资源标题用）
_TYPE_NAMES = {
    "115": "115网盘", "quark": "夸克网盘", "baidu": "百度网盘",
    "aliyun": "阿里云盘", "alipan": "阿里云盘", "aliyundrive": "阿里云盘",
    "xunlei": "迅雷网盘", "cloud189": "天翼网盘", "189": "天翼网盘",
    "uc": "UC网盘", "magnet": "磁力链接", "bt": "磁力链接", "ed2k": "磁力链接",
    "guangya": "光环云盘", "guangyapan": "光环云盘", "mobile": "移动云盘",
    "pikpak": "PikPak", "123": "123网盘",
}


def _developer_media_type(value: Any) -> str:
    """Translate MoviePilot enum and legacy values to the documented type."""
    key = media_type_key(value)
    if key == "MOVIE":
        return "movie"
    if key == "TV":
        return "tv"
    text = str(getattr(value, "value", value) or "").strip().casefold()
    return text if text in {"movie", "tv", "anime", "doc", "other"} else ""


def _web_media_type(value: Any) -> str:
    """Translate MoviePilot media type to the web API category value."""
    developer = _developer_media_type(value)
    return developer if developer in _WEB_TYPE_VALUES else ""


def _safe_domain(value: str) -> str:
    """Return a normalized HTTP(S) origin, rejecting paths and other schemes."""
    raw = str(value or DEFAULT_JUYING_DOMAIN).strip().rstrip("/")
    parsed = urlparse(raw)
    if parsed.scheme not in {"http", "https"} or not parsed.netloc:
        return ""
    return f"{parsed.scheme}://{parsed.netloc}"


def _retry_after_seconds(headers: Any) -> int:
    try:
        value = int(float(str((headers or {}).get("Retry-After") or 0).strip()))
    except (TypeError, ValueError):
        return 0
    return max(0, min(value, 3600))


def _valid_year(value: Any) -> int | None:
    try:
        year = int(value)
    except (TypeError, ValueError):
        return None
    return year if 1900 <= year <= 2100 else None


class JuyingApi:
    """Read-only client for ``/api/dev/search/aggregate/``."""

    def __init__(
        self,
        app_id: str = "",
        api_key: str = "",
        domain: str = "",
        proxy: str | None = None,
        username: str = "",
        password: str = "",
        personal_key: str = "",
    ) -> None:
        self.app_id = str(app_id or "").strip()
        self.api_key = str(api_key or "").strip()
        self.username = str(username or "").strip()
        self.password = str(password or "").strip()
        self.domain = _safe_domain(domain)
        self.proxy = str(proxy or "").strip() or None
        self._http = None
        self.app_auth_valid = True
        self.last_error = ""
        self.last_error_status: int | None = None
        self.last_retry_after = 0
        self.last_source_status: dict[str, str] = {}
        self.last_summary: dict[str, int] = {}
        self.last_cache_hit = False
        self.last_result_count = 0
        # 个人 API Key（官方 /api/read/v1/ + /api/key/v1/）模式：优先级最高。
        # 资源链接直接下发（link_exposed），无需登录/CSRF/access 换链。
        self.personal_key = str(personal_key or "").strip()
        self.use_personal_key = bool(self.personal_key) and bool(self.domain)
        # 账号密码（网页 API）模式状态（个人 Key 未配置时启用）
        self.use_web_auth = bool(self.username and self.password) and not self.use_personal_key
        self._web_token = ""
        self._web_login_failed = False
        self._web_login_lock = threading.Lock()
        self._web_login_at = 0.0

    def is_ready(self) -> bool:
        if self.domain and self.use_personal_key:
            return True
        if self.domain and self.use_web_auth:
            return True
        return bool(self.app_id and self.api_key and self.domain)

    def search(
        self,
        keyword: str,
        year: int | None = None,
        media_type: Any = "",
    ) -> list[SiteHit]:
        """Search Juying with fuzzy recall; downstream identity checks stay strict."""
        self._reset_diagnostics()
        if not self.is_ready():
            self.last_error = "聚影凭证或域名未配置"
            logger.warning("【TG115】聚影接口未完成配置（开发者凭证或账号密码），跳过")
            return []
        keyword = str(keyword or "").strip()
        if len(keyword) < 2:
            self.last_error = "搜索关键词长度不足"
            return []
        try:
            if self.use_personal_key:
                return self._do_key_search(keyword, year)
            if self.use_web_auth:
                return self._do_web_search(keyword, year, media_type)
            return self._do_search(keyword, year, media_type)
        except Exception as exc:  # noqa: BLE001 - httpx hierarchy varies by release
            self.last_error = "聚影网络请求异常"
            logger.warning("【TG115】聚影搜索异常 type=%s", type(exc).__name__)
            return []

    def check(self) -> tuple[bool, str]:
        """Run one minimal read-only authenticated search without exposing secrets."""
        self._reset_diagnostics()
        if not self.is_ready():
            return False, "未配置个人 API Key / AppID+API Key 或网站账号密码（需域名）"
        if self.use_personal_key:
            return self._key_check()
        if self.use_web_auth:
            return self._web_check()
        try:
            response = self._request(
                {
                    "q": "测试",
                    "fuzzy": "false",
                    "source": "juying",
                    "local_limit": 1,
                    "pansou_limit": 1,
                }
            )
        except Exception as exc:  # noqa: BLE001
            logger.warning("【TG115】聚影连通检查异常 type=%s", type(exc).__name__)
            return False, "聚影接口连接失败"
        data = self._decode_response(response)
        if data is None:
            return False, self._public_error_message()
        if str(data.get("status") or "").casefold() != "success":
            self.last_error = "聚影返回业务错误"
            return False, "聚影鉴权或请求参数校验失败"
        self.app_auth_valid = True
        self._capture_diagnostics(data)
        return True, "连通正常，开发者鉴权有效"

    def check_quick(self) -> tuple[bool, str]:
        """轻量连通检查：只验证登录并返回延迟（不做完整搜索取资源流程）。"""
        t0 = time.monotonic()
        if not self.is_ready():
            return False, "未配置个人 API Key 或网站账号密码（需域名）"
        if self.use_personal_key:
            status, _ = self._key_get("/api/read/v1/movies/", {"q": "测试", "page_size": 1})
            cost_ms = int((time.monotonic() - t0) * 1000)
            if status == 200:
                return True, f"个人 API Key 有效，延迟 {cost_ms} ms"
            if status == 401:
                return False, f"个人 API Key 无效或已撤销（{cost_ms} ms）"
            if status == 429:
                return False, f"接口限流，稍后再试（{cost_ms} ms）"
            return False, f"聚影个人 API 接口异常（HTTP {status}，{cost_ms} ms）"
        if self.use_web_auth:
            ok = self._web_login(force=True, attempts=1)
            cost_ms = int((time.monotonic() - t0) * 1000)
            if ok:
                return True, f"登录成功，延迟 {cost_ms} ms"
            return False, f"{self.last_error or '登录失败'}（{cost_ms} ms）"
        # 开发者凭证模式：走原有完整 check
        return self.check()

    def status_info(self) -> dict[str, object]:
        """登录状态卡数据（前端 /auth_status 用）。"""
        if self.use_personal_key:
            return {
                "mode": "个人 API Key",
                "username": "官方接口模式",
                "logged_in": True,  # 无会话态，Key 有效即可用
                "last_login_at": 0.0,
                "expires_days": None,
            }
        if self.use_web_auth:
            return {
                "mode": "账号密码",
                "username": self.username,
                "logged_in": bool(self._web_token) and not self._web_login_failed,
                "last_login_at": self._web_login_at,
                "expires_days": None,  # 站点未下发有效期；token 失效自动重登
            }
        if self.app_id and self.api_key:
            return {
                "mode": "开发者凭证",
                "username": self.app_id,
                "logged_in": None,  # 无会话态概念
                "last_login_at": 0.0,
                "expires_days": None,
            }
        return {"mode": "", "username": "", "logged_in": None, "last_login_at": 0.0, "expires_days": None}

    def close(self) -> None:
        if self._http is not None:
            try:
                self._http.close()
            except Exception as exc:  # noqa: BLE001
                logger.debug("【TG115】关闭聚影客户端失败 type=%s", type(exc).__name__)
            self._http = None

    # ------------------------------------------------------------------
    # 个人 API Key 模式（官方 /api/read/v1/ + /api/key/v1/，X-API-Key 头）
    # ------------------------------------------------------------------

    def _key_headers(self) -> dict[str, str]:
        """官方文档要求 Key 仅通过请求头传递（X-API-Key）。"""
        return {"Accept": "application/json", "X-API-Key": self.personal_key}

    def _key_get(self, path: str, params: dict[str, Any] | None = None,
                 timeout: float | None = None) -> tuple[int, Any]:
        """GET 个人 Key 接口；瞬时网络错误重试一次。返回 (status_code, data)。"""
        url = f"{self.domain}{path}"
        t = float(timeout) if timeout else _WEB_TIMEOUT
        response = None
        for attempt in range(2):
            try:
                response = self._client().get(
                    url, params=params or None, headers=self._key_headers(), timeout=t
                )
                break
            except Exception as exc:  # noqa: BLE001
                logger.warning(
                    "【TG115】聚影个人 Key 请求异常 type=%s（第 %s 次）path=%s",
                    type(exc).__name__, attempt + 1, path,
                )
                if attempt == 0:
                    time.sleep(2)
        if response is None:
            self.last_error = "聚影个人 Key 接口连接失败（站点响应慢）"
            return 0, None
        status = int(getattr(response, "status_code", 0) or 0)
        self.last_error_status = status if status >= 400 else None
        try:
            data = response.json()
        except Exception:  # noqa: BLE001
            data = None
        if status == 401:
            self.last_error = "个人 API Key 无效或已撤销"
            logger.warning("【TG115】聚影个人 Key 鉴权失败 HTTP 401")
        elif status == 429:
            self.last_retry_after = _retry_after_seconds(getattr(response, "headers", {}))
            self.last_error = "聚影个人 Key 接口限流"
            logger.warning("【TG115】聚影个人 Key 接口限流 HTTP 429 retry_after=%s", self.last_retry_after)
        elif status >= 500:
            self.last_error = "聚影服务暂时不可用"
        return status, data

    def _key_check(self) -> tuple[bool, str]:
        """个人 Key 连通检查：搜索接口一次 + 取一次资源验证真实链接下发。"""
        t0 = time.monotonic()
        status, data = self._key_get("/api/read/v1/movies/", {"q": "测试", "page_size": 5})
        if status != 200:
            return False, self.last_error or f"聚影个人 Key 接口异常（HTTP {status}）"
        if not isinstance(data, dict) or str(data.get("status") or "") != "success":
            return False, "聚影个人 Key 搜索接口返回异常"
        movies = [m for m in (data.get("results") or []) if isinstance(m, dict)]
        if not movies:
            return True, "个人 API Key 有效，搜索接口正常（当前关键词无结果）"
        movie_id = str(movies[0].get("id") or "").strip()
        if movie_id:
            rstatus, rdata = self._key_get(
                f"/api/read/v1/movie/{movie_id}/resources/", {"page": 1}
            )
            if rstatus == 200 and isinstance(rdata, dict) and str(rdata.get("status") or "") == "success":
                count = len(rdata.get("resources") or [])
                cost_ms = int((time.monotonic() - t0) * 1000)
                return True, f"个人 API Key 有效，资源接口正常（{count} 条，{cost_ms} ms）"
            if rstatus:
                return False, f"聚影资源接口异常（HTTP {rstatus}）"
            return False, "聚影资源接口连接失败（站点响应慢）"
        return True, "个人 API Key 有效，搜索接口正常"

    def _key_checkin(self, label: str) -> tuple[bool, str]:
        """本人签到：POST /api/key/v1/checkin/do/（请求体必须为空 JSON 对象）。

        每日幂等：首次 200；当天重复 400 且 message 明确已签到状态（按成功处理）。"""
        try:
            status, data = self._key_get_or_post_for_checkin()
        except Exception as exc:  # noqa: BLE001
            logger.warning("【TG115】聚影个人 Key 签到异常 type=%s", type(exc).__name__)
            return False, "签到请求失败（站点响应慢）"
        return self._checkin_result(status, data, label)

    def _key_get_or_post_for_checkin(self):
        url = f"{self.domain}/api/key/v1/checkin/do/"
        response = None
        for attempt in range(2):
            try:
                response = self._client().post(
                    url, json={}, headers=self._key_headers(), timeout=_WEB_TIMEOUT
                )
                break
            except Exception as exc:  # noqa: BLE001
                logger.warning(
                    "【TG115】聚影个人 Key 签到请求异常 type=%s（第 %s 次）",
                    type(exc).__name__, attempt + 1,
                )
                if attempt == 0:
                    time.sleep(2)
        if response is None:
            return 0, None
        status = int(getattr(response, "status_code", 0) or 0)
        try:
            data = response.json()
        except Exception:  # noqa: BLE001
            data = None
        return status, data

    def _do_key_search(self, keyword: str, year: int | None) -> list[SiteHit]:
        """个人 Key 搜索：read/v1 搜影片 → 取有效资源（链接直接下发，无需换链）。"""
        deadline = time.monotonic() + _WEB_SEARCH_TOTAL_BUDGET
        status, data = self._key_get(
            "/api/read/v1/movies/", {"q": keyword, "page": 1, "page_size": 10}
        )
        if status != 200:
            logger.warning("【TG115】聚影个人 Key 搜索失败 HTTP %s：%s", status, self.last_error)
            return []
        if not isinstance(data, dict) or str(data.get("status") or "") != "success":
            self.last_error = "聚影个人 Key 搜索接口返回异常"
            return []
        movies = [m for m in (data.get("results") or []) if isinstance(m, dict)]
        if not movies:
            self.last_error = ""
            return []
        seen: set[str] = set()
        hits: list[SiteHit] = []
        movie_titles = 0
        for movie in movies:
            if time.monotonic() > deadline:
                break
            movie_id = str(movie.get("id") or "").strip()
            if not movie_id:
                continue
            movie_title = str(movie.get("title") or "").strip() or keyword
            rstatus, rdata = self._key_get(
                f"/api/read/v1/movie/{movie_id}/resources/", {"page": 1}
            )
            if rstatus != 200 or not isinstance(rdata, dict) or str(rdata.get("status") or "") != "success":
                continue
            movie_titles += 1
            for item in (rdata.get("resources") or []):
                if not isinstance(item, dict):
                    continue
                hit = self._key_resource_to_hit(item, movie_title, year, seen)
                if hit:
                    hits.append(hit)
        if not hits and movie_titles:
            self.last_error = f"命中影片 {movie_titles} 部但未取到有效资源（站点该时段无资源或响应慢）"
        elif not hits and not movie_titles:
            self.last_error = "命中影片但资源接口均失败（站点响应慢）"
        self.last_result_count = len(hits)
        logger.info("【TG115】聚影个人 Key 搜索「%s」命中影片 %s 部，资源 %s 条", keyword, movie_titles, len(hits))
        return hits

    def _key_resource_to_hit(
        self,
        resource: dict[str, Any],
        movie_title: str,
        year: int | None,
        seen: set[str],
    ) -> SiteHit | None:
        """read/v1 资源（link_exposed 直接下发）转 SiteHit。"""
        link = str(resource.get("share_link") or "").strip()
        parsed_link = urlparse(link)
        if parsed_link.scheme not in {"http", "https", "magnet"}:
            return None
        key_l = link.casefold()
        if key_l in seen:
            return None
        seen.add(key_l)
        resource_type = str(resource.get("resource_type") or "").strip().casefold()
        pan_type = _TYPE_MAP.get(resource_type) or _classify_pan(link)
        code = str(resource.get("extraction_code") or "").strip()
        file_size = str(resource.get("file_size") or "").strip()
        resolution = str(resource.get("resolution") or "").strip()
        type_name = _TYPE_NAMES.get(resource_type) or (resource_type or "网盘")
        parts = [p for p in (resolution, file_size) if p]
        info_bits = [type_name] + parts + ([f"提取码 {code}"] if code else [])
        desc = f"{movie_title} · " + " · ".join(info_bits)
        return SiteHit(
            share_url=link,
            receive_code=code,
            resource_title=desc,
            text=desc,
            pan_type=pan_type,
            pan_label=type_name,
            source_title=movie_title,
            channel_name="聚影",
            pub_date=None,
            year=year,
        )

    # ------------------------------------------------------------------
    # 账号密码（网页 API）模式
    # ------------------------------------------------------------------

    def _web_check(self) -> tuple[bool, str]:
        """账号密码模式连通检查：登录 + 搜索 + 取资源 + 换一条真实链接。"""
        if not self._web_login(force=True):
            return False, self.last_error or "聚影账号密码登录失败"
        try:
            status, data = self._web_get(_WEB_MOVIES_PATH, {"q": "测试", "page": 1, "page_size": 24})
        except Exception as exc:  # noqa: BLE001
            logger.warning("【TG115】聚影网页搜索检查异常 type=%s", type(exc).__name__)
            return False, "聚影网页接口连接失败"
        if status != 200 or not isinstance(data, dict) or str(data.get("status") or "") != "success":
            return False, "聚影网页搜索接口异常（HTTP %s）" % status
        movies = self._web_pick_results(data)
        if not movies:
            return True, "登录成功，搜索接口正常（当前关键词无结果）"
        movie_id = str(movies[0].get("id") or "").strip()
        if movie_id:
            try:
                rstatus, rdata = self._web_get(
                    _WEB_MOVIE_RESOURCES_PATH.format(movie_id=movie_id), {"page": 1}
                )
            except Exception as exc:  # noqa: BLE001
                logger.warning("【TG115】聚影取资源检查异常 type=%s", type(exc).__name__)
                return False, "聚影取资源接口连接失败（站点响应慢）"
            if rstatus == 401:
                return False, "登录后取资源仍提示未登录（token 未被接受）"
            if rstatus != 200 or not isinstance(rdata, dict) or str(rdata.get("status") or "") != "success":
                return False, "资源接口异常（HTTP %s）" % rstatus
            resources = self._web_pick_results(rdata)
            for resource in resources:
                resolved = self._web_resolve_resource(resource)
                if resolved is not None:
                    self.app_auth_valid = True
                    return True, "连通正常，账号密码登录有效，可搜索取资源"
            return True, "登录与取资源正常（本次样本无可换取链接的资源）"
        self.app_auth_valid = True
        return True, "连通正常，账号密码登录有效，可搜索取资源"

    def _web_login(self, force: bool = False, attempts: int = 2) -> bool:
        """POST /api/app/login/ 获取用户 token；凭据只出现在请求体，不写日志。

        加锁防止并发线程同时重登（401 风暴）；60 秒内刚登录过则直接复用，
        避免站点抖动时连环 force 登录吃光搜索预算。
        attempts 控制瞬时超时的重试次数（默认 2；预算紧张时传 1）。
        """
        with self._web_login_lock:
            if not force and self._web_token:
                return True
            if self._web_login_failed and not force:
                return False
            if force and self._web_token and time.time() - self._web_login_at < 60:
                return True  # 刚登录过，站点抽风导致的 401 不连环重登
            self._web_token = ""
            url = f"{self.domain}{_WEB_LOGIN_PATH}"
            headers = {
                "Content-Type": "application/json",
                "Accept": "application/json, text/plain, */*",
                "X-Requested-With": "XMLHttpRequest",
                "Origin": self.domain,
                "Referer": f"{self.domain}/login",
                "Sec-Fetch-Site": "same-origin",
                "Sec-Fetch-Mode": "cors",
                "Sec-Fetch-Dest": "empty",
            }
            # 站点响应不稳定，瞬时超时允许重试一次；只有凭据被明确拒绝才拉黑
            response = None
            for attempt in range(max(1, attempts)):
                try:
                    response = self._client().post(
                        url,
                        json={"username": self.username, "password": self.password},
                        headers=headers,
                        timeout=_WEB_TIMEOUT,
                    )
                    break
                except Exception as exc:  # noqa: BLE001
                    logger.warning(
                        "【TG115】聚影登录请求异常 type=%s（第 %s 次）",
                        type(exc).__name__, attempt + 1,
                    )
                    self.last_error = "聚影登录请求失败（站点响应慢）"
                    if attempt == 0:
                        time.sleep(2)
            if response is None:
                return False
            status = int(getattr(response, "status_code", 0) or 0)
            try:
                data = response.json()
            except Exception:  # noqa: BLE001
                data = None
            if status == 200 and isinstance(data, dict) and str(data.get("status") or "") == "success":
                token = str(data.get("token") or "").strip()
                if token:
                    self._web_token = token
                    self._web_login_failed = False
                    self._web_login_at = time.time()
                    self.app_auth_valid = True
                    logger.info("【TG115】聚影账号密码登录成功（用户: %s）", self.username)
                    return True
            if status in (400, 401):
                self._web_login_failed = True
                message = ""
                if isinstance(data, dict):
                    message = str(data.get("message") or "").strip()
                self.last_error = message or "聚影账号或密码错误"
                logger.warning("【TG115】聚影登录被拒绝 HTTP %s：%s", status, self.last_error)
                return False
            if status == 403:
                message = ""
                if isinstance(data, dict):
                    message = str(data.get("message") or data.get("code") or "").strip()
                self.last_error = message or "聚影登录接口异常（HTTP 403 站点风控拦截）"
                logger.warning("【TG115】聚影登录被拦截 HTTP 403：%s", self.last_error)
                return False
            self.last_error = "聚影登录接口异常（HTTP %s）" % status
            logger.warning("【TG115】聚影登录异常 HTTP %s", status)
            return False

    def _web_headers(self) -> dict[str, str]:
        headers = {
            "Accept": "application/json, text/plain, */*",
            "X-Requested-With": "XMLHttpRequest",
            # 站点风控校验 Origin/Referer/Sec-Fetch，缺少会判为非官方客户端 403
            "Origin": self.domain,
            "Referer": f"{self.domain}/",
            "Sec-Fetch-Site": "same-origin",
            "Sec-Fetch-Mode": "cors",
            "Sec-Fetch-Dest": "empty",
        }
        if self._web_token:
            headers["X-App-User-Token"] = self._web_token
        return headers

    def _web_get(self, path: str, params: dict[str, Any] | None = None,
                 timeout: float | None = None, retry_on_401: bool = True):
        """GET 网页 API；401/未登录时自动重登一次再试。返回 (status_code, data)。

        retry_on_401=False 用于搜索预算内快速失败（token 刚验证过的场景）。"""
        t = float(timeout) if timeout else _WEB_TIMEOUT
        url = f"{self.domain}{path}"
        response = self._client().get(
            url, params=params or None, headers=self._web_headers(), timeout=t
        )
        status = int(getattr(response, "status_code", 0) or 0)
        if status == 401 and retry_on_401 and self._web_login(force=True):
            response = self._client().get(
                url, params=params or None, headers=self._web_headers(), timeout=t
            )
            status = int(getattr(response, "status_code", 0) or 0)
        try:
            data = response.json()
        except Exception:  # noqa: BLE001
            data = None
        if status == 429:
            self.last_retry_after = _retry_after_seconds(getattr(response, "headers", {}))
            self.last_error = "聚影网页接口限流"
            logger.warning("【TG115】聚影网页接口限流 HTTP 429 retry_after=%s", self.last_retry_after)
        elif status >= 500:
            self.last_error = "聚影服务暂时不可用"
            logger.warning("【TG115】聚影网页接口异常 HTTP %s", status)
        return status, data

    def _ensure_web_csrf(self) -> str:
        """确保已取得 csrftoken cookie（写操作 POST 需要），返回 token 值。"""
        client = self._client()
        csrf = str(client.cookies.get("csrftoken") or "").strip()
        if csrf:
            return csrf
        try:
            client.get(f"{self.domain}/api/csrf/")
        except Exception as exc:  # noqa: BLE001
            logger.warning("【TG115】聚影获取 CSRF 异常 type=%s", type(exc).__name__)
            return ""
        return str(client.cookies.get("csrftoken") or "").strip()

    def _web_post(self, path: str, payload: dict[str, Any]):
        """POST 网页 API（带 CSRF 与 X-App-User-Token）；401 重登再试，瞬时超时重试一次。"""
        url = f"{self.domain}{path}"
        headers = self._web_headers()
        headers["X-CSRFToken"] = self._ensure_web_csrf()
        response = None
        for attempt in range(2):
            try:
                response = self._client().post(
                    url, json=payload, headers=headers, timeout=_WEB_TIMEOUT
                )
                break
            except Exception as exc:  # noqa: BLE001
                logger.warning(
                    "【TG115】聚影网页请求异常 type=%s（第 %s 次）path=%s",
                    type(exc).__name__, attempt + 1, path,
                )
                if attempt == 0:
                    time.sleep(2)
        if response is None:
            raise RuntimeError(f"网页请求连续失败: {path}")
        status = int(getattr(response, "status_code", 0) or 0)
        if status == 401 and self._web_login(force=True):
            headers["X-CSRFToken"] = self._ensure_web_csrf()
            response = self._client().post(
                url, json=payload, headers=headers, timeout=_WEB_TIMEOUT
            )
            status = int(getattr(response, "status_code", 0) or 0)
        try:
            data = response.json()
        except Exception:  # noqa: BLE001
            data = None
        return status, data

    def _web_resolve_resource(self, resource: dict[str, Any]) -> tuple[str, str] | None:
        """通过 access 接口把隐藏资源换取真实分享链接；失败返回 None。

        聚影站点不直接下发 share_link（实测全部为空），需要用资源里的
        access_ticket 调 POST /api/app/resource/<id>/access/ 换取 target。
        """
        ticket = str(resource.get("access_ticket") or "").strip()
        if not ticket:
            return None
        if str(resource.get("access_mode") or "open").strip().casefold() != "open":
            return None
        if bool(resource.get("requires_purchase")):
            return None
        rid = str(resource.get("id") or "").strip()
        if not rid:
            return None
        try:
            status, data = self._web_post(
                f"/api/app/resource/{rid}/access/", {"access_ticket": ticket}
            )
        except Exception as exc:  # noqa: BLE001
            logger.warning("【TG115】聚影换取链接异常 type=%s", type(exc).__name__)
            return None
        if status != 200 or not isinstance(data, dict) or str(data.get("status") or "") != "success":
            return None
        target = str(data.get("target") or "").strip()
        if not target:
            return None
        access_code = str(data.get("access_code") or "").strip()
        return target, access_code

    # ------------------------------------------------------------------
    # 聚影每日签到（普通 + 幸运）
    # ------------------------------------------------------------------

    def checkin_normal(self) -> tuple[bool, str]:
        """普通签到：个人 Key 走官方接口；网页模式 POST /api/app/checkin/do/。"""
        if self.use_personal_key:
            return self._key_checkin("普通签到")
        if not self.use_web_auth:
            return False, "未配置聚影账号密码"
        if not self._web_login():
            return False, self.last_error or "登录失败"
        try:
            status, data = self._web_post("/api/app/checkin/do/", {})
        except Exception as exc:  # noqa: BLE001
            logger.warning("【TG115】聚影普通签到异常 type=%s", type(exc).__name__)
            return False, "签到请求失败（站点响应慢）"
        return self._checkin_result(status, data, "普通签到")

    def checkin_luck(self) -> tuple[bool, str]:
        """幸运签到：仅网页模式支持（官方个人 Key 无幸运接口）。"""
        if self.use_personal_key:
            return False, "个人 Key 模式仅支持每日普通签到；幸运签到请只使用账号密码方式"
        if not self.use_web_auth:
            return False, "未配置聚影账号密码"
        if not self._web_login():
            return False, self.last_error or "登录失败"
        try:
            status, data = self._web_post(
                "/api/app/checkin/luck/draw/", {"accept_risk": True}
            )
        except Exception as exc:  # noqa: BLE001
            logger.warning("【TG115】聚影幸运签到异常 type=%s", type(exc).__name__)
            return False, "幸运签到请求失败（站点响应慢）"
        return self._checkin_result(status, data, "幸运签到")

    @staticmethod
    def _checkin_result(status: int, data: Any, label: str) -> tuple[bool, str]:
        """统一解析签到应答。

        站点规则：普通/幸运每天二选一，"已签到"、"已选择普通签到，不能再领取
        幸运签到奖励"等提示都按成功处理，避免调度线程当天反复重试。
        """
        if status == 200 and isinstance(data, dict) and str(data.get("status") or "") == "success":
            message = str(data.get("message") or "").strip()
            reward = data.get("reward_points")
            if reward not in (None, ""):
                message = f"{message}（+{reward} 积分）" if message else f"+{reward} 积分"
            return True, message or f"{label}成功"
        if isinstance(data, dict):
            message = str(data.get("message") or "").strip()
            # 站点对"已完成"的幸运签到会返回如「幸运签到结果：+2 积分」的错误码
            # 响应，属于当天已签成功的既成事实，按成功处理避免误报失败
            if any(k in message for k in ("已签", "已领取", "已选择", "不能", "签到结果")):
                return True, message or "今日已处理"
            if message:
                return False, message
        return False, f"{label}接口异常（HTTP {status}）"

    def _web_pick_results(self, data: dict[str, Any]) -> list[dict[str, Any]]:
        """从 movies/resources 响应中提取结果列表（兼容 data 包裹层）。"""
        if not isinstance(data, dict):
            return []
        for key in ("results", "resources"):
            value = data.get(key)
            if isinstance(value, list):
                return [item for item in value if isinstance(item, dict)]
        inner = data.get("data")
        if isinstance(inner, dict):
            for key in ("results", "resources", "movies"):
                value = inner.get(key)
                if isinstance(value, list):
                    return [item for item in value if isinstance(item, dict)]
        return []

    def _do_web_search(
        self, keyword: str, year: int | None, media_type: Any
    ) -> list[SiteHit]:
        """网页 API 流程：搜电影 → 并发取资源并换取真实链接。

        手动搜索对每个来源只有约 35 秒总预算，而聚影站点响应时快时慢，
        串行流程极易整体超时；因此取资源/换链全部并发执行，
        并在内部总预算（_WEB_SEARCH_TOTAL_BUDGET）耗尽时返回已拿到的部分结果。
        """
        # 总预算从登录前开始计算（35s 来源预算留余量），各环节共享剩余时间
        deadline = time.monotonic() + _WEB_SEARCH_TOTAL_BUDGET
        if not self._web_login(attempts=1):
            logger.warning("【TG115】聚影账号密码登录失败，跳过本次搜索")
            return []
        params: dict[str, Any] = {"q": keyword, "page": 1, "page_size": 24}
        web_type = _web_media_type(media_type)
        if web_type:
            params["type"] = web_type
        status, data = self._web_get(
            _WEB_MOVIES_PATH, params,
            timeout=min(_WEB_TIMEOUT, max(8.0, deadline - time.monotonic())),
            retry_on_401=False,
        )
        if status != 200 or not isinstance(data, dict) or str(data.get("status") or "") != "success":
            self.last_error = self.last_error or "聚影网页搜索失败"
            logger.warning("【TG115】聚影网页搜索失败 HTTP %s", status)
            return []
        movies = self._web_pick_results(data)
        if not movies:
            logger.info("【TG115】聚影网页搜索无结果 keyword_len=%s", len(keyword))
            return []

        targets = []
        for movie in movies:
            if str(movie.get("id") or "").strip():
                targets.append(movie)
            if len(targets) >= _WEB_MAX_MOVIES:
                break
        if not targets:
            return []

        # 预先取好 CSRF，避免并发线程同时写 cookie jar
        self._ensure_web_csrf()
        hits: list[SiteHit] = []
        seen: set[str] = set()
        tried = len(targets)
        ex = concurrent.futures.ThreadPoolExecutor(
            max_workers=min(3, len(targets)), thread_name_prefix="tg115-jy-movie"
        )
        try:
            futs = {
                ex.submit(self._web_collect_movie, m, keyword, year, deadline, seen): m
                for m in targets
            }
            done, _pending = concurrent.futures.wait(
                futs, timeout=max(1.0, deadline - time.monotonic())
            )
            for fut in done:
                try:
                    hits.extend(fut.result() or [])
                except Exception as exc:  # noqa: BLE001
                    logger.warning("【TG115】聚影影片资源收集异常 type=%s", type(exc).__name__)
        finally:
            # 不等待未完成线程（with 块会隐式 join，导致预算截断失效）
            ex.shutdown(wait=False, cancel_futures=True)
        self.last_result_count = len(hits)
        if not hits:
            # 给出有信息量的原因：区分「站点响应慢」与「站内确实无资源」
            self.last_error = self.last_error or (
                f"命中影片 {len(done)}/{tried} 部但未取到资源（站点响应慢或站内无资源）"
            )
        logger.info(
            "【TG115】聚影网页搜索完成 命中影片=%s/%s 资源=%s", len(done), tried, len(hits)
        )
        return hits

    def _web_collect_movie(
        self,
        movie: dict[str, Any],
        keyword: str,
        year: int | None,
        deadline: float,
        seen: set[str],
    ) -> list[SiteHit]:
        """取一部影片的资源列表并并发换取真实链接；内部预算耗尽即止。"""
        movie_id = str(movie.get("id") or "").strip()
        movie_title = str(movie.get("title") or "").strip() or keyword
        actual_year = _valid_year(movie.get("release_year")) or year
        try:
            rstatus, rdata = self._web_get(
                _WEB_MOVIE_RESOURCES_PATH.format(movie_id=movie_id), {"page": 1}
            )
        except Exception as exc:  # noqa: BLE001
            logger.warning("【TG115】聚影取资源异常 type=%s", type(exc).__name__)
            return []
        if rstatus == 401:
            self.app_auth_valid = False
            self.last_error = "聚影登录态失效且重登失败"
            return []
        if rstatus != 200 or not isinstance(rdata, dict):
            return []
        resources = self._web_pick_results(rdata)

        # 有直链的直接收；无直链的进换链队列（每片限 _WEB_MAX_RESOLVE 条）
        hits: list[SiteHit] = []
        pending: list[dict[str, Any]] = []
        for resource in resources:
            share_url, receive_code = self._web_extract_link(resource)
            if share_url:
                hit = self._web_resource_to_hit(
                    resource, share_url, receive_code, movie_title, actual_year, seen
                )
                if hit is not None:
                    hits.append(hit)
            elif len(pending) < _WEB_MAX_RESOLVE:
                pending.append(resource)
        if not pending or time.monotonic() >= deadline:
            return hits

        left = max(1.0, deadline - time.monotonic())
        ex = concurrent.futures.ThreadPoolExecutor(
            max_workers=min(4, len(pending)), thread_name_prefix="tg115-jy-link"
        )
        try:
            futs = {ex.submit(self._web_resolve_resource, r): r for r in pending}
            done, _pending_futs = concurrent.futures.wait(futs, timeout=left)
            for fut in done:
                try:
                    pair = fut.result()
                except Exception:  # noqa: BLE001
                    continue
                if pair is None:
                    continue
                share_url, receive_code = pair
                hit = self._web_resource_to_hit(
                    futs[fut], share_url, receive_code, movie_title, actual_year, seen
                )
                if hit is not None:
                    hits.append(hit)
        finally:
            ex.shutdown(wait=False, cancel_futures=True)
        return hits

    def _web_extract_link(self, resource: dict[str, Any]) -> tuple[str, str]:
        """提取资源自带的链接；站点隐藏链接时返回 ("", "") 表示需 access 换取。"""
        link = ""
        for key in ("share_link", "raw_share_link", "share_link_with_code", "link", "url"):
            value = str(resource.get(key) or "").strip()
            if value and value.casefold() != "javascript:;":
                link = value
                break
        if not link:
            return "", ""
        parsed_link = urlparse(link)
        if parsed_link.scheme not in {"http", "https", "magnet"}:
            return "", ""
        receive_code = ""
        for key in ("extraction_code", "access_code", "receive_code", "pwd", "password"):
            value = str(resource.get(key) or "").strip()
            if value:
                receive_code = value
                break
        if not receive_code:
            query = dict(parse_qsl(parsed_link.query, keep_blank_values=True))
            receive_code = str(
                query.get("pwd") or query.get("password") or query.get("receive_code") or ""
            ).strip()
        return link, receive_code

    def _web_resource_to_hit(
        self,
        resource: dict[str, Any],
        share_url: str,
        receive_code: str,
        movie_title: str,
        year: int | None,
        seen: set[str],
    ) -> SiteHit | None:
        """把已解析出链接的资源转成 SiteHit（展示字段做防御性映射）。"""
        link = str(share_url or "").strip()
        parsed_link = urlparse(link)
        if parsed_link.scheme not in {"http", "https", "magnet"}:
            return None
        key_l = link.casefold()
        if key_l in seen:
            return None
        seen.add(key_l)

        resource_type = ""
        for key in ("resource_type", "disk_type", "pan_type", "type"):
            value = str(resource.get(key) or "").strip().casefold()
            if value:
                resource_type = value
                break
        pan_type = _TYPE_MAP.get(resource_type) or _classify_pan(link)
        pan_label = str(
            resource.get("resource_type_display")
            or resource.get("disk_type_display")
            or resource_type
        ).strip()
        description = str(resource.get("description") or resource.get("remark") or "").strip()
        title = str(resource.get("title") or "").strip()
        file_size = str(resource.get("file_size") or "").strip()
        if file_size and description and file_size.casefold() not in description.casefold():
            description = f"{description}（{file_size}）"
        return SiteHit(
            share_url=link,
            receive_code=receive_code,
            resource_title=description or title or movie_title,
            text=description or title or movie_title,
            pan_type=pan_type,
            pan_label=pan_label,
            source_title=movie_title,
            channel_name="聚影",
            pub_date=str(resource.get("created_at") or resource.get("added_at") or "").strip() or None,
            year=year,
        )

    def _reset_diagnostics(self) -> None:
        self.last_error = ""
        self.last_error_status = None
        self.last_retry_after = 0
        self.last_source_status = {}
        self.last_summary = {}
        self.last_cache_hit = False
        self.last_result_count = 0

    def _request(self, params: dict[str, Any]):
        url = f"{self.domain}/api/dev/search/aggregate/?{urlencode(params)}"
        return self._client().get(url, headers=self._headers())

    def _decode_response(self, response) -> dict[str, Any] | None:
        status = int(getattr(response, "status_code", 0) or 0)
        if status == 401:
            self.app_auth_valid = False
            self.last_error_status = 401
            self.last_error = "聚影开发者鉴权失败"
            logger.warning("【TG115】聚影开发者鉴权失败 HTTP 401")
            return None
        if status == 403:
            self.last_error_status = 403
            self.last_error = "聚影访问被拒绝或 IP 白名单不匹配"
            logger.warning("【TG115】聚影访问被拒绝 HTTP 403")
            return None
        if status == 429:
            self.last_error_status = 429
            self.last_retry_after = _retry_after_seconds(getattr(response, "headers", {}))
            suffix = f"，{self.last_retry_after} 秒后重试" if self.last_retry_after else ""
            self.last_error = f"聚影接口限流{suffix}"
            logger.warning(
                "【TG115】聚影接口限流 HTTP 429 retry_after=%s", self.last_retry_after
            )
            return None
        if status >= 500:
            self.last_error_status = status
            self.last_error = "聚影服务暂时不可用"
            logger.warning("【TG115】聚影服务异常 HTTP %s", status)
            return None
        if status != 200:
            self.last_error_status = status
            self.last_error = "聚影请求失败"
            logger.warning("【TG115】聚影请求失败 HTTP %s", status)
            return None
        try:
            data = response.json()
        except Exception:  # noqa: BLE001
            self.last_error = "聚影响应不是有效 JSON"
            logger.warning("【TG115】聚影响应解析失败 category=non_json")
            return None
        if not isinstance(data, dict):
            self.last_error = "聚影响应结构无效"
            return None
        return data

    def _public_error_message(self) -> str:
        if self.last_error_status == 401:
            return "AppID/API Key 无效或凭证已禁用（401）"
        if self.last_error_status == 403:
            return "访问被拒绝，请检查 IP 白名单（403）"
        if self.last_error_status == 429:
            return self.last_error or "接口限流（429）"
        if self.last_error_status and self.last_error_status >= 500:
            return "聚影服务暂时不可用"
        return self.last_error or "聚影接口返回异常"

    def _capture_diagnostics(self, data: dict[str, Any]) -> None:
        self.last_cache_hit = data.get("cache_hit") is True
        source_status = data.get("source_status")
        if isinstance(source_status, dict):
            self.last_source_status = {
                str(key): str(value)
                for key, value in source_status.items()
                if str(key) in {"juying", "pansou"}
                and str(value) in {"ok", "unavailable", "skipped"}
            }
            if self.last_source_status.get("juying") == "unavailable":
                self.last_error = "聚影站内来源暂时不可用"
        summary = data.get("summary")
        if isinstance(summary, dict):
            for key in ("movies", "resources", "juying_resources", "pansou_resources"):
                try:
                    self.last_summary[key] = max(0, int(summary.get(key) or 0))
                except (TypeError, ValueError):
                    continue

    def _do_search(self, keyword: str, year: int | None, media_type: Any) -> list[SiteHit]:
        params: dict[str, Any] = {
            "q": keyword,
            "fuzzy": "true",
            "source": "juying",
            "local_limit": 20,
            "pansou_limit": 1,
        }
        requested_year = _valid_year(year)
        if requested_year:
            params["year"] = requested_year
        developer_type = _developer_media_type(media_type)
        if developer_type:
            params["type"] = developer_type

        data = self._decode_response(self._request(params))
        if data is None:
            return []
        if str(data.get("status") or "").casefold() != "success":
            self.last_error = "聚影返回业务错误"
            logger.warning("【TG115】聚影搜索失败 category=business_error")
            return []
        self.app_auth_valid = True
        self._capture_diagnostics(data)

        container = data.get("data") if isinstance(data.get("data"), dict) else data
        resources = container.get("resources") if isinstance(container, dict) else []
        movies = container.get("movies") if isinstance(container, dict) else []
        if not isinstance(resources, list):
            self.last_error = "聚影资源列表结构无效"
            return []
        movie_map: dict[str, dict[str, Any]] = {}
        if isinstance(movies, list):
            movie_map = {
                str(item.get("id")): item
                for item in movies
                if isinstance(item, dict) and item.get("id") is not None
            }

        hits: list[SiteHit] = []
        seen = set()
        for resource in resources:
            if not isinstance(resource, dict):
                continue
            provider = str(resource.get("provider") or "juying").strip().casefold()
            if provider not in {"", "juying"}:
                continue
            link = str(resource.get("share_link") or "").strip()
            if not link or link.casefold() == "javascript:;" or link.casefold() in seen:
                continue
            parsed_link = urlparse(link)
            if parsed_link.scheme not in {"http", "https", "magnet"}:
                continue
            seen.add(link.casefold())

            movie = movie_map.get(str(resource.get("movie_id")), {})
            movie_title = str(
                resource.get("movie_title") or movie.get("title") or keyword
            ).strip()
            description = str(resource.get("description") or "").strip()
            resource_type = str(resource.get("resource_type") or "").strip().casefold()
            pan_type = _TYPE_MAP.get(resource_type) or _classify_pan(link)
            receive_code = str(resource.get("extraction_code") or "").strip()
            if not receive_code:
                query = dict(parse_qsl(parsed_link.query, keep_blank_values=True))
                receive_code = str(
                    query.get("pwd")
                    or query.get("password")
                    or query.get("receive_code")
                    or ""
                ).strip()
            actual_year = _valid_year(
                resource.get("release_year") or movie.get("release_year")
            ) or requested_year
            pan_label = str(
                resource.get("resource_type_display") or resource_type
            ).strip()
            hits.append(
                SiteHit(
                    share_url=link,
                    receive_code=receive_code,
                    resource_title=description or movie_title,
                    text=description or movie_title,
                    pan_type=pan_type,
                    pan_label=pan_label,
                    source_title=movie_title,
                    channel_name="聚影",
                    pub_date=str(resource.get("added_at") or "").strip() or None,
                    year=actual_year,
                )
            )
        self.last_result_count = len(hits)
        logger.info(
            "【TG115】聚影开发者搜索完成 count=%s cache_hit=%s source_status=%s",
            len(hits),
            self.last_cache_hit,
            self.last_source_status.get("juying", "unknown"),
        )
        return hits

    def _headers(self) -> dict[str, str]:
        return {
            "X-App-Id": self.app_id,
            "X-App-Key": self.api_key,
            "Accept": "application/json",
        }

    def _client(self):
        if self._http is None:
            import httpx

            kwargs: dict[str, Any] = {
                "timeout": 15.0,
                # 聚影站点已上线反自动化风控（client_not_allowed）：非浏览器
                # UA 的请求会被 403 拦截，因此统一使用浏览器 UA。
                "headers": {
                    "User-Agent": (
                        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
                        "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
                    ),
                    "Accept-Language": "zh-CN,zh;q=0.9",
                },
                "follow_redirects": True,
                "trust_env": False,
            }
            if self.proxy:
                kwargs["proxy"] = self.proxy
            self._http = httpx.Client(**kwargs)
        return self._http
