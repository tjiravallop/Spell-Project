let atlas;

// Native-pixel rectangles, indexed by enemy kind so save and encounter IDs stay stable.
const frames = {
  striker: [0, 0, 39, 36],
  warden: [41, 0, 37, 37],
  armored: [80, 0, 44, 38],
  swarm: [126, 0, 31, 36],
  charger: [159, 0, 52, 41],
  support: [213, 0, 34, 36],
  elite: [249, 0, 47, 49],
  sentinel: [298, 0, 58, 53],
  boss: [358, 0, 57, 51],
  ember_imp: [417, 0, 32, 36],
  iron_warden: [451, 0, 42, 41],
  rune_golem: [495, 0, 47, 44],
  mirror_mage: [544, 0, 56, 56],
  frost_lich: [602, 0, 52, 58],
  storm_titan: [656, 0, 64, 60],
  arch_codex: [0, 62, 74, 64],
  void_imp: [76, 62, 57, 36],
  aether_warden: [135, 62, 39, 37],
  obsidian_golem: [176, 62, 45, 36],
  chrono_sage: [223, 62, 33, 37],
  prism_watcher: [258, 62, 40, 54],
  astral_sentinel: [300, 62, 43, 52],
  elder_grimoire: [345, 62, 61, 48],
  eclipse_mage: [408, 62, 46, 55],
  glacial_sovereign: [456, 62, 56, 58],
  thunder_colossus: [514, 62, 53, 55],
  nexus_codex: [569, 62, 51, 57],
  ward_scribe: [622, 62, 29, 36],
  ward_keeper: [653, 62, 44, 36],
  rune_ram: [699, 62, 38, 38],
  seal_curator: [0, 128, 49, 45],
  rift_runner: [51, 128, 40, 39],
  lattice_guard: [93, 128, 52, 46],
  thread_archer: [147, 128, 38, 44],
  gate_weaver: [187, 128, 63, 59],
  seam_warden: [252, 128, 64, 63],
  ink_ray: [318, 128, 39, 36],
  prism_crab: [359, 128, 42, 37],
  lantern_wisp: [403, 128, 28, 36],
  scroll_moth: [433, 128, 47, 36],
  chain_hound: [482, 128, 55, 41],
  abyss_crawler: [539, 128, 60, 44],
  hydra_serpent: [601, 128, 51, 50],
  leviathan_tide: [654, 128, 79, 76],
  magma_tortoise: [0, 206, 59, 47],
  cinder_drake: [61, 206, 63, 50],
  gale_harpy: [126, 206, 51, 48],
  cloud_elemental: [179, 206, 49, 43],
  storm_roc: [230, 206, 87, 83],
  sand_stalker: [319, 206, 55, 49],
  spark_wraith: [376, 206, 49, 47],
  frost_crystal_golem: [427, 206, 61, 53],
  blizzard_wolf: [490, 206, 72, 51],
  glacial_hydra: [564, 206, 94, 88],
  venom_spore_beast: [660, 206, 71, 58],
  crag_titan_sentinel: [0, 296, 60, 61],
  ancient_chitin_behemoth: [62, 296, 104, 86],
  solar_sentinel: [168, 296, 53, 58],
  radiant_phoenix: [223, 296, 52, 53],
  sun_archon: [277, 296, 99, 93],
  dread_reaper: [378, 296, 69, 68],
  void_devourer: [449, 296, 68, 67],
  nether_leech_pillar: [519, 296, 61, 54],
  nether_curse_pillar: [582, 296, 27, 54],
  nether_doom_pillar: [611, 296, 39, 54],
  cosmic_silk_oracle: [652, 296, 66, 67],
  astral_chimera: [0, 391, 72, 69],
  primordial_avatar: [74, 391, 88, 100],
  astral_vanguard: [164, 391, 75, 73],
  aeon_oracle: [241, 391, 70, 74],
};

const pillars = new Set(['nether_leech_pillar', 'nether_curse_pillar', 'nether_doom_pillar']);

export function loadReviewedEnemyArt() {
  if (atlas || typeof Image === 'undefined') return;
  atlas = new Image();
  atlas.src = new URL('../assets/enemy-review-sprites.png', import.meta.url).href;
}

function getFrame(kind) {
  return atlas?.complete && atlas.naturalWidth && Object.hasOwn(frames, kind) ? frames[kind] : null;
}

export function reviewedEnemyWard(kind) {
  const rect = getFrame(kind);
  return rect ? { width: Math.max(24, rect[2] + 6), height: rect[3] + 5 } : null;
}

export function drawReviewedEnemyArt(ctx, kind, x, baseline, { pose = 'idle', frame = 0, progress = 0, reducedMotion = false, scale = 1 } = {}) {
  const rect = getFrame(kind);
  if (!rect || pose === 'dead') return false;
  const [sx, sy, sw, sh] = rect;
  const phase = Math.sin(Math.PI * Math.max(0, Math.min(1, progress)));
  const fixed = pillars.has(kind);
  let dx = 0;
  let dy = 0;
  let stretch = 0;
  if (!reducedMotion && !fixed) {
    if (pose === 'attack' || pose === 'reflect') {
      dx = -Math.round(phase * 4);
      stretch = -.06 * phase;
    } else if (pose === 'hurt') {
      dx = Math.round(phase * 3);
      stretch = -.05 * phase;
    } else if (pose === 'charge' || pose === 'ready') {
      stretch = -.08 * (pose === 'ready' ? 1 : phase);
    } else {
      dy = [0, -1, 0, 1][frame % 4];
    }
  }
  const width = Math.round(sw * scale * (1 - stretch / 2));
  const height = Math.round(sh * scale * (1 + stretch));
  ctx.drawImage(atlas, sx, sy, sw, sh, Math.round(x + dx - width / 2), Math.round(baseline + dy - height), width, height);
  return true;
}
