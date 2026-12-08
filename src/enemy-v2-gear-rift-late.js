// Original shapes based on the matching Gear Rift entries in tower-pixel-sprites.js.
export const profiles = {
  storm_sovereign_drake: { height: 57, density: 2, colors: ['#26344f', '#456982', '#6eabb3', '#c3e9dc', '#faffbf', '#93dbf3'] },
  void_rift_tentacle: { height: 27, density: 1.5, colors: ['#29273f', '#62537c', '#a389b6', '#dbc0d9', '#fff1b7', '#82d5ce'] },
  void_kraken_leviathan: { height: 49, density: 2, colors: ['#20273e', '#4e587a', '#8499b4', '#c7d4da', '#fff0b4', '#80d9d0'] },
  nether_forge_pillar: { height: 29, density: 1.5, colors: ['#34283a', '#724344', '#ad6e56', '#e7a777', '#fff1a9', '#ffab50'] },
  nether_forge_overlord: { height: 54, density: 2, colors: ['#362537', '#79434a', '#b56f58', '#e8ab76', '#fff3b1', '#ff9b42'] },
  eternity_armory_god: { height: 65, density: 2, colors: ['#27223d', '#5a5088', '#9d91c3', '#ded2ee', '#effcff', '#a5e9f7'] },
};

