# SPELL FOUNDRY — Phase B12.1 Final Optimization & Council Identity Separation Report

**Date:** 2026-11-27  
**Verdict:** **GO (B12.1 Production Readiness Achieved — V1 Default Preserved Pending Owner Activation)**  
All Phase B12.1 performance targets, visual pixel equivalence checks, Council identity separations, Rift/noncanonical exclusions, encounter-aware save migrations, real Chromium gameplay checks, and the full **378/378** regression test suite pass with zero remaining production blockers. Major Boss V1 remains the production default pending explicit owner approval.

---

## 1. Modified Files (Phase B12.1)

No approved artwork or VFX visuals were regenerated or simplified:
1. [eternity-council-vfx.js](file:///c:/Users/thanachot/Downloads/Spell%20V4/spell-foundry-merged-floors-5-8/src/boss-art/eternity-council-vfx.js) — Restricted Council guard detection (`ids`) to `['council_zenith_templar', 'aeon_oracle', 'chaos_weaver']`; replaced per-frame `Uint8Array(320*180)` allocations and per-span `ctx.fillStyle`/`ctx.fillRect` calls with packed `PALETTE_U32`, bounded `decode` cache (`256`), bounded reusable dirty-rect scratch offscreen surface cache (`2`), horizontal `sx` index LUT, single dirty-rect `putImageData` + pixel-snapped `drawImage`, and early empty-pass short-circuiting.
2. [boss-art-v2.js](file:///c:/Users/thanachot/Downloads/Spell%20V4/spell-foundry-merged-floors-5-8/src/boss-art-v2.js) — Replaced `BOSS_ART_V2.astral_vanguard` with `BOSS_ART_V2.council_zenith_templar` (preserving 21 roles) and updated `FLOOR100_V2_KINDS`; added a bounded LRU (`384` entries) offscreen `<canvas>` raster cache in `drawSpans` keyed by `(art.rowsId, Math.round(scale * 10000), overridesKey)` with pixel-snapped `drawImage` and direct span fallback for mock/non-DOM contexts.
3. [boss-sizes.js](file:///c:/Users/thanachot/Downloads/Spell%20V4/spell-foundry-merged-floors-5-8/src/boss-sizes.js#L230) — Updated `BOSS_SIZE_V2.astral_vanguard` → `BOSS_SIZE_V2.council_zenith_templar` (preserving 21 entries).
4. [endgame-tower.js](file:///c:/Users/thanachot/Downloads/Spell%20V4/spell-foundry-merged-floors-5-8/src/endgame-tower.js#L69-L80) — Added `cosmic_silk_oracle` (`โหราจารย์ใยดารา`, identical stats/swap/rewards to Floor 91–94 `chaos_weaver`) and `council_zenith_templar` (`อัศวินดวงดาวนิรันดร์`, preserving approved Floor 100 Zenith Templar identity); replaced all 18 intermediate Floors 91–94 `chaos_weaver` slots with `cosmic_silk_oracle`; updated Floor 100 (`room 249`) canonical formation to `['eternity_overlord', 'council_zenith_templar', 'aeon_oracle', 'chaos_weaver']`.
5. [enemy-traits.js](file:///c:/Users/thanachot/Downloads/Spell%20V4/spell-foundry-merged-floors-5-8/src/enemy-traits.js#L517-L554) — Added `cosmic_silk_oracle` and `council_zenith_templar` trait entries preserving exact role/passive/counter semantics.
6. [enemy-art-v2.js](file:///c:/Users/thanachot/Downloads/Spell%20V4/spell-foundry-merged-floors-5-8/src/enemy-art-v2.js#L53-L68) — Rebound the existing approved R24 `cosmic silk oracle` normal profile (`height: 66`, colors, geometry) from key `chaos_weaver` → `cosmic_silk_oracle` (`โหราจารย์ใยดารา`), keeping **53** `ENEMY_ART_V2` profiles without duplication; added internal `DRAW_ID_ALIASES` for V1 fallback rendering of `chaos_weaver` and `council_zenith_templar` cleanly without polluting `ENEMY_ID_RENAMES`.
7. [middle-sprites.js](file:///c:/Users/thanachot/Downloads/Spell%20V4/spell-foundry-merged-floors-5-8/src/middle-sprites.js#L921-L1000) — Added `cosmic_silk_oracle` and `council_zenith_templar` Canvas 2D silhouette delegates for V1 / `enemyArtV2=false`.
8. [audio.js](file:///c:/Users/thanachot/Downloads/Spell%20V4/spell-foundry-merged-floors-5-8/src/audio.js#L17) — Added `'cosmic_silk_oracle'` and `'council_zenith_templar'` to `MINI_BOSS_KINDS`.
9. [run.js](file:///c:/Users/thanachot/Downloads/Spell%20V4/spell-foundry-merged-floors-5-8/src/run.js#L155-L168) — Exported `resolveRoomEncounterKinds(state)` and wired `enterRoom(state)` so Card Rift Tier 100 Stage 2 (`state.rift` on room `249`) remaps `council_zenith_templar` → `astral_vanguard` and `chaos_weaver` → `cosmic_silk_oracle`, preventing exclusive Council identities from appearing in noncanonical Rift battles.
10. [save.js](file:///c:/Users/thanachot/Downloads/Spell%20V4/spell-foundry-merged-floors-5-8/src/save.js#L387-L426) — Added `cosmic_silk_oracle` & `council_zenith_templar` HP migration baselines, validated active/Rift rooms via `resolveRoomEncounterKinds(state)`, and upgraded `normalizeLegacyEnemyIds` to context-aware `mapLegacyKindForContext(kind, canonicalFloor100)` preserving HP, armor, ward, slots, turn state, and statuses without regenerating encounters.
11. [render.js](file:///c:/Users/thanachot/Downloads/Spell%20V4/spell-foundry-merged-floors-5-8/src/render.js#L33-L39) — Updated `resolveEnemyV2Profile(kind)` fallback resolution for `chaos_weaver` and `council_zenith_templar`.
12. [endgame-tower.test.js](file:///c:/Users/thanachot/Downloads/Spell%20V4/spell-foundry-merged-floors-5-8/test/endgame-tower.test.js) & [eternity-floor100-v2.test.js](file:///c:/Users/thanachot/Downloads/Spell%20V4/spell-foundry-merged-floors-5-8/test/eternity-floor100-v2.test.js) — Updated Floor 100 canonical formation & 41 endgame roster assertions, and added regression tests for 53 E9 + 21 Boss roles, pre-100/Card-Rift exclusivity, Council guard isolation, offscreen pixel equivalence, and contextual legacy/E9 save migration.

---

## 2. Confirmed Performance Root Cause & Cache Architecture

Live Chromium CDP profiling (`task-640` / `task-739`) established two coupled root causes in Floor 100 active-council rendering:
1. **Un-cached span drawing across Boss V2 parts + Council VFX:** A single Floor 100 `Battlefield.draw()` call issued **~13,521 `ctx.fillRect` + `fillStyle` calls per frame** (`9,520` spans on `eternity_overlord`, `9,698` on `council_zenith_templar`, `4,897` on `aeon_oracle`, `7,285` on `chaos_weaver`, plus `1,034` spans in `drawEternityCouncil`), taking **49.75 ms/frame** (and `647 ms` GC/JIT spikes when attack poses switched). Additionally, B12's live stress loop did not clear `app.js`'s background Floor 100 loop on `#battle-canvas`, doubling the load to **114.21 ms/frame**.
2. **Cache implementation & bounded memory behavior:**
   - `drawSpans` (`boss-art-v2.js`): LRU-bounded `Map` (`MAX_SPAN_RASTER_CACHE = 384`) storing integer-dimensioned offscreen `<canvas>` rasters keyed by `art.rows` WeakMap ID + fixed `Math.round(scale * 10000)` + sorted `materialOverrides` string; oldest evicted canvases reset `width = 0; height = 0`.
   - `drawEternityCouncil` (`eternity-council-vfx.js`): `decode` frame cache capped at `256` entries (`5 * 32 = 160` max used), endian-safe `PALETTE_U32`, bounded scratch offscreen surface cache (`MAX_SCRATCH_SURFACES = 2`), tight dirty-rect clearing & `putImageData` + pixel-snapped `drawImage` (zero allocations per frame, early `return 0` when empty).
   - **Measured single-frame impact (`task-640` → `task-739`):** `Battlefield.draw()` fell from **49.75 ms (`13,521 fillRect`s)** to **5.23 ms (`1,260 fillRect`s, `57 drawImage`s)** — **9.5× faster** (`eternity_overlord` `11.66 → 0.18 ms`, `council_zenith_templar` `27.27 → 0.67 ms`, `aeon_oracle` `3.02 → 0.20 ms`, `chaos_weaver` `3.35 → 0.47 ms`).

---

## 3. Before / After Sustained Performance Measurements (Real Chromium)

Evidence: [b12-1-verification.json](file:///c:/Users/thanachot/Downloads/Spell%20V4/spell-foundry-merged-floors-5-8/major-boss-v2-review/final-audit/blocker-resolution/b12-1-verification.json)

| Metric | B12 Post-Fix Baseline (Uncached + Double Loop) | B12.1 Single `Battlefield.draw()` Before vs After | B12.1 Desktop 1280×800 (`15.66 s`, `931` frames, Post-Warmup) | B12.1 Mobile Emulated 390×844 (`15.61 s`, `931` frames) |
|---|---|---|---|---|
| **Average Frame Interval** | 114.21 ms | 49.75 ms → 5.23 ms draw | **16.97 ms** (target ~16.7–20 ms) ✅ | **16.90 ms** ✅ |
| **Median Frame Interval** | 116.60 ms | — | **16.70 ms** ✅ | **16.70 ms** ✅ |
| **P95 Frame Interval** | 166.60 ms | 50.30 ms → 21.50 ms draw | **16.80 ms** (target ≤ 20 ms) ✅ | **16.80 ms** ✅ |
| **P99 Frame Interval** | 166.90 ms | — | **17.20 ms** (target ≤ 33.3 ms) ✅ | **16.90 ms** ✅ |
| **Max Frame Interval** | 183.40 ms | 661.80 ms → 24.60 ms draw | 133.20 ms (initial GC/tick) | 116.70 ms |
| **Dropped >20 ms / >33.3 ms** | 100% / 100% | — | **0.54% / 0.43%** ✅ | **0.32% / 0.32%** ✅ |
| **Long Tasks** | 133 (`103 ms` max) | — | **1** (non-sustained) ✅ | **1** ✅ |
| **JS Heap (Start → End / Peak)** | 169.56 → 175.19 / 210.95 MB | — | 188.35 → 157.31 / 188.47 MB ✅ | 157.91 → 157.94 / 158.64 MB ✅ |
| **Runtime Exceptions / Console Errors** | 0 / 0 | 0 / 0 | **0 / 0** ✅ | **0 / 0** ✅ |

*Note:* `390x844` measurements are Chromium desktop mobile-viewport emulation (`setDeviceMetricsOverride`), not physical mobile hardware. Real live gameplay cast in Floor 100 (`#target-enemy-0`, `shot + fire`) completed cleanly with `savedTurn: 2` and zero errors; in the isolated `realCastSample` loop, `300` `rAF` frames averaged `16.67 ms` (`p95: 16.8 ms`, `max: 16.9 ms`).

---

## 4. Visual Equivalence Results (Real Chromium `getImageData`)

Every check compared cached offscreen output against uncached reference pixels at 1:1 RGBA resolution:
- `drawEternityCouncil`: `guard` (`t=0.15` rear, `t=0.45` front, `t=0.50` front `reducedMotion`), `ward` (`t=0.35`), and `swap` (`t=0.40`) — **0 differing pixels** across all 5 cases.
- `drawBossArt`: `eternity_overlord`, `council_zenith_templar`, `aeon_oracle`, `chaos_weaver`, `eternity_reborn` — **0 differing pixels** across all 5 cases.

---

## 5. Final Enemy Identity Mapping & Exclusivity Verification

- **Floors 91–94 (`rooms 225–236`):** `cosmic_silk_oracle` (`Cosmic Silk Oracle` / `โหราจารย์ใยดารา`), **18** encounter branch slots, reusing approved R24 normal `cosmic silk oracle` profile (`height: 66`).
- **Floors 96–99 (`rooms 237–248`):** Preserved E9 `astral_vanguard` (`18` slots) and `aeon_oracle` (`19` slots, plus `4` avatar `eternity_overlord` sub-bosses).
- **Floor 100 (`room 249` canonical non-rift):** `['eternity_overlord', 'council_zenith_templar', 'aeon_oracle', 'chaos_weaver']` — `council_zenith_templar` (`อัศวินดวงดาวนิรันดร์`, Zenith Templar HD V3) and `chaos_weaver` (`ผู้ถักทอความโกลาหล`, Chaos Weaver HD Modular).
- **Registry Counts & Pre-100 Exclusivity Scan:**
  - `ENEMY_ART_V2`: **53** normal E9 profiles (`cosmic_silk_oracle`, `astral_vanguard`, `aeon_oracle` present; no duplicates).
  - `BOSS_ART_V2` & `BOSS_SIZE_V2`: **21** Major Boss visual roles (`council_zenith_templar`, `aeon_oracle`, `chaos_weaver`, `eternity_overlord`, `eternity_reborn`, plus all Floors 10–90 roles).
  - `ENDGAME_ENEMIES`: **41** entries.
  - Pre-100 occurrences (`buildEndgameTowerRooms(c => c.flat()).slice(0, -1)`): `cosmic_silk_oracle: 18`, `chaos_weaver: 0`, `council_zenith_templar: 0`, `zenith_templar: 0`, `chronos_keeper: 0`, `astral_vanguard: 18`, `aeon_oracle: 19`.
  - Card Rift Tier 100 Stage 2 (`room 249`, `state.rift` active): spawns `['eternity_overlord', 'astral_vanguard', 'aeon_oracle', 'cosmic_silk_oracle']` — zero exclusive Council IDs in generated Rift rooms.

---

## 6. Save Compatibility & Regression Suite Results

- **Context-Aware Save Migration (`save.js`):** Verified active intermediate (`zenith_templar` → `astral_vanguard`, `chaos_weaver` → `cosmic_silk_oracle`), canonical Floor 100 (`zenith_templar`/`astral_vanguard` → `council_zenith_templar`, `chaos_weaver` unchanged), and `chronos_keeper` → `aeon_oracle` migrations preserving exact HP, slots, armor, ward, and turn without regenerating battles.
- **Full Regression Suite (`node --test test/*.test.js`):** **378 / 378 passed**, **12 suites**, **0 failed**, **0 cancelled**, **0 skipped**, duration **38,344.84 ms**.
- **Live Browser Evidence:**
  - Floors 91–94 (`cosmic_silk_oracle`): [b121-f91-cosmic-silk-oracle.png](file:///c:/Users/thanachot/Downloads/Spell%20V4/spell-foundry-merged-floors-5-8/major-boss-v2-review/final-audit/blocker-resolution/b121-f91-cosmic-silk-oracle.png)
  - Floor 100 `?bossArt=v2` live Council cast: [b121-f100-council-live.png](file:///c:/Users/thanachot/Downloads/Spell%20V4/spell-foundry-merged-floors-5-8/major-boss-v2-review/final-audit/blocker-resolution/b121-f100-council-live.png)
  - Floor 100 V1 default fallback: verified (`bossHudHidden: true`, 4 cards in `#enemy-list`, 0 console/page/HTTP errors).

---

## 7. Remaining Blockers & Verdict

- **Remaining Blockers:** None for V2 runtime code/assets/exclusivity/performance. (Note: Major Boss V1 remains intentionally set as production default in `app.js:144` until the owner approves V2 activation; physical mobile hardware remains untested vs Chromium desktop mobile-viewport emulation.)
- **Updated Verdict:** **GO** — Ready for owner sign-off, Git checkpoint creation, and Phase B13 activation planning.
