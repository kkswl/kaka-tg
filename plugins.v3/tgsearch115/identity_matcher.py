# -*- coding: utf-8 -*-
"""Reuse MoviePilot's native media recognition to confirm transfer candidates."""
from dataclasses import dataclass
from app.chain.media import MediaChain
from app.sdk.media import MetaInfo
from app.helper.torrent import TorrentHelper
from app.sdk.logging import logger
from app.schemas.types import MediaSource
from .host_compat import media_identity, source_specific_id
from .media_types import is_tv_media, same_media_type
from .season_support import candidate_seasons
from .year_policy import decide_year_policy
from .candidate_identity import extract_candidate_tmdb


@dataclass
class IdentityResult:
    confirmed: bool
    match_source: str = "rejected"
    candidate_media_id: str = ""
    reason: str = ""
    recognition_attempted: bool = False
    year_policy: str = ""
    identity_path: str = "rejected_before_recognition"
    candidate_year: int | None = None
    target_season_year: int | None = None


def _normalize_id(value) -> str:
    return str(value or "").strip()


def _select_recognized_media(value, target_identity):
    """Prefer an exact-ID item when MoviePilot TMDB search returns a list."""
    candidates = list(value) if isinstance(value, (list, tuple)) else [value]
    candidates = [item for item in candidates if item]
    return next((item for item in candidates if media_identity(item) == target_identity),
                candidates[0] if candidates else None)


