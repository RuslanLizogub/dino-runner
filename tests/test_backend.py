import unittest
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "backend"))
import modal_leaderboard as lb


class TestLeaderboardLogic(unittest.TestCase):
    def test_sanitize_name(self):
        self.assertEqual(lb._sanitize_name("  Ruslan  "), "Ruslan")
        self.assertEqual(lb._sanitize_name("<script>Hero</script>"), "scriptHero/script"[:16])
        self.assertEqual(lb._sanitize_name("   "), "Анонім")
        self.assertEqual(len(lb._sanitize_name("VeryLongPlayerNickname12345")), 16)

    def test_sanitize_character(self):
        self.assertEqual(lb._sanitize_character("dino"), "dino")
        self.assertEqual(lb._sanitize_character("LARA"), "lara")
        self.assertEqual(lb._sanitize_character("Geralt"), "geralt")
        self.assertEqual(lb._sanitize_character("unknown"), "dino")
        self.assertEqual(lb._sanitize_character(None), "dino")

    def test_level_calculation_every_1000_points(self):
        self.assertEqual(lb._level_for_score(0), 1)
        self.assertEqual(lb._level_for_score(999), 1)
        self.assertEqual(lb._level_for_score(1000), 2)
        self.assertEqual(lb._level_for_score(5720), 6)

    def test_plausibility_allows_legit_high_tier_runs_and_blocks_cheats(self):
        # Legit 5720-pt run over ~200 seconds with weapon kill bonuses
        self.assertTrue(lb._is_score_plausible(5720, 200.0))
        # Legit fast 1000-pt run in 45s with target kills
        self.assertTrue(lb._is_score_plausible(1000, 45.0))
        # Cheat: 9999 points in 5 seconds
        self.assertFalse(lb._is_score_plausible(9999, 5.0))

    def test_build_response_sorts_and_preserves_character_level_and_duration(self):
        board = {
            "totalRuns": 7,
            "players": {
                "alex": {
                    "name": "Alex",
                    "score": 1200,
                    "level": 2,
                    "maxSpeed": 1.6,
                    "durationSec": 72.4,
                    "character": "lara",
                    "createdAt": "2026-12-20T10:00:00Z",
                },
                "geraltfan": {
                    "name": "GeraltFan",
                    "score": 3450,
                    "level": 4,
                    "maxSpeed": 2.3,
                    "durationSec": 154.2,
                    "kills": 18,
                    "character": "geralt",
                    "createdAt": "2026-12-20T10:05:00Z",
                },
                "legacy": {
                    "name": "Legacy",
                    "score": 5720,
                    "maxSpeed": 2.2,
                    "createdAt": "2026-12-19T12:00:00Z",
                },
            },
        }

        res = lb._build_response(board, limit=10)
        self.assertEqual(res["totalRuns"], 7)
        self.assertEqual(res["totalPlayers"], 3)
        # Legacy record (5720) gracefully gets default dino + computed level 6 + None duration
        self.assertEqual(res["best"]["name"], "Legacy")
        self.assertEqual(res["best"]["character"], "dino")
        self.assertEqual(res["best"]["level"], 6)
        self.assertIsNone(res["best"]["durationSec"])
        self.assertEqual([p["rank"] for p in res["top"]], [1, 2, 3])
        self.assertEqual([p["character"] for p in res["top"]], ["dino", "geralt", "lara"])
        self.assertEqual(res["top"][1]["durationSec"], 154.2)
        self.assertEqual(res["top"][1]["kills"], 18)
        self.assertIsNone(res["best"]["kills"])


if __name__ == "__main__":
    unittest.main()
