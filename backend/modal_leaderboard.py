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

app = modal.App(APP_NAME)

image = modal.Image.debian_slim(python_version="3.11").pip_install(
    "fastapi[standard]>=0.115.0"
)

store = modal.Dict.from_name(DICT_NAME, create_if_missing=True)


def _sanitize_name(raw: str) -> str:
    cleaned = re.sub(r"[\x00-\x1f\x7f<>\"'`]+", "", (raw or "").strip())
    cleaned = re.sub(r"\s+", " ", cleaned)
    return cleaned[:16] if cleaned else "Аноним"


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
    top = [
        {
            "rank": idx + 1,
            "name": entry["name"],
            "score": int(entry["score"]),
            "maxSpeed": round(float(entry.get("maxSpeed", 1.0)), 1),
            "createdAt": entry.get("createdAt", ""),
        }
        for idx, entry in enumerate(ranked[:limit])
    ]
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

    web_app = FastAPI(title="Dino Runner Leaderboard API", version="1.0.0")

    web_app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=False,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Content-Type"],
    )

    class ScoreSubmission(BaseModel):
        name: str = Field(default="Аноним", max_length=32)
        score: int = Field(..., ge=1, le=99999)
        durationSec: float = Field(..., ge=0.4, le=86400)
        maxSpeed: float = Field(default=1.0, ge=1.0, le=3.0)

    @web_app.get("/health")
    def health():
        return {"ok": True, "service": APP_NAME}

    @web_app.get("/leaderboard")
    def get_leaderboard(limit: int = Query(default=10, ge=1, le=50)):
        board = _load_board()
        return _build_response(board, limit=limit)

    @web_app.post("/scores")
    def submit_score(payload: ScoreSubmission):
        # Basic anti-cheat sanity check: max theoretical score rate is ~27 pts/sec
        max_plausible = int(payload.durationSec * 36) + 45
        if payload.score > max_plausible:
            raise HTTPException(
                status_code=400,
                detail="Score is inconsistent with run duration",
            )

        name = _sanitize_name(payload.name)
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
                "maxSpeed": round(float(payload.maxSpeed), 1),
                "createdAt": now_iso,
            }

        # Keep storage compact: retain top MAX_STORED_PLAYERS by score
        ranked = _sorted_entries(players)[:MAX_STORED_PLAYERS]
        board["players"] = {entry["name"].casefold(): entry for entry in ranked}
        board["totalRuns"] = int(board["totalRuns"]) + 1
        store[BOARD_KEY] = board

        # Find player's current rank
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
                "submittedScore": int(payload.score),
                "isNewPersonalBest": is_new_personal_best,
                "isNewWorldRecord": payload.score > prev_world_best,
                "rank": rank,
            }
        )
        return result

    return web_app
