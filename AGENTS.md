# AGENTS.md — Dino Runner (`dino.logoshub.dev`)

This file gives coding agents complete context, architecture, invariants, deployment procedures, and verification commands for **Dino Runner**.

---

## 1. Project Overview & Live Infrastructure

- **Repository:** `https://github.com/RuslanLizogub/dino-runner` (public, default branch `main`)
- **Live Game URL:** `https://dino.logoshub.dev/`
  - **Hosting:** GitHub Pages auto-deploying directly from `main` (`/`) via root `CNAME` (`dino.logoshub.dev`).
  - **DNS:** Managed in Cloudflare (`logoshub.dev` zone): `CNAME dino.logoshub.dev -> ruslanlizogub.github.io` (`proxied: false` / DNS-only so GitHub Pages Let's Encrypt TLS stays healthy and auto-renews).
  - **Part of hub:** `logoshub.dev` (`RuslanLizogub/logoshub`, private repo on Cloudflare Pages).
- **Global Leaderboard Backend:** Modal serverless FastAPI app (`dino-runner-leaderboard`)
  - **Modal Workspace:** `ruslanlizogub0201` (Starter plan — \$30/mo free credits, \$20 soft workspace cap)
  - **Live API Base:** `https://ruslanlizogub0201--dino-runner-leaderboard-api.us-east.modal.run`
  - **Endpoints:** `GET /health`, `GET /leaderboard?limit=10&version=4.1&character=all`, `POST /scores`
  - **Storage:** Persistent `modal.Dict` named `dino-runner-scores-v1` with version-isolated keys (`board:<version>`, e.g. `board:4.1`), a `versions` registry, and read-only `"board"` (`"legacy"`) archive. Inside each version, best runs are stored per `(player, character)` (top 100 per bucket) + `totalRuns`.
  - **Cost-efficiency settings:** `cpu=0.25`, `memory=256`, `scaledown_window=60`, `@modal.concurrent(max_inputs=50)`, scales to zero (`min_containers=0`) when idle.

### Billing & Safety Guardrails
- Keep everything strictly within free tiers (GitHub Free, Cloudflare Free, Modal Starter free credits). Never enable paid plans or billing upgrades without explicit user consent.
- Never commit API keys, tokens, or secrets into Git.

---

## 2. Architecture & File Map

Zero-build, zero-runtime-dependency frontend using plain `<script src="...">` files so it works identically via `https://dino.logoshub.dev/`, local HTTP servers, and direct `file://` opens.

```text
dino-runner/
├── AGENTS.md                   # This agent handover & architecture guide
├── CNAME                       # Custom domain binding for GitHub Pages (dino.logoshub.dev)
├── README.md                   # User-facing documentation (Ukrainian)
├── index.html                  # Semantic layout, Hero Picker, Weapon HUD, Submit bar, Top-10 Modal
├── style.css                   # Responsive styling, Day/Sunset/Night CSS themes, modal & touch UI
├── js/
│   ├── progression.js          # UMD module (browser + Node tests): 3 heroes, weapon configs,
│   │                           # destructible rules, 1000-pt difficulty tiers & fair-gap physics math
│   ├── art.js                  # Canvas 2D vector/cel-shaded renderer: parallax biomes, 3 heroes,
│   │                           # cacti, tumbleweeds, bullseye target totems, birds, projectiles & FX
│   ├── audio.js                # Web Audio API synth (jump, land, 3 weapon SFX, shatter, ricochet,
│   │                           # milestone, level-up fanfare, game over)
│   ├── leaderboard.js          # Client for Modal API (single API_BASE constant for easy backend swap)
│   └── game.js                 # Game loop (rAF + clamped dt), physics, combat/projectiles,
│                               # streak bonuses, cached HUD updates, input & leaderboard UI binding
├── backend/
│   └── modal_leaderboard.py    # FastAPI + modal.Dict backend deployed via `modal deploy`
└── tests/
    ├── test_progression.mjs    # Node unit tests for weapons, tiers 0..10000+, jump invariance & UK labels
    ├── test_integrity.mjs      # DOM ID parity (game.js <-> index.html) & cache-busting version check
    └── test_backend.py         # Python unittest suite for sanitization, anti-cheat & legacy record compat
```

---

## 3. Core Game Design & Engineering Invariants

### Language & UX
- **100% Ukrainian (`uk-UA`)** for all user-facing strings, dates, canvas text, backend error messages, and `README.md`. Avoid Russian leftovers (`ы`, `э`, `ъ`, `ё`, etc.).
- Keep grammatical gender accurate for heroes (`Рекс ГОТОВИЙ`, `Лара ГОТОВА`, `Ґеральт ГОТОВИЙ`).

### Cache-Busting & Version-Scoped Ratings Contract (CRITICAL!)
- GitHub Pages serves static assets with `Cache-Control: max-age=600`.
- **Whenever you edit `style.css` or any `js/*.js` file, bump the `?v=X.Y.Z` query string identically on ALL 6 asset tags in `index.html`** (`style.css` + 5 scripts).
- **Whenever you release a new game version (mechanics, balance, or difficulty change):** bump `GAME_VERSION` (`js/progression.js`), `CURRENT_VERSION` (`backend/modal_leaderboard.py`), and `.version-pill` (`index.html`) together, then deploy both backend and frontend. Each version automatically starts a clean global leaderboard (`board:<version>`) and clean local personal best (`dino_runner_high_score_v<version>`), keeping previous versions in read-only archive and rejecting stale-version submissions (`HTTP 409`).
- `tests/test_integrity.mjs` enforces version parity across frontend/backend/HTML, matching `?v=X.Y.Z` on all 6 assets, and DOM ID parity between `js/game.js` and `index.html`.

### Heroes, Hitboxes & Asymmetric Weapons (`js/progression.js`)
- All 3 heroes share identical collision hitboxes (`40×54` standing, `68×30` ducking on `1100×400` logical canvas, `GROUND_Y = 330`) so the global leaderboard stays fair.
- Run attribution: single-hero runs are attributed to that hero (`dino`, `lara`, `geralt`) and locked at game over (switching hero on Game Over only prepares the next run). If a player switches hero on pause and resumes the same run, the run is attributed as `"mixed"` (`🔀 Змішаний`) across Game Over, Submit bar, and Modal leaderboard so it never counts toward an individual hero.
- Controls: Jump (`Space`/`↑`/`W`/Left click), Duck/Fast-fall (`↓`/`S`), Attack (`E`/`Shift`/`Enter`/Right click), Hero switch when not actively running (`1`/`2`/`3`), Leaderboard (`L`), Pause (`P`/`Esc`), Mute (`M`), Fullscreen (`F`), Hitbox debug (`H`).
- Asymmetric weapon balance:
  - `dino` (**🦖 Рекс** — `fireball`): medium speed (`680`), medium range (`440`), `1.45s` cooldown, wide `64px` splash explosion.
  - `lara` (**🏹 Лара** — `crossbow`): ultra-fast (`1280`), full-screen range (`1080`), fastest cooldown (`0.85s`), narrow hitbox, single-target (no pierce).
  - `geralt` (**⚔️ Ґеральт** — `sword`): spinning silver sword (`780`), `540px` range, `1.75s` cooldown, **pierces** destructible targets, **returns as a boomerang** (also ricochets back on indestructible cacti).

### Obstacles & Gamification
- **Destructible (`Progression.isObstacleDestructible`):**
  - `bird` (standard coral & Level 2+ swooping violet storm pterodactyls): `+35` pts
  - `tumbleweed` (rolling/bouncing): `+25` pts
  - `target` (wooden desert bullseye totem, spawns from score `30+`): `+25` pts
  - Rapid consecutive kills within `4.5s` trigger a **Combo Streak** (`x2`..`x5`, `+(streak-1)*15` bonus).
- **Indestructible:**
  - `cactus` (standard & Level 4+ golden-spined clusters): NEVER destroyed by weapons; triggers metallic ricochet FX + sound + `🛡️ Броня!`.

### Difficulty Progression (Every 1,000 Points)
- Driven by `DinoProgression.getDifficultyForScore(score)`:
  - `0–999` (Рів. 1 · Розминка), `1000–1999` (Рів. 2 · Прискорення), `2000–2999` (Рів. 3 · Піщана буря), `3000–3999` (Рів. 4 · Хижий каньйон), `4000–4999` (Рів. 5 · Вогняний міраж), `5000+` (Рів. 6+ · Легенда пустелі, endless scaling up to `1360 px/s`).
- Physics invariance: `gravity = 2750 * gravityScale` and `jumpVel = -930 * sqrt(gravityScale)` keeps max jump height constant (`~157.25px`) while shortening air time at extreme speeds so landings stay crisp and fair.

### Performance Guidelines
- Hard caps in `js/game.js`: `MAX_PARTICLES = 70`, `MAX_SPEED_LINES = 18`, `MAX_IMPACTS = 12`, `MAX_POPUPS = 10`.
- Canvas resolution capped at `Math.min(window.devicePixelRatio || 1, 2)`.
- `updateHUD()` caches previous values (`lastHud`) to prevent per-frame DOM thrashing at 60–144 FPS.
- Avoid heavy per-frame object allocations or shadowBlur filters in Canvas 2D draw calls.

---

## 4. Development, Testing & Deployment Commands

### Run Locally
```bash
python3 -m http.server 8080 --bind 127.0.0.1
# Open http://127.0.0.1:8080
```

### Run All Automated Tests & Syntax Checks
```bash
for f in js/*.js; do node --check "$f"; done
node --test tests/test_progression.mjs tests/test_integrity.mjs
python3 -m unittest discover -s tests -v
```

### Deploy Backend Changes (Modal)
Only needed when editing `backend/modal_leaderboard.py` (requires authenticated `modal` CLI):
```bash
modal deploy backend/modal_leaderboard.py
curl -sS https://ruslanlizogub0201--dino-runner-leaderboard-api.us-east.modal.run/health
```

### Deploy Frontend Changes (Auto via GitHub Pages)
```bash
git add -A
git commit -m "Describe change"
git push origin main
```
Wait ~30–45 seconds, then verify live HTML & cache-busted asset version:
```bash
curl -sS https://dino.logoshub.dev/ | grep -E "<title>|style\.css\?v="
```

### E2E Verification Checklist Before Closing Any Release
1. All JS & Python unit/integrity tests pass.
2. Open local server in a real browser (`1366×850`): verify zero console/page errors, HTTP 200 on all `?v=` assets, live Modal leaderboard loads, all 3 heroes render/attack/duck/jump cleanly, destructible targets shatter and cacti ricochet, Game Over & submit bar work without Spacebar triggering restart while typing in `#playerNameInput`.
3. Never submit dummy test scores to the live production Modal leaderboard.
