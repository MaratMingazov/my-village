// What stands on a tile: trees, wheat, houses. Always the same for the same tile. The middle is kept free of trees for those who will walk there.
import { INNER } from '../game/hex';
import { seedOf, type Random } from '../game/random';
import type { Ground, Tile } from '../game/tiles';
import { angleOf, distanceTo, endsOf } from './lines';
import { barn, haystacks } from './models/barn';
import { ACCENT, house, hut, LOGS, mill, MILL_CAPS, ROOF, WALL } from './models/buildings';
import { boat, BOATS, fishingHouse } from './models/fishing';
import { bush, FALL, G1, G2, G3, grass, leafy, PINE, pine, reeds } from './models/nature';
import { of, P, type Part } from './models/parts';
import { sheep } from './models/sheep';

// one thing on the tile: its place, turn and size
export interface Thing { parts: Part[]; x: number; z: number; rot: number; size: number }

const SOIL = ['#b98a5b', '#ad7f53', '#c09466'], ROCK = ['#93806f', '#9d8a78', '#877466'];
const PETALS = ['#f6f0e0', '#f0b7c4', '#f3d36b', '#c3a9e2', '#ee8f8c'];
const FURROW = .34; // between rows of wheat, the same as the furrows in ground.ts

const flower = (r: Random): Part[] => {
  const color = of(r, PETALS);
  return Array.from({ length: 4 }, () => {
    const x = (r() - .5) * .34, z = (r() - .5) * .34, h = .09 + r() * .07;
    return [P('blade', x, h / 2, z, .014, h, .014, '#7fb04c', { sway: .1, kind: 'grass' }), P('gem', x, h, z, .036, .026, .036, color, { sway: .1 })];
  }).flat();
};
const stone = (r: Random) => [P('gem', 0, .05, 0, .12 + r() * .08, .09, .1, '#b3a998'), P('gem', .13, .03, .06, .06, .05, .07, '#a59c90')];
const ear = (r: Random): Part[] => {
  const h = .24 + r() * .09;
  return [P('blade', 0, h / 2, 0, .03, h, .03, '#cfae58', { sway: .12, kind: 'wheat' }), P('gem', 0, h, 0, .05, .13, .05, of(r, ['#e2b64f', '#d9a941', '#ecc766']), { sway: .12, kind: 'wheat' })];
};
// a small bridge along x
const bridge = (): Part[] => [
  ...Array.from({ length: 9 }, (_, i) => { const x = (i - 4) * .155; return P('box', x, .1 - x * x * .13, 0, .14, .045, .5, i % 2 ? '#a98461' : '#b8936e'); }),
  ...[-1, 1].flatMap(s => [...[-.62, 0, .62].map(x => P('box', x, .16 - x * x * .13, s * .24, .05, .3, .05, '#7c5a42')), ...[-1, 1].map(t => P('box', t * .32, .275, s * .24, .66, .035, .035, '#8a6548', { tilt: -t * .08 }))]),
];

