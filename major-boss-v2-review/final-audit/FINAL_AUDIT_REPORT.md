# Spell Foundry — Phase B11 Final Major Boss V2 Integration Audit

**Audit Date:** 2026-11-27  
**Mode:** Strictly Read-Only Verification (No source edits, no commits, no V2 activation)  
**Active Game Directory:** `spell-foundry-merged-floors-5-8/`  
**Overall Recommendation:** **NO-GO** (Do not activate Major Boss V2 by default until Blockers 1–5 are fixed)

---

## 1. Executive Summary & Category Status

| # | Audit Category | Status | Summary |
|---|---|---|---|
| 1 | Git & Working Tree Audit | **FAIL** | Nested divergent Git repos (`Spell V4/.git` @ `5292e6b` vs `spell-foundry-merged-floors-5-8/.git` @ `0e39c0c`), uncommitted mixed features, stale stage folders, and zip archives. |
| 2 | Complete Major Boss Registry Audit | **PASS** | All 10 Major Bosses (21 V2 registry entities) have valid grids, `bodyBox`, bounds, layers, offsets, reduced motion, and zero `320x180` clipping. |
| 3 | Production Browser Verification | **PASS** *(Desktop & Emulated Mobile)* / **NOT VERIFIED** *(Physical Mobile Hardware)* | All 14 Floor 10–100 boss states verified via live server + Chrome (`?bossArt=v2`) on `1280x800` desktop and `390x844` mobile emulation. V1 remains default on `/`. |
| 4 | Multi-Phase Encounter Verification | **FAIL** | Mechanics, transitions, VFX assets, hold timing, and cleanup verified, **but** live Floor 100 combat hits an uncaught `ReferenceError: fraction is not defined` at `src/render.js:2096`. |
| 5 | Summon V2 Compatibility | **PASS** | Verified with `behemoth` (widest `158x130`), `hydra` (tallest `148x133`), and `dog` (normal). Correct layering, zero blocking clipping, phase-transition behavior, and death cleanup. |
| 6 | Performance Stress Testing | **PASS** *(Desktop & Emulated Mobile Render Budget)* / **NOT VERIFIED** *(Physical Mobile Hardware)* | 8 Desktop + 5 Mobile-Emulated `15.5s` sustained runs hit `16.7ms` median, `16.8–17.0ms` P99, `0` long tasks, and `0%` drops on 6/6 heavy VFX scenarios (`active_council` hit `render.js:2096`). |
| 7 | Save Compatibility | **PASS** | 17/17 isolated Node save/restore/migration tests pass plus live browser `localStorage` save/resume check. Owner save untouched. |
| 8 | Encounter Exclusivity | **FAIL** | `zenith_templar` (18) and `chaos_weaver` (18) still have **36 intermediate-floor occurrences** in `src/endgame-tower.js`, and `src/ui/battle-render.js:410,633` puts V1-rendered Floor 91–99 enemies into `#major-boss-hud`. |
| 9 | Production Activation & Deploy Readiness | **FAIL** | `.github/workflows/deploy.yml:38` omits `battlefield-hud-v3.css` from GitHub Pages `dist/`, and `src/app.js:163-164` detaches `#enemy-list` before moving it to `.hud-right`. |
| 10 | Regression (`node --test test/*.test.js`) | **PASS** | **374/374 passing** across 12 suites (`0` fail, `0` skipped, `17249.87 ms`), matching the 374/374 baseline. |

---

## 2. Production Blockers & Accepted Non-Blocking Limitations

### Production Blockers (Must Fix Before V2 Default Activation)

1. **[P0 Runtime Crash] Uncaught `ReferenceError: fraction is not defined` in `src/render.js`**
   - **Location:** `src/render.js:2096, 2107, 2156, 2168` inside `orderedEnemies.forEach(...)`; `const fraction = this.settings.reducedMotion ? 1 : progress;` is not declared until `src/render.js:2310` inside `if (event)`.
   - **Observed Impact:** Triggered live in Chrome (`followup-audit-results.json`, `gameplay-audit-results.json`, `performance-stress-results.json`) with stack trace `ReferenceError: fraction is not defined at Battlefield.draw (src/render.js:2096:54)` whenever `councilHit` is `true` (attacking `eternity_overlord` while Council is alive) or `isRewindActive` is `true` (`drawChronoRewind`), aborting `Battlefield.draw()` / `Battlefield.frame()`.