def confirm_candidate_identity(
        subscribe, target_media, torrent, recognize_candidate=None) -> IdentityResult:
    """Confirm one candidate without causing download or subscription side effects."""
    identity_title = str(
        getattr(torrent, "_tg115_identity_title", "") or torrent.title or ""
    ).strip()
    if not identity_title:
        return IdentityResult(False, reason="候选缺少可识别标题")

    explicit_candidate_tmdb = extract_candidate_tmdb(identity_title)
    expected_tmdb = _normalize_id(
        source_specific_id(subscribe, MediaSource.TMDB) or source_specific_id(target_media, MediaSource.TMDB)
    )
    if explicit_candidate_tmdb and expected_tmdb and explicit_candidate_tmdb != expected_tmdb:
        return IdentityResult(False, reason="候选显式 TMDB ID 不一致")

    try:
        candidate_meta = MetaInfo(
            title=identity_title,
            subtitle=str(torrent.description or ""),
        )
    except Exception:
        return IdentityResult(False, reason="候选元信息解析失败")

    year_decision = decide_year_policy(subscribe, target_media, identity_title)
    diagnostic = {
        "year_policy": year_decision.policy,
        "candidate_year": year_decision.candidate_year,
        "target_season_year": year_decision.target_season_year,
    }
    if year_decision.hard_reject:
        return IdentityResult(False, reason="电影候选年份不匹配", **diagnostic)
    try:
        local_match = TorrentHelper.match_torrent(
            mediainfo=target_media,
            torrent_meta=candidate_meta,
            torrent=torrent,
        )
    except Exception as e:
        if isinstance(e, AttributeError) and "value" in str(e):
            return IdentityResult(False, reason="媒体类型兼容错误，候选已安全拒绝", **diagnostic)
        return IdentityResult(False, reason=f"本地身份初筛异常: {type(e).__name__}", **diagnostic)
    # A 115 share's message often only has a generic title.  After an explicit
    # read-only file-name probe, MediaChain + exact media ID is safer than
    # rejecting a known alias before it can be confirmed.
    if not local_match and not getattr(torrent, "_tg115_metadata_verified", False):
        return IdentityResult(False, reason="标题、别名、年份或媒体类型不匹配", **diagnostic)

    target_type = getattr(target_media, "type", None)
    if is_tv_media(target_type):
        expected_season = getattr(subscribe, "season", None)
        if expected_season is None:
            expected_season = getattr(target_media, "season", None)
        expected_season = int(expected_season if expected_season is not None else 1)
        seasons = candidate_seasons(torrent)
        if not seasons:
            seasons.update(int(item) for item in (
                getattr(candidate_meta, "season_list", None) or []
            ))
        if not seasons:
            candidate_season = getattr(candidate_meta, "begin_season", None)
            if candidate_season is not None:
                seasons.add(int(candidate_season))
        if expected_season not in seasons:
            candidate_text = ",".join(f"S{item:02d}" for item in sorted(seasons)) \
                or "无明确季号"
            return IdentityResult(
                False,
                reason=f"季号不匹配: 需要 S{expected_season:02d}，候选 {candidate_text}",
                **diagnostic,
            )

    target_identity = media_identity(subscribe)
    if not target_identity[0]:
        return IdentityResult(False, reason="订阅缺少有效媒体来源与 ID，禁止自动转存", **diagnostic)
    target_tmdb = source_specific_id(subscribe, MediaSource.TMDB)

    # A plugin-side fallback may resolve the subscribed TMDB record directly
    # when MP's generic recognizer loses its PostgreSQL cursor. It is still
    # required to match the actual candidate title against that official record.
    setattr(candidate_meta, "_tg115_target_tmdb_id", target_tmdb)
    setattr(candidate_meta, "_tg115_target_media_source", target_identity[0])
    setattr(candidate_meta, "_tg115_target_type", target_type)

    try:
        if recognize_candidate:
            recognized = recognize_candidate(
                candidate_meta,
                getattr(subscribe, "episode_group", None),
            )
        else:
            recognized = MediaChain().recognize_by_meta(
                candidate_meta,
                media_source=target_identity[0],
                mtype=target_type,
                episode_group=getattr(subscribe, "episode_group", None),
                obtain_images=False,
            )
    except Exception as e:
        logger.warn(f"【TG115】MoviePilot 候选媒体识别异常 type={type(e).__name__}")
        return IdentityResult(
            False,
            match_source="identity_unavailable",
            reason="MoviePilot 媒体识别暂时不可用，将在下一周期重试",
            recognition_attempted=True,
            identity_path=("share_metadata_tmdb_fallback" if not local_match else "local_match"),
            **diagnostic,
        )
    candidate_media = _select_recognized_media(recognized, target_identity)
    if not candidate_media:
        return IdentityResult(
            False, reason="MoviePilot 无法识别候选媒体", recognition_attempted=True,
            identity_path=("share_metadata_tmdb_fallback" if not local_match else "local_match"),
            **diagnostic,
        )
    if getattr(candidate_media, "_tg115_target_metadata_fallback", False):
        try:
            if not TorrentHelper.match_torrent(
                    mediainfo=candidate_media, torrent_meta=candidate_meta, torrent=torrent):
                return IdentityResult(
                    False, reason="候选未通过目标 TMDB 标题/别名核验",
                    recognition_attempted=True,
                    identity_path="share_metadata_tmdb_fallback",
                    **diagnostic,
                )
        except Exception as exc:
            return IdentityResult(
                False, reason=f"目标 TMDB 标题核验异常: {type(exc).__name__}",
                recognition_attempted=True,
                identity_path="share_metadata_tmdb_fallback",
                **diagnostic,
            )

    if not same_media_type(getattr(candidate_media, "type", None), target_type):
        return IdentityResult(
            False, reason="候选媒体类型与订阅不一致", recognition_attempted=True,
            identity_path=("share_metadata_tmdb_fallback" if not local_match else "local_match"),
            **diagnostic,
        )

    candidate_identity = media_identity(candidate_media)
    if candidate_identity[0] and candidate_identity[0] != target_identity[0]:
        try:
            chain = MediaChain()
            converted = chain.convert_media_identity(
                target_source=target_identity[0],
                media_source=candidate_identity[0],
                media_id=candidate_identity[1],
                mtype=target_type,
                season=getattr(subscribe, "season", None) if is_tv_media(target_type) else None,
            )
            # V3 returns source-native details, not a MediaInfo.  Never stamp
            # the subscription's ID onto that payload: recognize the mapped
            # ID, then compare the complete identity below.
            if isinstance(converted, dict):
                mapped_source, mapped_id = media_identity(converted)
                if not mapped_source and not {"media_source", "media_id"}.intersection(converted):
                    mapped_source = target_identity[0]
                    mapped_id = str(converted.get("id") or "").strip()
                if (mapped_source, mapped_id) != target_identity:
                    return IdentityResult(
                        False, reason="候选跨来源映射 ID 不一致", recognition_attempted=True,
                        **diagnostic,
                    )
                mapped_season = converted.get("season")
                target_season = getattr(subscribe, "season", None)
                if (is_tv_media(target_type) and mapped_season is not None
                        and target_season is not None and int(mapped_season) != int(target_season)):
                    return IdentityResult(
                        False, reason="候选跨来源映射季号不一致", recognition_attempted=True,
                        **diagnostic,
                    )
                candidate_media = chain.recognize_media(
                    media_source=mapped_source, media_id=mapped_id,
                    mtype=target_type, cache=True,
                    episode_group=getattr(subscribe, "episode_group", None),
                )
            else:
                candidate_media = converted
            candidate_identity = media_identity(candidate_media)
        except Exception as exc:
            logger.warning("【TG115】候选跨来源身份核验异常 type=%s", type(exc).__name__)
            return IdentityResult(
                False, match_source="identity_unavailable",
                reason="MoviePilot 媒体来源转换暂不可用",
                recognition_attempted=True, **diagnostic,
            )
    if candidate_identity == target_identity and same_media_type(
            getattr(candidate_media, "type", None), target_type):
        return IdentityResult(
            True, "media_identity", candidate_identity[1], "媒体来源、ID 与类型一致",
            recognition_attempted=True,
            identity_path=("share_metadata_tmdb_fallback" if not local_match else "local_match"),
            **diagnostic,
        )
    return IdentityResult(
        False, candidate_media_id=candidate_identity[1] or "",
        reason="候选媒体来源或 ID 不一致", recognition_attempted=True,
        **diagnostic,
    )