export const art = {
  storm_sovereign_drake({ p, r, ink, s, m, l, h, e, t, breath, atk, hurt, dy, pose }) {
    const wingLift = atk - breath;
    // Swept wing, hooked spars, and trailing tail.
    p(ink, 21,27, 20,17, 25,8-wingLift, 35,3-wingLift/2, 46,5-wingLift/2, 41,11, 38,20, 35,17, 32,27, 29,23, 27,33);
    p(s, 23,27, 22,18, 27,9-wingLift, 36,5-wingLift/2, 43,6-wingLift/2, 39,11, 37,17, 34,14, 31,23, 28,21, 26,29);
    p(m, 25,16, 29,10-wingLift, 36,6-wingLift/2, 39,6-wingLift/2, 34,10, 30,18, 28,21);
    p(l, 22,25, 26,14, 33,8-wingLift, 40,5-wingLift/2, 44,6-wingLift/2, 37,8, 31,13, 27,21, 26,27);
    p(ink, 28,31, 39,33, 43,29, 43,24, 46,21, 46,33, 42,38, 34,39, 27,37);
    p(m, 31,33, 39,35, 44,31, 45,25, 45,33, 41,37, 34,37);
    p(ink, 14,21, 19,17, 25,20, 28,24, 35,28, 37,35, 34,40, 36,43, 33,44, 26,44, 25,41, 27,37, 23,37, 20,40, 21,43, 13,44, 11,42, 14,38, 12,33);
    p(m, 16,21, 21,20, 24,23, 28,26, 34,29, 35,34, 31,39, 33,42, 27,42, 29,36, 24,34, 20,37, 17,41, 14,42, 16,37, 14,33);
    p(l, 16,23, 19,24, 21,29, 27,31, 24,34, 20,34, 16,38, 15,34);
    p(s, 28,29, 33,30, 34,34, 31,37, 27,36, 29,33, 25,32);
    r(t, 14,42, 3,1);
    r(t, 29,42, 3,1);

    // The head lunges independently from the planted feet.
    const x = hurt - atk, y = dy - Math.floor(atk / 2);
    const head = (color, ...points) => p(color, ...points.map((value, i) => value + (i % 2 ? y : x)));
    const jaw = Math.floor(atk / 2);
    head(ink, 8,16, 7,12, 9,7, 12,11, 16,10, 21,7, 21,12, 24,15, 23,21, 19,26, 14,26, 10,23+jaw, 5,23+jaw, 5,19);
    head(t, 8,13, 9,9, 11,14, 16,13, 20,9, 19,14, 13,16);
    head(m, 9,15, 16,13, 21,15, 22,19, 19,23, 14,24, 10,21+jaw, 7,21+jaw, 7,19);
    head(l, 8,17, 12,15, 18,15, 16,18, 11,19, 7,20);
    head(ink, 6,20, 13,20, 15,19, 14,21+jaw, 7,22+jaw);
    r(pose === 'hurt' && hurt ? h : e, 12+x, 16+y, 3,1);
    if (atk >= 2) head(e, 7,20, 9,20, 8,22, 6,22);
    p(pose === 'attack' && atk ? e : t, 24,24, 30,19-wingLift, 28,24, 32,22, 26,30, 27,25);
  },

  void_rift_tentacle({ p, r, ink, s, m, l, h, e, t, breath, atk, hurt, pose }) {
    const tip = hurt * 2 - atk * 2, rise = hurt - breath - Math.floor(atk / 2);
    // A single S-curve with a visible hollow under the hook at combat scale.
    p(ink, 17,42, 14,37, 15,32, 20,27, 24,24, 24+tip,19+rise, 21+tip,17+rise, 18+tip,19+rise, 15+tip,19+rise, 16+tip,14+rise, 21+tip,10+rise, 27+tip,10+rise, 32+tip,14+rise, 34+tip,20+rise, 31,27, 26,34, 27,39, 32,41, 29,44, 19,44);
    p(m, 18,41, 16,37, 17,33, 22,28, 26,25, 26+tip,19+rise, 22+tip,15+rise, 18+tip,17+rise, 19+tip,14+rise, 22+tip,12+rise, 27+tip,12+rise, 30+tip,15+rise, 32+tip,20+rise, 29,26, 24,34, 25,40, 29,42, 21,43);
    p(s, 20,39, 20,34, 25,28, 28+tip,23+rise, 30+tip,20+rise, 29,26, 24,35, 26,42, 22,42);
    p(l, 17,37, 18,33, 23,28, 26,25, 26+tip,20+rise, 30+tip,19+rise, 30+tip,23+rise, 24,31, 20,35, 19,38);
    p(h, 17+tip,17+rise, 21+tip,12+rise, 27+tip,12+rise, 30+tip,15+rise, 29+tip,18+rise, 25+tip,14+rise, 21+tip,14+rise);
    r(atk ? e : t, 25+Math.round(tip / 2), 24+rise, 3,2);
    r(pose === 'hurt' && hurt ? e : t, 21, 29, 3,2);
    r(t, 18, 34, 3,2);
    r(h, 20, 41, 5,1.5);
  },

  void_kraken_leviathan({ p, r, ink, s, m, l, h, e, t, breath, atk, hurt, dy, pose }) {
    const reach = Math.floor(atk / 2), curl = breath - reach;
    // Four arms leave gaps under the bell. The left arm extends on attack.
    p(ink, 19,25, 12,27, 9-reach,31, 9-reach,36, 12,39, 17,39, 15,43, 8,43, 4-reach,39, 4-reach,32+curl, 7-reach,26+curl, 17,21);
    p(m, 17,24, 8-reach,28+curl, 6-reach,33+curl, 6-reach,38, 9,41, 14,41, 10,39, 7-reach,36, 7-reach,32, 10-reach,28, 18,26);
    p(ink, 25,23, 34,24, 39,29, 40,35, 38,38, 40,39, 43,36+curl, 43,41+curl, 39,44, 33,43, 31,40, 33,35, 30,32, 26,32);
    p(m, 30,26, 35,27, 38,31, 38,35, 36,38, 36,41, 39,42, 41,40, 38,43, 34,42, 33,39, 35,35, 33,31, 30,30);
    p(ink, 16,27, 31,27, 30,34, 28,37, 29,42, 32,43, 29,45, 24,44, 21,39, 22,35, 20,35, 18,38, 18,43, 15,45, 11,44, 14,41, 13,37);
    p(l, 17,30, 22,31, 17,37, 16,42, 14,43, 15,37);
    p(m, 26,31, 29,32, 26,37, 26,41, 29,44, 25,42, 23,39);
    p(l, 7-reach,31+curl, 8-reach,28+curl, 12,26, 10-reach,30, 7-reach,36, 6-reach,36);
    p(l, 33,32, 35,34, 37,33, 36,30, 33,28, 31,28);
    r(t, 7-reach, 34, 2,2);
    r(t, 9, 39, 3,1.5);
    r(t, 35, 34, 2,2);
    r(t, 35, 39, 2,1.5);
    r(t, 16, 38, 1.5,2);
    r(t, 25, 39, 1.5,2);

    // The shell tilts back on impact while the arms stay rooted.
    const x = hurt - reach, y = dy - reach;
    const bell = (color, ...points) => p(color, ...points.map((value, i) => value + (i % 2 ? y : x)));
    bell(ink, 9,23, 11,16, 15,11, 18,5, 24,7, 27,5, 33,10, 36,17, 37,24, 33,30, 28,33, 18,33, 12,29);
    bell(s, 11,23, 13,16, 17,12, 19,7, 24,9, 27,7, 32,11, 34,17, 35,23, 32,29, 27,31, 18,31, 13,28);
    bell(m, 12,23, 14,16, 19,12, 20,8, 24,10, 28,8, 31,12, 33,19, 30,24, 27,22, 24,25, 19,23, 15,26);
    bell(l, 13,21, 14,16, 19,12, 20,8, 24,10, 28,8, 32,12, 33,18, 29,16, 27,14, 23,15, 21,18, 17,18);
    bell(h, 14,17, 18,13, 20,9, 21,12, 24,13, 21,15, 18,15, 16,18);
    bell(t, 24,11, 28,9, 31,12, 32,16, 30,15, 29,12, 27,11);
    bell(ink, 13,21, 17,19, 22,21, 20,24, 16,24, 14,26, 14,23);
    bell(ink, 25,20, 31,18, 33,21, 33,24, 30,23, 27,24);
    r(pose === 'hurt' && hurt ? h : e, 16+x, 21+y, 4,2);
    r(e, 28+x, 20+y, 4,2);
    bell(ink, 20,26, 25,25, 29,26, 27,28+reach, 23,29+reach);
    r(atk ? e : t, 23+x, 26+y, 3,1);
  },

  nether_forge_pillar({ p, r, ink, s, m, l, h, e, t, breath, atk, hurt, pose, step }) {
    // The plinth stays planted; the cracked crown and its flame carry the recoil.
    const x = hurt - Math.floor(atk / 2), vent = Math.floor(atk / 2);
    p(ink, 13,40, 17,36, 15,19, 13+x,15, 13+x,10, 18+x,8, 29+x,8, 34+x,11, 34+x,16, 31,20, 31,36, 35,40, 35,44, 13,44);
    p(s, 15,41, 19,37, 17,18, 15+x,15, 15+x,11, 19+x,10, 29+x,10, 32+x,12, 32+x,15, 29,19, 29,37, 33,41, 33,42, 15,42);
    p(m, 17,16, 22,17, 22,37, 19,39, 19,34);
    p(l, 22,18, 27,17, 27,37, 25,39, 22,37);
    p(h, 16+x,12, 21+x,10, 28+x,10, 32+x,12, 29+x,14, 21+x,14);
    r(l, 18+x, 14, 12,1.5);
    p(l, 16,40, 21,38, 27,38, 32,40, 27,42, 20,42);
    p(ink, 21+x,8, 23+x,6-breath-vent, 24+x,6, 28+x,4-vent, 28+x,8, 30+x,11, 27+x,13, 22+x,13, 19+x,11);
    p(t, 21+x,10, 23+x,7-breath-vent, 24+x,9, 27+x,6-vent, 27+x,9, 29+x,11, 25+x,12);
    r(pose === 'hurt' && hurt && step % 2 ? h : e, 24+x, 9, 2,2);
    p(ink, 21,18, 27,18, 25,24, 26,27, 24,32, 25,36, 22,36, 21,31, 22,26, 20,23);
    p(t, 21,20, 25,19, 24,24, 25,27, 23,33, 23,28, 22,27, 22,25, 21,23);
    r(atk ? e : h, 22, 21, 2,3);
    r(t, 22, 35, 2,1);
    r(h, 17, 40, 5,1.5);
  },

  nether_forge_overlord({ p, r, ink, s, m, l, h, e, t, atk, hurt, dy, pose }) {
    // Squat furnace torso, splayed boots, and paired chimney pauldrons.
    p(ink, 14,28, 35,28, 34,35, 33,40, 36,42, 35,44, 26,44, 24,40, 21,40, 19,44, 10,44, 10,41, 14,38);
    p(m, 16,32, 23,32, 21,38, 18,43, 12,43, 15,39);
    p(s, 25,32, 33,32, 31,39, 33,42, 27,42, 25,39);
    r(l, 12,42, 5,1);
    r(m, 28,42, 5,1);
    const x = hurt - Math.floor(atk / 2), y = dy - Math.floor(atk / 2);
    const torso = (color, ...points) => p(color, ...points.map((value, i) => value + (i % 2 ? y : x)));
    torso(ink, 9,11, 8,5, 13,9, 16,15, 19,15, 18,11, 20,7, 27,7, 31,12, 30,15, 34,15, 37,10, 39,6, 42,5, 41,14, 43,19, 42,29, 36,35, 32,33, 26,38, 20,38, 14,34, 10,37, 5,34, 4,26, 6,17);
    torso(s, 8,19, 14,17, 18,19, 21,17, 29,17, 33,19, 37,16, 41,20, 40,28, 36,33, 32,31, 26,36, 20,36, 14,31, 10,35, 7,33, 6,26);
    torso(l, 8,18, 10,16, 10,9, 13,12, 16,17, 14,20, 9,22, 6,26, 6,23);
    torso(m, 33,19, 37,16, 39,10, 40,8, 39,16, 41,20, 39,28, 36,31, 33,28, 35,23);
    torso(t, 9,19, 10,10, 12,13, 14,17, 12,19);
    torso(h, 8,20, 12,18, 15,17, 15,19, 12,20, 8,23, 6,25, 6,23);
    torso(t, 36,18, 39,10, 39,15, 41,19, 39,21, 38,17);
    torso(m, 14,24, 18,20, 28,19, 33,23, 31,31, 27,34, 20,34, 16,31);
    torso(l, 15,24, 20,20, 28,20, 31,23, 27,24, 18,26, 17,30);
    torso(h, 16,24, 20,21, 26,21, 24,22, 20,22, 17,25);
    torso(m, 20,11, 21,9, 27,9, 29,12, 28,17, 25,20, 21,17);
    torso(h, 20,12, 22,9, 26,9, 28,12, 25,11, 22,12);
    r(ink, 20+x, 13+y, 8,3);
    r(e, 21+x, 13+y, 2,1.5);
    r(e, 25+x, 13+y, 2,1.5);
    torso(ink, 19,25, 23,23, 28,24, 29,28, 27,32, 22,33, 19,30);
    torso(atk ? e : t, 21,26, 24,24, 27,26, 27,29, 24,31, 21,29);
    r(pose === 'hurt' && hurt ? h : e, 23+x, 26+y, 3,3);
    r(s, 21+x, 29+y+(atk ? 1 : 0), 6,1);
    r(l, 7+x, 30+y, 4,2);
    r(h, 8+x, 30+y, 2,1);
  },

  eternity_armory_god({ p, r, ink, s, m, l, h, e, t, breath, atk, hurt, dy, pose }) {
    const x = hurt - Math.floor(atk / 2), y = dy - Math.floor(atk / 2);
    // Broken halo and floating armory give this deity an open outer edge.
    p(ink, 12,10, 17,5, 21,4, 24,0, 27,4, 32,6, 36,10, 38,17, 34,17, 31,11, 27,9, 21,9, 17,11, 14,17, 10,17);
    p(h, 12,14, 14,9, 19,6, 22,6, 24,2, 26,6, 31,7, 35,11, 36,15, 34,14, 32,11, 27,8, 21,8, 17,10, 14,14);
    p(t, 12,14, 14,10, 18,7, 21,7, 17,10, 14,14);
    r(e, 23, 4, 2,2);
    r(t, 15, 9, 3,1);
    r(t, 31, 9, 2,1);
    const slash = atk > 1 ? atk : 0, drift = breath - hurt;
    p(ink, 8-slash,11+drift, 12-slash,15+drift, 12-slash,24+drift, 15-slash,24+drift, 15-slash,28+drift, 11-slash,28+drift, 10-slash,34+drift, 7-slash,34+drift, 6-slash,28+drift, 3-slash/2,28+drift, 3-slash/2,24+drift, 6-slash,24+drift, 6-slash,15+drift);
    p(atk ? t : h, 8-slash,14+drift, 10-slash,16+drift, 10-slash,25+drift, 13-slash,26+drift, 10-slash,27+drift, 9-slash,32+drift, 8-slash,32+drift, 8-slash,27+drift, 5-slash/2,26+drift, 8-slash,25+drift);
    r(e, 8-slash, 16+drift, 1,8);
    const guard = breath + hurt;
    p(ink, 36,18+guard, 41,15+guard, 46,18+guard, 46,26+guard, 43,31+guard, 41,33+guard, 37,29+guard, 35,24+guard);
    p(t, 37,19+guard, 41,17+guard, 44,19+guard, 44,25+guard, 43,28+guard, 41,31+guard, 38,28+guard, 37,24+guard);
    p(m, 41,18+guard, 44,19+guard, 44,25+guard, 41,30+guard, 41,25+guard, 39,23+guard);
    p(e, 41,20+guard, 43,23+guard, 41,26+guard, 39,23+guard);

    const vestment = (color, ...points) => p(color, ...points.map((value, i) => value + (i % 2 ? y : x)));
    vestment(ink, 15,19, 18,15, 18,11, 22,10, 24,7, 27,10, 31,12, 30,16, 34,18, 37,22, 35,26, 31,26, 31,31, 34,39, 29,38, 26,42, 22,43, 18,39, 14,40, 17,34, 18,27, 12,28, 12,23);
    vestment(s, 17,21, 21,16, 28,16, 33,19, 35,22, 33,25, 29,24, 28,30, 31,37, 28,35, 25,40, 22,41, 19,37, 17,38, 20,32, 20,24, 15,26, 14,24);
    vestment(l, 16,22, 21,18, 28,17, 32,19, 34,22, 31,23, 27,22, 26,28, 22,30, 20,26, 21,22, 16,25, 14,25);
    vestment(h, 15,23, 20,19, 23,18, 22,20, 18,22, 16,24);
    vestment(m, 22,28, 27,27, 26,32, 29,35, 26,35, 23,40, 20,36, 22,33);
    vestment(h, 20,32, 24,29, 23,34, 21,37, 20,36);
    vestment(h, 19,13, 22,12, 24,9, 26,12, 29,13, 27,18, 24,20, 20,17);
    vestment(m, 25,12, 29,13, 27,18, 24,20, 25,17);
    r(ink, 20+x, 14+y, 7,2);
    r(pose === 'hurt' && hurt ? h : e, 21+x, 14+y, 5,1);
    vestment(ink, 24,20, 28,24, 24,29, 20,24);
    vestment(atk ? e : t, 24,21, 27,24, 24,27, 21,24);
    r(e, 23+x, 23+y, 2,2);
    p(t, 24,41+drift, 26,43+drift, 24,45+drift, 22,43+drift);
  },
};