2. **[P0 Deploy Failure] `.github/workflows/deploy.yml:38` omits `battlefield-hud-v3.css`**
   - **Location:** `.github/workflows/deploy.yml:38` runs `cp index.html styles.css battle-ui.css ../dist/`.
   - **Observed Impact:** `index.html:16` loads `./battlefield-hud-v3.css` and `src/app.js:147` sets `HUD_V3_ENABLED = true`, so production GitHub Pages builds deploy without the active battle HUD stylesheet.

3. **[P1 DOM Layout Bug] `#enemy-list` fails to move to `.hud-right` in HUD V3**
   - **Location:** `src/app.js:157-165`. Line 163 runs `stage.append($('battlefield-wrap'))`, detaching child `#enemy-list` from `document`, then line 164 evaluates `$('enemy-list')` (`document.getElementById('enemy-list')`), which returns `null`.
   - **Observed Impact:** Verified visually in `desktop-f50.png` and via DOM check (`enemyListParent: "battlefield-wrap"`): minion/normal enemy cards remain inside `#battlefield-wrap` below the canvas instead of moving into `.hud-right` alongside `#major-boss-hud`.

4. **[P1 HUD/Renderer Mismatch] Floor 91–99 enemies routed into `#major-boss-hud` despite V1 art**
   - **Location:** `src/ui/battle-render.js:410, 633` calls `resolveBossArt(...)` directly instead of `resolveContextBossArt(...)` (`src/render.js:38-44`).
   - **Observed Impact:** Verified on Room 240 (`["zenith_templar", "chronos_keeper", "zenith_templar"]`): canvas suppresses V2 Floor 100 art (per `FLOOR100_V2_KINDS` room guard), yet `#major-boss-hud` renders 3 boss cards and `#enemy-list` renders `0` cards.

5. **[P1 Open Requirement] Intermediate Floor 91–99 exclusivity violation**
   - **Location:** `src/endgame-tower.js:424-449`.
   - **Observed Impact:** Raw `buildEndgameTowerRooms` still contains **18** `chaos_weaver` (Floors 91–94) and **18** `zenith_templar` (Floors 96–99) intermediate occurrences (**36 total**), plus **19** `chronos_keeper` and **4** `eternity_overlord` occurrences prior to Floor 100.

### Accepted Non-Blocking Limitations

- **Optional Chrono Rewind echo fallback:** Visually accepted by owner per Phase B11 instructions; not treated as a blocker.
- **Animation-frame component `partOverflow`:** `detectBossComponentOverflow` across `[idle, attack, charge, hurt]` reports `5` entries on `mirror_regent`, `2` on `loom_sovereign`, `1` on `cthulhu_crush_tentacle`, and `1` on `abyssal_cthulhu` (`0` for all 21 on default idle frame 0). Full rendered `animScreenEnv` stays strictly inside `320x180` (`clips=false`).
- **Initial warmup frame spike:** First scenario (`idle_council`) recorded a single `383.3 ms` max frame delta (`0.45%` >20ms) on desktop and `66.8 ms` (`0.11%` >20ms) on emulated mobile during canvas warmup, stabilizing to `0.00%` dropped frames across all heavy VFX scenarios.
- **Physical mobile hardware measurements:** Only Chrome DevTools viewport emulation (`390x844`) was measured; physical iOS/Android hardware timing remains unmeasured (**NOT VERIFIED**).

---

## 3. Git & Working Tree Audit (Category 1)

