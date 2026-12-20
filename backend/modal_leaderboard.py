"""Serverless global leaderboard backend for Dino Runner on Modal.

Version-scoped seasons + fair per-hero leaderboards:
- Each game version (`CURRENT_VERSION`) gets its own isolated leaderboard (`board:<version>`),
  so balance or difficulty changes always start fresh and fairly.
- Pre-versioned runs stored under legacy key `"board"` remain preserved as read-only `"legacy"`.
- Scores are tracked per `(player, character)` where `character` is `"dino"`, `"lara"`, `"geralt"`,
  or `"mixed"`. Individual hero boards only include pure runs of that hero and exclude `"mixed"`.

Deploy with:
    modal deploy backend/modal_leaderboard.py
"""

from datetime import datetime, timezone
import re
import modal

APP_NAME = "dino-runner-leaderboard"
DICT_NAME = "dino-runner-scores-v1"
LEGACY_BOARD_KEY = "board"
VERSIONS_KEY = "versions"
CURRENT_VERSION = "4.1"
LEGACY_VERSION = "legacy"
MAX_STORED_PER_BUCKET = 100
HERO_CHARACTERS = ("dino", "lara", "geralt")
VALID_CHARACTERS = {"dino", "lara", "geralt", "mixed"}
VERSION_RE = re.compile(r"^\d+\.\d+(?:\.\d+)?$")

app = modal.App(APP_NAME)

image = modal.Image.debian_slim(python_version="3.11").pip_install(
    "fastapi[standard]>=0.115.0"
)

store = modal.Dict.from_name(DICT_NAME, create_if_missing=True)


def _sanitize_name(raw: str) -> str:
    cleaned = re.sub(r"[\x00-\x1f\x7f<>\"'`]+", "", (raw or "").strip())
    cleaned = re.sub(r"\s+", " ", cleaned)
    return cleaned[:16] if cleaned else "Анонім"


def _sanitize_character(raw: str | None) -> str:
    val = (raw or "dino").strip().lower()
    return val if val in VALID_CHARACTERS else "dino"


def _sanitize_character_filter(raw: str | None) -> str:
    val = (raw or "all").strip().lower()
    return val if val in VALID_CHARACTERS else "all"


def _normalize_version(raw: str | None, *, default_current: bool = True) -> str | None:
    if raw is None:
        return CURRENT_VERSION if default_current else None
    cleaned = str(raw).strip().lower()
    if not cleaned:
        return CURRENT_VERSION if default_current else None
    if cleaned == LEGACY_VERSION:
        return LEGACY_VERSION
    if cleaned.startswith("v"):
        cleaned = cleaned[1:]
    if VERSION_RE.match(cleaned):
        return cleaned
    return CURRENT_VERSION if default_current else None


def _board_key_for_version(version: str) -> str:
    if version == LEGACY_VERSION:
        return LEGACY_BOARD_KEY
    return f"board:{version}"


