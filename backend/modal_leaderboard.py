"""Serverless global leaderboard backend for Dino Runner on Modal.

Deploy with:
    modal deploy backend/modal_leaderboard.py
"""

from datetime import datetime, timezone
import re
import modal

APP_NAME = "dino-runner-leaderboard"
DICT_NAME = "dino-runner-scores-v1"
BOARD_KEY = "board"
MAX_STORED_PLAYERS = 100
VALID_CHARACTERS = {"dino", "lara", "geralt"}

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


def _level_for_score(score: int) -> int:
    return max(1, (max(0, int(score)) // 1000) + 1)


def _is_score_plausible(score: int, duration_sec: float) -> bool:
    # Account for high-tier speed (~35 pts/sec) + weapon target kill bonuses (+25/+35)
    max_plausible = int(duration_sec * 55) + 120
    return score <= max_plausible


def _load_board() -> dict:
    data = store.get(BOARD_KEY)
    if not isinstance(data, dict):
        return {"players": {}, "totalRuns": 0}
    players = data.get("players")
    if not isinstance(players, dict):
        players = {}
    total_runs = int(data.get("totalRuns", 0) or 0)
    return {"players": players, "totalRuns": total_runs}


def _sorted_entries(players: dict) -> list[dict]:
    entries = list(players.values())
    entries.sort(key=lambda e: (-int(e["score"]), e.get("createdAt", "")))
    return entries


def _build_response(board: dict, limit: int = 10) -> dict:
    ranked = _sorted_entries(board["players"])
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
                "createdAt": entry.get("createdAt", ""),
            }
        )

    return {
        "best": top[0] if top else None,
        "top": top,
        "totalRuns": int(board["totalRuns"]),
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

    web_app = FastAPI(title="Dino Runner Leaderboard API", version="1.3.0")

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

    @web_app.get("/health")
    def health():
        return {"ok": True, "service": APP_NAME, "version": "1.3.0"}

    @web_app.get("/leaderboard")
    def get_leaderboard(limit: int = Query(default=10, ge=1, le=50)):
        board = _load_board()
        return _build_response(board, limit=limit)

    @web_app.post("/scores")
    def submit_score(payload: ScoreSubmission):
        if not _is_score_plausible(payload.score, payload.durationSec):
            raise HTTPException(
                status_code=400,
                detail="Рахунок не відповідає тривалості забігу",
            )

        name = _sanitize_name(payload.name)
        character = _sanitize_character(payload.character)
        level = _level_for_score(payload.score)
        player_key = name.casefold()
        now_iso = datetime.now(timezone.utc).isoformat()

        board = _load_board()
        players = board["players"]

        prev_ranked = _sorted_entries(players)
        prev_world_best = int(prev_ranked[0]["score"]) if prev_ranked else 0

        existing = players.get(player_key)
        is_new_personal_best = existing is None or payload.score > int(existing["score"])

        if is_new_personal_best:
            players[player_key] = {
                "name": name,
                "score": int(payload.score),
                "level": level,
                "maxSpeed": round(float(payload.maxSpeed), 1),
                "durationSec": round(float(payload.durationSec), 1),
                "kills": int(payload.kills),
                "character": character,
                "createdAt": now_iso,
            }

        ranked = _sorted_entries(players)[:MAX_STORED_PLAYERS]
        board["players"] = {entry["name"].casefold(): entry for entry in ranked}
        board["totalRuns"] = int(board["totalRuns"]) + 1
        store[BOARD_KEY] = board

        rank = None
        for idx, entry in enumerate(ranked):
            if entry["name"].casefold() == player_key:
                rank = idx + 1
                break

        result = _build_response(board, limit=10)
        result.update(
            {
                "accepted": True,
                "playerName": name,
                "character": character,
                "level": level,
                "submittedScore": int(payload.score),
                "isNewPersonalBest": is_new_personal_best,
                "isNewWorldRecord": payload.score > prev_world_best,
                "rank": rank,
            }
        )
        return result

    return web_app