### Nested Repository Divergence
- **Outer Repo (`Spell V4/.git`):** `HEAD` = `5292e6b` (`feat(boss-v2): upload latest V2 boss/summon art, combat updates, and root GitHub Pages deploy workflow`), remote `origin = https://github.com/tjiravallop/Spell.git`.
  - Tracked modified (9): `index.html`, `server.mjs`, `src/app.js`, `src/boss-art-v2.js`, `src/boss-sizes.js`, `src/render.js`, `src/run.js`, `src/ui/battle-render.js`, `test/summon-system.test.js`.
  - Untracked active-game modules/assets: `battlefield-hud-v3.css`, `src/player-art-v2.js`, `src/summon-reaction-v2.js`, `src/ui/arcane-card-renderer.mjs`, 12 Floor 100 `src/boss-art/*.js` modules (`chaos-weaver-v2.js`, `chronos-keeper-v2.js`, `eternity-chrono-prism-vfx.js`, `eternity-council-absorption.js`, `eternity-council-vfx.js`, `eternity-overlord-v2.js`, `eternity-prismatic-vfx.js`, `eternity-rebirth-vfx.js`, `eternity-reborn-v2.js`, `eternity-supernova-vfx.js`, `eternity-waves-vfx.js`, `zenith-templar-v2.js`), `test/eternity-floor100-v2.test.js`, `major-boss-v2-review/eternity/`, `major-boss-v2-review/final-audit/`, and `Spell_Foundry_Enemy_System_Files.zip`.
  - Tracked Floor 10–90 `src/boss-art/*` artwork files have **0 uncommitted changes** since `5292e6b`.
- **Inner Repo (`spell-foundry-merged-floors-5-8/.git`):** `HEAD` = `0e39c0c` (`feat(boss-v2): Floor 80 Abyssal Cthulhu identity migration and V2 boss/summon updates`), remote `origin = https://github.com/tjiravallop/Spell-Project.git` (25 modified tracked files + 38 untracked source/test files). Avoid mixing commits across both repos without reconciling remotes.
- **Root Clutter / Temporary Artifacts (Do Not Commit):**
  - 0-byte accidental shell file: `console.log(m.classifyCouncilEvent.toString()))`
  - Unpacked stale staging dirs: `_latest_aura_r6_stage/`, `_latest_ui_bundle_stage/`, `_selected_zip_stage_20261126/`, `Spell_Foundry_Original_References_07-27/`, `creature-v2-audit/`
  - Zip bundles: `boss-art-vfx-modules.zip`, `floor100-complete.zip`, `spell-foundry-v4-art-and-render.zip`, `spell-v4-latest-aura-r6-3-files.zip`, `spell-v4-latest-ui-bundle.zip`, `spell-v4-selected-combat-files.zip`, `Spell_Foundry_Original_References_07-27.zip`, `spell-foundry-merged-floors-5-8/Spell_Foundry_Enemy_System_Files.zip`

### Recommended Explicit Git Commit Boundaries (Outer Repo)
Never use blanket staging (`git add -A` or `git add .`). Stage explicitly after blockers are resolved:

1. **Commit 1 — Major Boss V2 Floor 100 Registry, Art, VFX & Tests**
   - Files: `spell-foundry-merged-floors-5-8/src/boss-art/{chaos-weaver-v2,chronos-keeper-v2,eternity-chrono-prism-vfx,eternity-council-absorption,eternity-council-vfx,eternity-overlord-v2,eternity-prismatic-vfx,eternity-rebirth-vfx,eternity-reborn-v2,eternity-supernova-vfx,eternity-waves-vfx,zenith-templar-v2}.js`, `src/boss-art-v2.js`, `src/boss-sizes.js`, `test/eternity-floor100-v2.test.js`
   - Message: `feat(boss-v2): integrate Floor 100 Eternity Overlord, Council, and Eternity Reborn V2 art and VFX`

2. **Commit 2 — Shared Combat, Renderer & Phase Logic** *(after fixing `src/render.js:2096` `fraction` crash and `battle-render.js` HUD routing)*
   - Files: `spell-foundry-merged-floors-5-8/src/run.js`, `src/render.js`, `server.mjs`
   - Message: `feat(combat): wire Floor 100 multi-phase combat hooks and Boss V2 shared renderer`

