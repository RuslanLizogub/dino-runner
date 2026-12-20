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
        self.assertEqual(lb._sanitize_character("mixed"), "mixed")
        self.assertEqual(lb._sanitize_character("MIXED"), "mixed")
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
                "switcher": {
                    "name": "Switcher",
                    "score": 2100,
                    "level": 3,
                    "maxSpeed": 1.9,
                    "durationSec": 95.0,
                    "kills": 6,
                    "character": "mixed",
                    "createdAt": "2026-12-20T10:08:00Z",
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
        self.assertEqual(res["totalPlayers"], 4)
        # Legacy record (5720) gracefully gets default dino + computed level 6 + None duration
        self.assertEqual(res["best"]["name"], "Legacy")
        self.assertEqual(res["best"]["character"], "dino")
        self.assertEqual(res["best"]["level"], 6)
        self.assertIsNone(res["best"]["durationSec"])
        self.assertEqual([p["rank"] for p in res["top"]], [1, 2, 3, 4])
        self.assertEqual([p["character"] for p in res["top"]], ["dino", "geralt", "mixed", "lara"])
        self.assertEqual(res["top"][1]["durationSec"], 154.2)
        self.assertEqual(res["top"][1]["kills"], 18)
        self.assertIsNone(res["best"]["kills"])

    def test_version_normalization_and_board_key_isolation(self):
        self.assertEqual(lb._normalize_version(None), lb.CURRENT_VERSION)
        self.assertEqual(lb._normalize_version("v4.1"), "4.1")
        self.assertEqual(lb._normalize_version("4.2.0"), "4.2.0")
        self.assertEqual(lb._normalize_version("legacy"), "legacy")
        self.assertEqual(lb._normalize_version("bad!!", default_current=False), None)
        self.assertEqual(lb._board_key_for_version("4.1"), "board:4.1")
        self.assertEqual(lb._board_key_for_version("4.2"), "board:4.2")
        self.assertEqual(lb._board_key_for_version("legacy"), "board")
        self.assertNotEqual(
            lb._board_key_for_version("4.1"),
            lb._board_key_for_version("legacy"),
        )

    def test_per_hero_filter_excludes_mixed_runs_and_keeps_overall_deduplicated(self):
        board = {
            "version": "4.1",
            "totalRuns": 5,
            "entries": {
                "anna:lara": {
                    "name": "Anna",
                    "score": 800,
                    "level": 1,
                    "maxSpeed": 1.4,
                    "durationSec": 45.0,
                    "kills": 3,
                    "character": "lara",
                    "version": "4.1",
                    "createdAt": "2026-12-20T12:00:00Z",
                },
                "anna:mixed": {
                    "name": "Anna",
                    "score": 1500,
                    "level": 2,
                    "maxSpeed": 1.7,
                    "durationSec": 70.0,
                    "kills": 5,
                    "character": "mixed",
                    "version": "4.1",
                    "createdAt": "2026-12-20T12:05:00Z",
                },
                "max:geralt": {
                    "name": "Max",
                    "score": 1100,
                    "level": 2,
                    "maxSpeed": 1.6,
                    "durationSec": 60.0,
                    "kills": 4,
                    "character": "geralt",
                    "version": "4.1",
                    "createdAt": "2026-12-20T12:02:00Z",
                },
            },
        }

        overall = lb._build_response(board, limit=10, character_filter="all")
        self.assertEqual(overall["version"], "4.1")
        self.assertEqual([p["name"] for p in overall["top"]], ["Anna", "Max"])
        self.assertEqual(overall["top"][0]["character"], "mixed")
        self.assertEqual(overall["top"][0]["score"], 1500)

        lara_only = lb._build_response(board, limit=10, character_filter="lara")
        self.assertEqual(lara_only["characterFilter"], "lara")
        self.assertEqual([p["name"] for p in lara_only["top"]], ["Anna"])
        self.assertEqual(lara_only["top"][0]["score"], 800)
        self.assertEqual(lara_only["top"][0]["character"], "lara")

        geralt_only = lb._build_response(board, limit=10, character_filter="geralt")
        self.assertEqual([p["name"] for p in geralt_only["top"]], ["Max"])

        dino_only = lb._build_response(board, limit=10, character_filter="dino")
        self.assertEqual(dino_only["top"], [])
        self.assertIsNone(dino_only["best"])


if __name__ == "__main__":
    unittest.main()