export function dress(tile: Tile, number: number): Thing[] {
  const r = seedOf(number, 5, 3), things: Thing[] = [], houses: { x: number; z: number; far: number }[] = [];
  const put = (parts: Part[], x: number, z: number, size = 1, rot = r() * 6.28) => { things.push({ parts, x, z, rot, size }); };
  const groundAt = (x: number, z: number): Ground => tile[(Math.round(Math.atan2(z, x) / (Math.PI / 3)) + 6) % 6].ground;
  const inside = (x: number, z: number, edge: number) => tile.every((_, i) => x * Math.cos(angleOf(i)) + z * Math.sin(angleOf(i)) < INNER * edge);
  const free = (x: number, z: number, river: number, road: number) =>
    distanceTo('river', tile, x, z) > river && distanceTo('road', tile, x, z) > road && houses.every(h => Math.hypot(h.x - x, h.z - z) > h.far);
  // a building at an angle and distance from the center, its front turned to the point tx, tz
  const build = (parts: Part[], angle: number, far: number, size: number, room: number, tx = 0, tz = 0) => {
    const x = Math.cos(angle) * far, z = Math.sin(angle) * far;
    put(parts, x, z, size, Math.atan2(tx - x, tz - z));
    houses.push({ x, z, far: room });
  };
  const home = () => { const roof = of(r, ROOF); return house(.5 + r() * .14, of(r, WALL), roof, of(r, ACCENT)); };

  const [river, riverTo] = endsOf(tile, 'river'), [road, roadTo] = endsOf(tile, 'road');
  const much = (ground: Ground) => tile.filter(s => s.ground === ground).length;
  if (road >= 0 && roadTo < 0) { // somebody lives where the road ends
    const a = angleOf(road), tx = Math.cos(a) * 2, tz = Math.sin(a) * 2, side = r() < .5 ? 1 : -1;
    if (much('field') >= 3) { build(mill(of(r, MILL_CAPS)), a, 0, 1.35, .6, tx, tz); build(barn(), a + side * 1.75, 1.08, 1.05, .72); }
    else if (much('forest') >= 3) { build(hut(of(r, LOGS), of(r, ROOF)), a, 0, 1.3, .62, tx, tz); if (r() < .6) build(hut(of(r, LOGS), of(r, ROOF)), a + side * 1.75, 1.08, 1.1, .6); }
    else { build(home(), a, 0, 1.2, .62, tx, tz); build(home(), a + side * 1.6, 1.08, 1.05, .62, tx * .5, tz * .5); if (r() < .6) build(home(), a - side * 1.7, 1.12, 1, .6, tx * .5, tz * .5); }
  } else if (river >= 0 && riverTo < 0) { // a pond
    if (r() < .55) build(fishingHouse(r), angleOf(river) + 2.6 + r(), 1.32, .95, .56);
    put(boat(0, 0, 0, 1.1, of(r, BOATS)).map(p => ({ ...p, y: p.y - .17 })), (r() - .5) * .5, (r() - .5) * .5);
  } else if (road < 0 && river < 0) {
    const q = r();
    if (much('field') >= 5 && q < .3) build(mill(of(r, MILL_CAPS)), r() * 6.28, .3, 1.35, .6, 3, 3);
    else if (much('field') >= 3 && q < .6) build(haystacks(r), angleOf(tile.findIndex(s => s.ground === 'field')), 1, 1, .5);
    else if (much('meadow') >= 3 && q < .45) {
      const a = angleOf(tile.findIndex(s => s.ground === 'meadow')) + .5;
      for (let i = 0; i < 3; i++) build(sheep(r), a + i * .55, .75 + r() * .5, .27, .25, (r() - .5) * 4, (r() - .5) * 4);
    }
  }
  if (river >= 0 && road >= 0) put(bridge(), 0, 0, 1, -angleOf(road));

  const spread = (step: number, stepZ: number, shake: number, f: (x: number, z: number, ground: Ground) => void) => {
    for (let z = Math.ceil(-2 / stepZ) * stepZ + stepZ / 4; z < 2; z += stepZ) for (let x = -2; x < 2; x += step) {
      const X = x + (r() - .5) * shake, Z = z + (r() - .5) * shake;
      f(X, Z, groundAt(X, Z));
    }
  };
  const firs = r() < .4 ? .85 : .15; // some woods are mostly fir
  spread(.54, .54, .3, (x, z, ground) => {
    if (ground !== 'forest' || !inside(x, z, .96) || Math.hypot(x, z) < .4 || !free(x, z, .76, .42)) return;
    const S = .5 + r() * .36;
    if (r() < .07) put(bush(r, G2), x, z, .8);
    else if (r() < firs) put(pine(r, S, PINE), x, z);
    else put(leafy(r, S, r() < .06 ? FALL : G3), x, z);
  });
  spread(.44, .44, .36, (x, z, ground) => {
    if (ground !== 'meadow' || !inside(x, z, .95) || !free(x, z, .68, .34)) return;
    const q = r();
    if (q < .34) put(grass(r, 4, G1, .2, .14), x, z);
    else if (q < .46) put(flower(r), x, z);
    else if (q < .49) put(bush(r, G2), x, z, .65);
    else if (q < .51) put(stone(r), x, z);
    else if (q < .535 && Math.hypot(x, z) > .5) put(leafy(r, .6 + r() * .25, G3), x, z);
  });
  spread(.17, FURROW, .06, (x, z, ground) => {
    if (ground === 'field' && inside(x, z, .97) && free(x, z, .66, .3)) put(ear(r), x, z);
  });
  if (river >= 0) spread(.4, .4, .3, (x, z) => {
    const d = distanceTo('river', tile, x, z);
    if (d > .46 && d < .66 && inside(x, z, .93) && free(x, z, 0, .4) && r() < .42) put(r() < .3 ? reeds(r) : grass(r, 6, G2, .3, .16), x, z, .6);
  });

  const soil = 1 + r() * .7, rock = 1.2 + r() * 2.2;
  things.push({ x: 0, z: 0, rot: 0, size: 1, parts: [P('soil', 0, -.5 - soil / 2, 0, 1, soil, 1, of(r, SOIL)), P('rock', 0, -.5 - soil - rock / 2, 0, 1, rock, 1, of(r, ROCK))] });
  return things;
}