3. **Commit 3 — Concurrent Summon/Player V2 & HUD V3 Integration** *(after fixing `src/app.js:163-164` DOM detach and `.github/workflows/deploy.yml:38` CSS copy)*
   - Files: `spell-foundry-merged-floors-5-8/index.html`, `battlefield-hud-v3.css`, `src/app.js`, `src/player-art-v2.js`, `src/summon-reaction-v2.js`, `src/ui/battle-render.js`, `src/ui/arcane-card-renderer.mjs`, `test/summon-system.test.js`, `.github/workflows/deploy.yml`
   - Message: `feat(ui,summon-v2): integrate Battle HUD V3, player/summon V2 updates, and deploy assets`

4. **Commit 4 — Phase B10/B11 Review Evidence** *(optional documentation commit)*
   - Files: `spell-foundry-merged-floors-5-8/major-boss-v2-review/eternity/`, `spell-foundry-merged-floors-5-8/major-boss-v2-review/final-audit/`
   - Message: `docs(review): add Floor 100 and Phase B11 final audit evidence`

---

## 4. Complete Ten-Boss Verification Matrix (Categories 2 & 3)

All 21 V2 registry entities (10 Major Bosses + sub-actors/phases) were verified in `BOSS_ART_V2`, `BOSS_SIZE_V2`, `ENEMIES`, animated envelope bounds (`clips=false`), reduced motion, desktop `1280x800` gameplay, mobile `390x844` viewport emulation (`overflow=false`, canvas `388x218`), and canvas target `hitTest`.

| Floor | Boss / Entity (`kind`) | Grid | Colors | Parts | Height (Scale) | Layer / Offset | Screen Box (at Ref `224,146`) | Ward Box Width | BodyBox Valid | Clips `320x180` | HitTest Target OK |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 10 | `ember_overlord` | `92x80` | 24 | 8 | `88` (`1.1x`) | `foreground` / `0,0` | `173,58..274,146` | `45` | Yes | No | Yes (`enemy-0`) |
| 20 | `tempest_archon` | `119x92` | 24 | 7 | `96` (`1.1163x`) | `foreground` / `0,-8` | `158,42..291,138` | `43` | Yes | No | Yes (`enemy-0`) |
| 30 | `crown_archivist` | `98x104` | 32 | 2 | `104` (`1.0x`) | `rear` / `0,0` | `175,42..273,146` | `49` | Yes | No | Yes (`enemy-0`) |
| 40 | `mirror_regent` | `120x108` | 32 | 5 | `112` (`1.037x`) | `rear` / `0,-6` | `162,28..286,140` | `58` | Yes | No | Yes (`enemy-0`) |
| 50 | `loom_sovereign` | `154x116` | 32 | 10 | `120` (`1.0345x`) | `rear` / `0,-6` | `144,20..303,140` | `69` | Yes | No | Yes (`enemy-0` upper body) |
| 60 | `volcano_colossus` | `163x104` | 32 | 9 | `104` (`1.0x`) | `rear` / `0,0` | `143,42..306,146` | `111` | Yes | No | Yes (`enemy-0` upper body) |
| 70 | `thunder_drake_emperor` | `158x124` | 32 | 3 | `120` (`0.9677x`) | `rear` / `0,-8` | `149,18..296,138` | `114` | Yes | No | Yes (`enemy-0` upper body) |
| 80 P1 | `cthulhu_ward_tentacle` | `63x62` | 32 | 1 | `48` (`0.7742x`) | `foreground` / `0,0` | `201,98..247,146` | `39` | Yes | No | Yes (`enemy-0`) |
| 80 P1 | `cthulhu_heal_tentacle` | `62x62` | 32 | 1 | `48` (`0.7742x`) | `foreground` / `0,0` | `201,98..247,146` | `38` | Yes | No | Yes |
| 80 P1 | `cthulhu_ink_tentacle` | `53x66` | 32 | 1 | `52` (`0.7879x`) | `foreground` / `0,0` | `205,94..244,146` | `32` | Yes | No | Yes |
| 80 P1 | `cthulhu_crush_tentacle` | `70x66` | 32 | 1 | `52` (`0.7879x`) | `foreground` / `0,0` | `198,94..251,146` | `45` | Yes | No | Yes |
| 80 P2 | `abyssal_cthulhu` | `205x134` | 32 | 1 | `120` (`0.9023x`) | `foreground` / `0,0` | `132,26..315,146` | `79` | Yes | No | Yes (`enemy-0`) |
| 90 P1 | `nether_leech_pillar` | `48x72` | 25 | 1 | `52` (`0.7536x`) | `foreground` / `0,0` | `206,92..235,144` | `29` | Yes | No | Yes |
| 90 P1 | `nether_curse_pillar` | `48x72` | 25 | 1 | `52` (`0.7429x`) | `foreground` / `0,0` | `206,93..237,145` | `25` | Yes | No | Yes |
| 90 P1 | `nether_doom_pillar` | `48x72` | 25 | 1 | `52` (`0.7429x`) | `foreground` / `0,0` | `206,93..239,145` | `28` | Yes | No | Yes |
| 90 P1/P2 | `nether_dread_lord` | `200x168` | 44 | 11 | `120` (`0.7362x`) | `rear` / `0,-6` | `152,20..296,140` | `52` | Yes | No | Yes (`enemy-0`) |
| 100 P1 | `zenith_templar` | `204x180` | 48 | 12 | `64` (`0.5378x`) | `foreground` / `0,0` | `162,62..236,126` | `24` | Yes | No | Yes |
| 100 P1 | `chronos_keeper` | `100x108` | 35 | 7 | `52` (`0.5361x`) | `foreground` / `0,-3` | `197,88..242,140` | `24` | Yes | No | Yes |
| 100 P1 | `chaos_weaver` | `170x155` | 48 | 26 | `60` (`0.4651x`) | `foreground` / `0,-5` | `184,77..241,137` | `24` | Yes | No | Yes |
| 100 P1/P2 | `eternity_overlord` | `184x170` | 45 | 12 | `128` (`0.7853x`) | `rear` / `0,-6` | `154,12..295,140` | `44` | Yes | No | Yes (`enemy-0`) |
| 100 P3 | `eternity_reborn` | `216x190` | 52 | 21 | `128` (`0.7191x`) | `rear` / `0,-6` | `152,12..296,140` | `38` | Yes | No | Yes (`enemy-0`) |

