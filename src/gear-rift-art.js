// The illustrations use one native pixel atlas. Canvas adds motion and species-specific tells.
const ACTORS = Object.freeze({
  ironforge_automaton: [0, '#ffaf65', 'steam', 54, 62],
  tempest_blade_seraph: [1, '#a0ebd5', 'air', 74, 62],
  abyssal_tide_colossus: [2, '#77ead7', 'tide', 63, 66],
  magma_core_juggernaut: [3, '#ffac54', 'ember', 67, 69],
  chitin_bastion_behemoth: [4, '#f4d396', 'dust', 79, 55],
  storm_sovereign_drake: [5, '#f6dc76', 'storm', 81, 68],
  void_rift_tentacle: [6, '#cc9cfa', 'tide', 33, 40],
  void_kraken_leviathan: [7, '#d996f7', 'tide', 85, 60],
  nether_forge_pillar: [8, '#ffaf63', 'ember', 26, 48],
  nether_forge_overlord: [9, '#ff9b60', 'ember', 71, 76],
  eternity_armory_god: [10, '#cdecff', 'orbit', 55, 78],
});

const WIDTH = 88;
const HEIGHT = 82;
let atlas;

export function loadGearRiftActors() {
  if (!atlas) {
    atlas = new Image();
    atlas.src = new URL('../assets/rift-enemies/gear-rift-actors.png', import.meta.url).href;
  }
  return atlas;
}

export function gearRiftActorWard(id) {
  if (!Object.hasOwn(ACTORS, id) || !atlas?.complete || atlas.naturalWidth !== WIDTH * 6) return null;
  const [, , , width, height] = ACTORS[id];
  return { width: width + 6, height: height + 6 };
}

export function drawGearRiftActor(g, id, x, baseline, { pose, progress, time, reducedMotion }) {
  const actor = ACTORS[id];
  if (!actor || !atlas?.complete || atlas.naturalWidth !== WIDTH * 6) return false;
  const [index, accent, motion] = actor;
  const active = !reducedMotion;
  const attack = active && pose === 'attack' ? Math.sin(Math.PI * progress) : 0;
  const hover = active && ['air', 'orbit', 'storm'].includes(motion) ? Math.round(Math.sin(time / 260) * 2) : 0;
  const recoil = active && pose === 'hurt' ? Math.round(4 * (1 - progress)) : 0;
  const left = Math.round(x - WIDTH / 2 - attack * 6 + recoil);
  const top = Math.round(baseline - HEIGHT - hover);
  const drawHeight = HEIGHT + Math.round(active && motion === 'tide' ? Math.sin(time / 290) + attack * 2 : 0);
  g.save();
  g.imageSmoothingEnabled = false;
  g.drawImage(atlas, (index % 6) * WIDTH, Math.floor(index / 6) * HEIGHT, WIDTH, HEIGHT,
    left, top + HEIGHT - drawHeight, WIDTH, drawHeight);
  if (active && (motion !== 'dust' || attack > 0)) {
    g.fillStyle = accent;
    for (let i = 0; i < 6; i++) {
      const t = ((time / 940 + i * .163) % 1 + 1) % 1;
      g.globalAlpha = .22 + .46 * (1 - t);
      let px;
      let py;
      if (motion === 'orbit') {
        px = left + 46 + Math.cos(t * 6.283) * 25;
        py = top + 18 + Math.sin(t * 6.283) * 9;
      } else if (motion === 'tide') {
        px = left + 34 + i * 3 + Math.sin(t * 5 + i) * 3;
        py = baseline - 6 - t * (13 + i % 3 * 3);
      } else if (motion === 'dust') {
        px = left + 17 + i * 8 + (i % 2 ? t : -t) * 7;
        py = baseline - t * 8;
      } else {
        px = left + 29 + i * 5 + Math.sin(t * 6 + i) * 4;
        py = baseline - (motion === 'steam' ? 50 : 21) - t * 21;
      }
      g.fillRect(Math.round(px), Math.round(py), motion === 'air' ? 3 : 1, i % 3 ? 1 : 2);
    }
  }
  g.restore();
  return true;
}