def _level_for_score(score: int) -> int:
    return max(1, (max(0, int(score)) // 1000) + 1)


def _is_score_plausible(score: int, duration_sec: float) -> bool:
    # Account for high-tier speed (~35 pts/sec) + weapon target kill bonuses (+25/+35)
    max_plausible = int(duration_sec * 55) + 120
    return score <= max_plausible


def _normalize_board_dict(data: dict | None, version: str) -> dict:
    if not isinstance(data, dict):
        return {"version": version, "entries": {}, "totalRuns": 0}

    raw_entries = data.get("entries")
    if isinstance(raw_entries, dict):
        entries = dict(raw_entries)
    else:
        # Backward compatibility with legacy {"players": {player_key: entry}} format
        raw_players = data.get("players")
        entries = {}
        if isinstance(raw_players, dict):
            for key, entry in raw_players.items():
                if not isinstance(entry, dict) or "score" not in entry or "name" not in entry:
                    continue
                char = _sanitize_character(entry.get("character"))
                player_key = str(entry.get("name", key)).strip().casefold()
                entries[f"{player_key}:{char}"] = dict(entry)

    total_runs = int(data.get("totalRuns", 0) or 0)
    return {"version": version, "entries": entries, "totalRuns": total_runs}


def _load_board(version: str = CURRENT_VERSION) -> dict:
    norm_version = _normalize_version(version) or CURRENT_VERSION
    data = store.get(_board_key_for_version(norm_version))
    return _normalize_board_dict(data, norm_version)


def _version_sort_key(ver: str) -> tuple:
    if ver == LEGACY_VERSION:
        return (-1, ())
    parts = tuple(int(p) for p in ver.split(".") if p.isdigit())
    return (1, parts)


def _list_available_versions() -> list[str]:
    versions = {CURRENT_VERSION}
    saved = store.get(VERSIONS_KEY)
    if isinstance(saved, list):
        for item in saved:
            norm = _normalize_version(item, default_current=False)
            if norm:
                versions.add(norm)
    legacy = store.get(LEGACY_BOARD_KEY)
    if isinstance(legacy, dict):
        legacy_players = legacy.get("players") or legacy.get("entries")
        if isinstance(legacy_players, dict) and len(legacy_players) > 0:
            versions.add(LEGACY_VERSION)
    return sorted(versions, key=_version_sort_key, reverse=True)


def _register_version(version: str) -> None:
    saved = store.get(VERSIONS_KEY)
    versions = list(saved) if isinstance(saved, list) else []
    if version not in versions:
        versions.append(version)
        store[VERSIONS_KEY] = versions


def _rank_entries(entries_dict: dict, character_filter: str = "all") -> list[dict]:
    char_filter = _sanitize_character_filter(character_filter)
    best_by_player: dict[str, dict] = {}

    for entry in entries_dict.values():
        if not isinstance(entry, dict) or "name" not in entry or "score" not in entry:
            continue
        char = _sanitize_character(entry.get("character"))
        if char_filter != "all" and char != char_filter:
            continue

        player_key = str(entry["name"]).strip().casefold()
        score_int = int(entry["score"])
        created = str(entry.get("createdAt", ""))

        prev = best_by_player.get(player_key)
        if prev is None:
            best_by_player[player_key] = entry
        else:
            prev_score = int(prev["score"])
            prev_created = str(prev.get("createdAt", ""))
            if score_int > prev_score or (score_int == prev_score and created < prev_created):
                best_by_player[player_key] = entry

    ranked = list(best_by_player.values())
    ranked.sort(key=lambda e: (-int(e["score"]), str(e.get("createdAt", ""))))
    return ranked


def _trim_entries(entries_dict: dict) -> dict:
    """Keep top MAX_STORED_PER_BUCKET entries per character bucket so Dict stays compact."""
    buckets: dict[str, list[tuple[str, dict]]] = {}
    for key, entry in entries_dict.items():
        if not isinstance(entry, dict) or "score" not in entry:
            continue
        char = _sanitize_character(entry.get("character"))
        buckets.setdefault(char, []).append((key, entry))

    trimmed: dict[str, dict] = {}
    for items in buckets.values():
        items.sort(key=lambda kv: (-int(kv[1]["score"]), str(kv[1].get("createdAt", ""))))
        for key, entry in items[:MAX_STORED_PER_BUCKET]:
            trimmed[key] = entry
    return trimmed


def _build_response(
    board: dict,
    limit: int = 10,
    character_filter: str = "all",
    available_versions: list[str] | None = None,
) -> dict:
    version = board.get("version") or CURRENT_VERSION
    char_filter = _sanitize_character_filter(character_filter)
    entries = board.get("entries")
    if not isinstance(entries, dict):
        # Support tests passing legacy {"players": ...} directly
        board = _normalize_board_dict(board, version)
        entries = board["entries"]

    ranked = _rank_entries(entries, char_filter)
    top = []
    for idx, entry in enumerate(ranked[:limit]):
        score_int = int(entry["score"])
        raw_duration = entry.get("durationSec")
        duration_val = (
            round(float(raw_duration), 1)
            if isinstance(raw_duration, (int, float)) and raw_duration > 0
            else None
        )
        raw_kills = entry.get("kills")
        kills_val = int(raw_kills) if isinstance(raw_kills, (int, float)) and raw_kills >= 0 else None
        top.append(
            {
                "rank": idx + 1,
                "name": entry["name"],
                "score": score_int,
                "level": int(entry.get("level") or _level_for_score(score_int)),
                "maxSpeed": round(float(entry.get("maxSpeed", 1.0)), 1),
                "durationSec": duration_val,
                "kills": kills_val,
                "character": _sanitize_character(entry.get("character")),
                "version": entry.get("version") or version,
                "createdAt": entry.get("createdAt", ""),
            }
        )

    versions = available_versions if available_versions is not None else [CURRENT_VERSION]
    return {
        "version": version,
        "currentVersion": CURRENT_VERSION,
        "isCurrentVersion": version == CURRENT_VERSION,
        "characterFilter": char_filter,
        "availableVersions": versions,
        "best": top[0] if top else None,
        "top": top,
        "totalRuns": int(board.get("totalRuns", 0) or 0),
        "totalPlayers": len(ranked),
    }


@app.function(
    image=image,
    cpu=0.25,
    memory=256,
    scaledown_window=60,
)
@modal.concurrent(max_inputs=50)
@modal.asgi_app()
def api():
    from fastapi import FastAPI, HTTPException, Query
    from fastapi.middleware.cors import CORSMiddleware
    from pydantic import BaseModel, Field

    web_app = FastAPI(title="Dino Runner Leaderboard API", version="2.0.0")

    web_app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=False,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Content-Type"],
    )

    class ScoreSubmission(BaseModel):
        name: str = Field(default="Анонім", max_length=32)
        score: int = Field(..., ge=1, le=99999)
        durationSec: float = Field(..., ge=0.4, le=86400)
        maxSpeed: float = Field(default=1.0, ge=1.0, le=4.0)
        character: str = Field(default="dino", max_length=16)
        kills: int = Field(default=0, ge=0, le=9999)
        version: str | None = Field(default=None, max_length=16)

    @web_app.get("/health")
    def health():
        return {
            "ok": True,
            "service": APP_NAME,
            "apiVersion": "2.0.0",
            "gameVersion": CURRENT_VERSION,
        }

    @web_app.get("/leaderboard")
    def get_leaderboard(
        limit: int = Query(default=10, ge=1, le=50),
        version: str | None = Query(default=None, max_length=16),
        character: str = Query(default="all", max_length=16),
    ):
        target_version = _normalize_version(version) or CURRENT_VERSION
        board = _load_board(target_version)
        versions = _list_available_versions()
        return _build_response(
            board,
            limit=limit,
            character_filter=character,
            available_versions=versions,
        )

    @web_app.post("/scores")
    def submit_score(payload: ScoreSubmission):
        submitted_version = _normalize_version(payload.version, default_current=False)
        if submitted_version != CURRENT_VERSION:
            raise HTTPException(
                status_code=409,
                detail=(
                    f"Версія гри оновилася до v{CURRENT_VERSION}. "
                    "Онови сторінку (F5), щоб змагатися в актуальному рейтингу!"
                ),
            )

        if not _is_score_plausible(payload.score, payload.durationSec):
            raise HTTPException(
                status_code=400,
                detail="Рахунок не відповідає тривалості забігу",
            )

        name = _sanitize_name(payload.name)
        character = _sanitize_character(payload.character)
        level = _level_for_score(payload.score)
        player_key = name.casefold()
        entry_key = f"{player_key}:{character}"
        now_iso = datetime.now(timezone.utc).isoformat()

        board = _load_board(CURRENT_VERSION)
        entries = board["entries"]

        prev_overall = _rank_entries(entries, "all")
        prev_world_best = int(prev_overall[0]["score"]) if prev_overall else 0
        prev_player_overall = next(
            (int(e["score"]) for e in prev_overall if str(e["name"]).strip().casefold() == player_key),
            None,
        )

        prev_hero_ranked = _rank_entries(entries, character) if character != "mixed" else []
        prev_hero_best = int(prev_hero_ranked[0]["score"]) if prev_hero_ranked else 0

        existing_hero = entries.get(entry_key)
        is_new_hero_best = existing_hero is None or payload.score > int(existing_hero["score"])
        is_new_personal_best = prev_player_overall is None or payload.score > prev_player_overall

        if is_new_hero_best:
            entries[entry_key] = {
                "name": name,
                "score": int(payload.score),
                "level": level,
                "maxSpeed": round(float(payload.maxSpeed), 1),
                "durationSec": round(float(payload.durationSec), 1),
                "kills": int(payload.kills),
                "character": character,
                "version": CURRENT_VERSION,
                "createdAt": now_iso,
            }

        board["entries"] = _trim_entries(entries)
        board["totalRuns"] = int(board["totalRuns"]) + 1
        store[_board_key_for_version(CURRENT_VERSION)] = board
        _register_version(CURRENT_VERSION)

        overall_ranked = _rank_entries(board["entries"], "all")
        rank = next(
            (
                idx + 1
                for idx, entry in enumerate(overall_ranked)
                if str(entry["name"]).strip().casefold() == player_key
            ),
            None,
        )

        hero_rank = None
        if character != "mixed":
            hero_ranked = _rank_entries(board["entries"], character)
            hero_rank = next(
                (
                    idx + 1
                    for idx, entry in enumerate(hero_ranked)
                    if str(entry["name"]).strip().casefold() == player_key
                ),
                None,
            )

        versions = _list_available_versions()
        result = _build_response(
            board,
            limit=10,
            character_filter="all",
            available_versions=versions,
        )
        result.update(
            {
                "accepted": True,
                "playerName": name,
                "character": character,
                "level": level,
                "submittedScore": int(payload.score),
                "isNewPersonalBest": is_new_personal_best,
                "isNewHeroBest": is_new_hero_best,
                "isNewWorldRecord": payload.score > prev_world_best,
                "isNewHeroRecord": character != "mixed" and payload.score > prev_hero_best,
                "rank": rank,
                "heroRank": hero_rank,
            }
        )
        return result

    return web_app