- **Progression sheet:** `boss-progression-floor-10-100.png` captures all 14 assembled animated states side-by-side.
- **V1 Default Confirmation:** Loading `/` without `?bossArt=v2` yields `majorBossHudCardsWhenV1Default: 0`.
- **Mobile Inspection:** `#mobile-inspect-open` is visible (`388x218` canvas, `overflow: false`) and opens modal (`{ open: true, items: 2 }`).

---

## 5. Multi-Phase Encounter Verification (Category 4)

- **Floor 80 (PASS in simulation & isolated browser animations; verified with `?bossArt=v2`):**
  - 4 independent tentacles (`cthulhu_ward_tentacle`, `cthulhu_heal_tentacle`, `cthulhu_ink_tentacle`, `cthulhu_crush_tentacle`), dimensional rifts, tentacle wipe transition to `cthulhuPhase = 2` (`abyssal_cthulhu`), layered Tsunami (`f80-tsunami-v3.png`), Lightning Conductivity (`shockUntil: 6`, `armor: 4`, `f80-conductivity.png`), and death cleanup verified.
- **Floor 90 (PASS in simulation & isolated browser animations):**
  - 3 independent sealing pillars (`nether_leech_pillar`, `nether_curse_pillar`, `nether_doom_pillar`), dynamic chains, individual pillar collapse (`f90-pillar-break.png`), Broken Seal (`netherPhase = 2`, `hp: 7000`, `f90-broken-seal.png`), Sacrificial Awakening (`netherPhase = 2`, 3 dead pillars, `f90-sacrificial-awakening.png`), Phase 2 rear soul aura, Soul Drain, Elemental Purge (`purgeUntil: 5`), and Nether Climax (`f90-purge-and-climax.png`) verified.
