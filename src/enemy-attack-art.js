// Visual delivery by enemy identity. Battle intent still owns damage and targeting.
const groups = {
  claw: ['striker', 'ember_imp', 'void_imp', 'seal_curator', 'chain_hound', 'abyss_crawler', 'hydra_serpent', 'blizzard_wolf', 'astral_chimera'],
  blade: ['armored', 'iron_warden', 'seam_warden', 'lattice_guard', 'solar_sentinel', 'dread_reaper', 'astral_vanguard', 'council_zenith_templar', 'tempest_blade_seraph'],
  ram: ['charger', 'obsidian_golem', 'ward_keeper', 'rune_ram', 'magma_tortoise', 'sand_stalker', 'venom_spore_beast', 'chitin_bastion_behemoth'],
  slam: ['swarm', 'sentinel', 'rune_golem', 'storm_titan', 'astral_sentinel', 'thunder_colossus', 'prism_crab', 'frost_crystal_golem', 'crag_titan_sentinel', 'ancient_chitin_behemoth', 'cthulhu_crush_tentacle', 'ironforge_automaton', 'magma_core_juggernaut'],
  dive: ['rift_runner', 'ink_ray', 'gale_harpy', 'storm_roc'],
  arcane: ['warden', 'elite', 'boss', 'arch_codex', 'chrono_sage', 'eclipse_mage', 'nexus_codex', 'ward_scribe', 'crown_archivist', 'loom_sovereign', 'void_devourer', 'primordial_avatar', 'eternity_overlord'],
  arrow: ['thread_archer'],
  thread: ['cosmic_silk_oracle', 'chaos_weaver'],
  spore: ['support', 'scroll_moth'],
  ink: ['cthulhu_ink_tentacle', 'void_rift_tentacle', 'void_kraken_leviathan'],
  fire: ['ember_overlord', 'lantern_wisp', 'cinder_drake', 'volcano_colossus', 'radiant_phoenix', 'sun_archon', 'nether_curse_pillar', 'eternity_reborn', 'nether_forge_pillar', 'nether_forge_overlord'],
  ice: ['mirror_mage', 'frost_lich', 'glacial_sovereign', 'mirror_regent', 'glacial_hydra', 'nether_doom_pillar', 'aeon_oracle'],
  lightning: ['tempest_archon', 'spark_wraith', 'thunder_drake_emperor', 'storm_sovereign_drake', 'eternity_armory_god'],
  water: ['prism_watcher', 'leviathan_tide', 'cthulhu_ward_tentacle', 'cthulhu_heal_tentacle', 'abyssal_cthulhu', 'abyssal_tide_colossus'],
  wind: ['aether_warden', 'gate_weaver', 'cloud_elemental', 'nether_dread_lord', 'nether_leech_pillar'],
  earth: ['elder_grimoire'],
};

const meleeReach = { claw: 14, blade: 19, ram: 18, slam: 19, dive: 14 };
export const ENEMY_ATTACK_ART = Object.freeze(Object.fromEntries(
  Object.entries(groups).flatMap(([style, ids]) => {
    const profile = Object.freeze({ style, reach: meleeReach[style] ?? 0 });
    return ids.map(id => [id, profile]);
  }),
));

export const ENEMY_ATTACK_CONTACT = 0.62;

function smooth(t) {
  const p = Math.max(0, Math.min(1, t));
  return p * p * (3 - 2 * p);
}

export function enemyAttackMotion(profile, fromX, targetEdgeX, progress, reducedMotion) {
  if (!profile?.reach || reducedMotion) return { x: 0, y: 0 };
  const peak = Math.min(0, targetEdgeX + profile.reach - fromX);
  const approach = smooth((progress - 0.14) / (ENEMY_ATTACK_CONTACT - 0.14));
  const retreat = smooth((progress - ENEMY_ATTACK_CONTACT - 0.05) / 0.33);
  const x = Math.round(peak * approach * (1 - retreat)) || 0;
  const y = profile.style === 'dive' ? Math.round(-20 * Math.sin(Math.PI * approach) * (1 - retreat)) : 0;
  return { x, y };
}