- **Floor 100 (FAIL due to P0 runtime crash at `src/render.js:2096`):**
  - **Verified PASS:** Complete Council formation, Council Protection, Chronos Ward Transfer, Chaos Spatial Swap, absorption of `0`, `1`, `2`, and `3` surviving Council members (`gameplay-audit-results.json`), Phase 2 black cloak & triple golden rings (`canvas-f100_p2.png`), Elemental Shift, Prismatic Reflection, Chrono Rewind (no HP/turn duplication: `hpBefore: 4500`, `hpAfter: 4500`, `newTurn: 7`), Prism Shatter, Eternal Space-Time Wave, Infinite Void Wave, Phase 2 vortex deformation, complete `2,500 ms` empty hold (`f100-rebirth-empty-hold.png`, 7/7 unique background-only animation frames), `eternity_reborn` reveal (`f100-rebirth-reveal.png`), Supernova V4 (`f100-supernova-v4.png`), reduced motion (`f100-reduced-motion.png`), and victory cleanup (`f100-victory-cleanup.png`).
  - **Observed FAIL:** Attacking `eternity_overlord` in Phase 1 while Council is alive triggers `councilHit` -> `ReferenceError: fraction is not defined` at `src/render.js:2096` (same unguarded `fraction` variable used for `drawChronoRewind` at lines `2107` and `2156`).

---

## 6. Summon V2 Compatibility (Category 5 — **PASS**)

- Inspected all 27 summon species in `SUMMON_ART`:
  - **Widest Grand Summon:** `behemoth` (`40x33` @ `3.95x` -> **`158x130 px`**, offset `x: 1, baseline: 2`).
  - **Tallest Grand Summon:** `hydra` (`38x34` @ `3.9x` -> **`148x133 px`**, offset `x: -2, baseline: 2`).
- Verified visually and functionally against Major Bosses (`summon-behemoth-f10.png`, `summon-behemoth-f100-p1.png`, `summon-behemoth-f100-p3.png`, `summon-hydra-f80-p2.png`, `summon-hydra-f90-p1.png`, `summon-dog-f100-p1.png`):
  - Player sprite stays legible in front-left; Grand Summon sits behind/right of player without overlapping Boss Ward ovals or rear-boss bodies.
  - Boss attacks correctly hit active taunt summons (`summonHp: 0` when defeated by boss strike), summons persist across Floor 100 Phase 2 transition when surviving damage, and summon death cleanup clears `player.summon` (`null`) and removes the animated summon card after `finishTurn()` (`cardVisibleAfterFinish: false`).

---

## 7. Performance Stress Testing (Category 6)

> **Environment Note:** All measurements were collected in **Headless Chrome 158 on desktop Windows (`1280x800`)** and **Chrome DevTools Mobile Viewport Emulation (`390x844`)**. Physical mobile hardware was **NOT TESTED** (`NOT VERIFIED` for real mobile CPU/GPU). Each run sampled **15.5 seconds** (~898–930 frames).

### Desktop (`1280x800`)

| Scenario | Frames | Avg (ms) | Median (ms) | P95 (ms) | P99 (ms) | Max (ms) | Dropped >20ms | Dropped >33ms | Long Tasks | Heap Start / End / Peak (MB) |
|---|---|---|---|---|---|---|---|---|---|---|
| `idle_council` | 898 | 17.26 | 16.7 | 16.8 | 16.9 | 383.3 | 0.45% | 0.33% | 0 | 159.93 / 179.54 / 206.18 |
| `active_council`* | 929 | 16.68 | 16.7 | 16.8 | 16.9 | 33.3 | 0.11% | 0% | 0 | 179.82 / 154.11 / 187.98 |
| `grand_summon_aura` | 930 | 16.67 | 16.7 | 16.8 | 16.9 | 17.2 | 0% | 0% | 0 | 154.76 / 154.30 / 154.78 |
| `f80_tsunami` | 930 | 16.67 | 16.7 | 16.9 | 16.9 | 17.1 | 0% | 0% | 0 | 154.51 / 154.41 / 154.92 |
| `f90_nether_climax` | 930 | 16.67 | 16.7 | 16.8 | 16.9 | 17.5 | 0% | 0% | 0 | 154.63 / 154.45 / 155.02 |
| `f100_black_supernova` | 930 | 16.67 | 16.7 | 16.8 | 16.9 | 17.0 | 0% | 0% | 0 | 154.65 / 154.41 / 155.04 |
| `f100_rebirth_cinematic` | 930 | 16.67 | 16.7 | 16.8 | 16.9 | 18.2 | 0% | 0% | 0 | 154.60 / 155.07 / 155.07 |
| `f100_supernova_v4` | 930 | 16.67 | 16.7 | 16.9 | 16.9 | 18.3 | 0% | 0% | 0 | 154.46 / 154.61 / 154.61 |

*\*`active_council` triggered the 1 `"Uncaught"` browser error recorded in `performance-stress-results.json` because `{ type: 'damage', target: 'enemy-0' }` with live Council hit `render.js:2096` (`ReferenceError: fraction is not defined`), aborting `Battlefield.draw()`.*

### Mobile Viewport Emulation (`390x844` — Not Physical Hardware)

| Scenario | Frames | Avg (ms) | Median (ms) | P95 (ms) | P99 (ms) | Max (ms) | Dropped >20ms | Dropped >33ms | Long Tasks | Heap Start / End / Peak (MB) |
|---|---|---|---|---|---|---|---|---|---|---|
| `idle_council` | 928 | 16.72 | 16.7 | 16.9 | 16.9 | 66.8 | 0.11% | 0.11% | 0 | 154.86 / 154.78 / 154.97 |
| `grand_summon_aura` | 930 | 16.67 | 16.7 | 16.8 | 16.8 | 17.0 | 0% | 0% | 0 | 154.98 / 154.90 / 154.98 |
| `f80_tsunami` | 930 | 16.67 | 16.7 | 16.8 | 16.9 | 17.0 | 0% | 0% | 0 | 155.09 / 154.82 / 155.09 |
| `f100_rebirth_cinematic` | 930 | 16.67 | 16.7 | 16.8 | 16.9 | 17.0 | 0% | 0% | 0 | 155.02 / 154.76 / 155.09 |
| `f100_supernova_v4` | 930 | 16.67 | 16.7 | 16.9 | 17.0 | 17.1 | 0% | 0% | 0 | 154.96 / 154.20 / 155.11 |

---

## 8. Save Compatibility & Regression (Categories 7 & 10 — **PASS**)

- **Node Save Matrix (`17/17 PASS`):**
  - Save/Load for all 10 Major Boss rooms (`24, 49, 74, 99, 124, 149, 174, 199, 224, 249`): **10/10 PASS**.
  - Multi-phase & Summon state restoration (Floor 80 Phase 2 + Grand `dragon` summon, Floor 90 Phase 2 broken seal, Floor 100 Phase 2 `eternityAbsorbed=2`, Floor 100 Phase 3 `eternity_reborn`): **4/4 PASS**.
  - Legacy V1 detection (`spell-foundry.run.v1`), `rulesVersion=2` / old HP migration (`-> rulesVersion=3, hpCurveVersion=1`), and corrupted primary save backup recovery: **3/3 PASS**.
- **Live Browser `localStorage` Save/Resume:** Verified via `gameplay-audit-results.json` (`beforeTurn: 3`, `afterTurn: 3`, `hudCards: 4`, `battleOpen: true`).
- **Full Test Suite:** `node --test test/*.test.js` -> **`374/374` passing** (`12` suites, `0` fail, `0` skipped, `17249.87 ms`).

---

## 9. Encounter Exclusivity & Production Activation Changes (Categories 8 & 9)

### Encounter Exclusivity (`FAIL`)
- `buildEndgameTowerRooms` (`src/endgame-tower.js:424-449`) still places **`chaos_weaver` (18 times on Floors 91–94)** and **`zenith_templar` (18 times on Floors 96–99)** (**36 intermediate occurrences total**), plus **`chronos_keeper` (19 times)** and **`eternity_overlord` (4 times)** before Floor 100.
- While `src/render.js:32-44` (`resolveContextBossArt`) keeps V2 Floor 100 art restricted to room 249 non-rift, `src/ui/battle-render.js:410, 633` calls `resolveBossArt` instead of `resolveContextBossArt`, causing HUD cards on intermediate Floors 91–99 to mismatch V1 sprites.

### Exact Production Activation Changes (Do Not Apply Yet)

Once Blockers 1–5 are fixed and approved by the owner, the exact changes to activate Major Boss V2 in production while keeping a `?bossArt=v1` rollback override are:

1. **`spell-foundry-merged-floors-5-8/src/app.js:143`**
   - Current:
     ```js
     v2: localDev && devOptions.get('bossArt') === 'v2',
     ```
   - Activation + rollback:
     ```js
     v2: devOptions.get('bossArt') !== 'v1',
     ```
     *(Or restrict override with `localDev && devOptions.get('bossArt') === 'v1' ? false : true` if rollback should remain URL-accessible everywhere).*

2. **`spell-foundry-merged-floors-5-8/test/abyssal-cthulhu-v2.test.js`, `boss-framework-v2` / `floor10` / `tempest-archon` V2-default tests**
   - Update tests asserting `resolveBossArt(..., undefined)` falls back to `null` (V1 default) once `BOSS_VISUALS` / `resolveBossArt` default switches to V2, or keep default `v2: true` scoped strictly to `app.js` `bossVisuals`.

3. **Required Pre-Activation Fixes:**
   - Declare/pass `fraction` before lines `2096/2107/2156/2168` in `src/render.js`.
   - Copy `battlefield-hud-v3.css` in `.github/workflows/deploy.yml:38`.
   - Cache `$('enemy-list')` before moving `$('battlefield-wrap')` in `src/app.js:157-165`.
   - Use context-aware `resolveContextBossArt` (or Floor 100 guard) in `src/ui/battle-render.js:410,633`.
   - Resolve the 36 pre-Floor 100 occurrences of `zenith_templar` / `chaos_weaver` in `src/endgame-tower.js`.

---

## 10. Saved Review Evidence (`major-boss-v2-review/final-audit/`)

- Data & Logs: `gameplay-audit-results.json`, `followup-audit-results.json`, `final-post-animation-checks.json`, `performance-stress-results.json`
- Progression Comparison: `boss-progression-floor-10-100.png`
- Desktop / Mobile Captures: `desktop-f10.png`, `desktop-f50.png`, `desktop-f70.png`, `desktop-f80_p1.png`, `desktop-f80_p2.png`, `desktop-f90_p1.png`, `desktop-f90_p2.png`, `desktop-f100_p1.png`, `desktop-f100_p2.png`, `desktop-f100_p3.png`, `mobile-f10.png`, `mobile-f80_p1.png`, `mobile-f80_p2.png`, `mobile-f90_p1.png`, `mobile-f100_p1.png`, `mobile-f100_p3.png`, plus `canvas-f10.png`..`canvas-f100_p3.png`
- Multi-Phase & VFX Captures: `f80-awakening-p2.png`, `f80-tsunami-v3.png`, `f80-conductivity.png`, `f90-pillar-break.png`, `f90-broken-seal.png`, `f90-sacrificial-awakening.png`, `f90-purge-and-climax.png`, `f100-black-supernova.png`, `f100-rebirth-empty-hold.png`, `f100-rebirth-reveal.png`, `f100-supernova-v4.png`, `f100-victory-cleanup.png`, `f100-reduced-motion.png`
- Summon V2 Captures: `summon-behemoth-f10.png`, `summon-behemoth-f100-p1.png`, `summon-behemoth-f100-p3.png`, `summon-hydra-f80-p2.png`, `summon-hydra-f90-p1.png`, `summon-dog-f100-p1.png`
