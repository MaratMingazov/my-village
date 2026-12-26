// What grows on a tile. Always the same for the same tile. The middle is kept free of trees: somebody will build there.
import { INNER, SIDES } from '../game/hex';
import { seedOf, type Random } from '../game/random';
import type { Ground, Tile } from '../game/tiles';
import { bush, FALL, G1, G2, G3, grass, leafy, PINE, pine, reeds } from './models/nature';
import { of, P, type Part } from './models/parts';
import { KINDS, RIVER, type Land } from './terrain';

// One thing on the tile: its place, turn and size. stands: can it be there, once it is known how the land lies,
// grows: its size in every stage of its life and the steps when the stages begin
export interface Thing { parts: Part[]; x: number; z: number; rot: number; size: number; stands: (land: Land) => boolean; grows: [step: number, size: number][] }

const SOIL = ['#b98a5b', '#ad7f53', '#c09466'], ROCK = ['#93806f', '#9d8a78', '#877466'], STONE = ['#b3a998', '#a59c90', '#978d80'];
const PETALS = ['#f6f0e0', '#f0b7c4', '#f3d36b', '#c3a9e2', '#ee8f8c'];
export const GROWN = 34; // steps until everything on a tile has grown up

const flower = (r: Random): Part[] => {
  const color = of(r, PETALS);
  return Array.from({ length: 4 }, () => {
    const x = (r() - .5) * .34, z = (r() - .5) * .34, h = .09 + r() * .07;
    return [P('blade', x, h / 2, z, .014, h, .014, '#7fb04c', { sway: .1, kind: 'grass' }), P('gem', x, h, z, .036, .026, .036, color, { sway: .1 })];
  }).flat();
};
const boulder = (r: Random) => [P('gem', 0, .07, 0, .14 + r() * .12, .13, .13, of(r, STONE)), P('gem', .17, .04, .07, .08, .07, .09, of(r, STONE))];
const lily = (r: Random) => [P('cyl', 0, .015, 0, .1, .014, .1, '#6f9d50'), P('cyl', .17, .012, .06, .07, .012, .07, '#7ba656'), ...(r() < .5 ? [P('gem', 0, .045, 0, .045, .035, .045, '#f6b6c1')] : [])];

const share = (land: Land, ground: Ground) => land.share[KINDS.indexOf(ground)];

export function dress(tile: Tile, number: number): Thing[] {
  const r = seedOf(number, 5, 3), things: Thing[] = [], soil = 1 + r() * .7, rock = 1.2 + r() * 2.2;
  things.push({ x: 0, z: 0, rot: 0, size: 1, stands: () => true, grows: [], parts: [P('soil', 0, -.5 - soil / 2, 0, 1, soil, 1, of(r, SOIL)), P('rock', 0, -.5 - soil - rock / 2, 0, 1, rock, 1, of(r, ROCK))] });

  // tries places all over the tile that are close to a side with this ground
  const spread = (ground: Ground | 'river', step: number, f: (put: (parts: Part[], size: number, stands: Thing['stands'], grows?: Thing['grows']) => void, x: number, z: number) => void) => {
    const sides = SIDES.filter(i => ground === 'river' || tile[i].ground === ground).map(i => [Math.cos(i * Math.PI / 3) * 1.25, Math.sin(i * Math.PI / 3) * 1.25]);
    if (!sides.length || ground === 'river' && !tile.some(side => side.river || side.ground === 'water')) return;
    for (let i = -2; i < 2; i += step) for (let j = -2; j < 2; j += step) {
      const x = i + (r() - .5) * step * .7, z = j + (r() - .5) * step * .7;
      if (SIDES.some(k => x * Math.cos(k * Math.PI / 3) + z * Math.sin(k * Math.PI / 3) > INNER * .96)) continue;
      if (sides.every(([sx, sz]) => Math.hypot(x - sx, z - sz) > 1.35)) continue;
      f((parts, size, stands, grows = []) => { things.push({ parts, x, z, rot: r() * 6.28, size, stands, grows }); }, x, z);
    }
  };
  // a young tree, then a bigger one, then a grown one. Every tree has its own time
  const tree = (): Thing['grows'] => [[0, .36 + r() * .1], [5 + Math.floor(r() * 8), .68], [17 + Math.floor(r() * 14), 1]];
  const later = (): Thing['grows'] => [[0, 0], [2 + Math.floor(r() * 16), 1]];

  const firs = r() < .4 ? .85 : .15; // some woods are mostly fir
  spread('forest', .52, (put, x, z) => {
    if (Math.hypot(x, z) < .4) return;
    const S = .52 + r() * .38, dry = (land: Land) => share(land, 'forest') > .45 && land.shore > .72;
    if (r() < .06) put(bush(r, G2), .8, dry, later());
    else put(r() < firs ? pine(r, S, PINE) : leafy(r, S, r() < .05 ? FALL : G3), 1, dry, tree());
  });
  spread('meadow', .43, (put, x, z) => {
    const q = r(), open = (land: Land) => share(land, 'meadow') > .55 && land.shore > .66;
    if (q < .34) put(grass(r, 4, G1, .2, .14), 1, open);
    else if (q < .47) put(flower(r), 1, open, later());
    else if (q < .5) put(bush(r, G2), .65, open, later());
    else if (q < .515) put(boulder(r), .7, open);
    else if (q < .535 && Math.hypot(x, z) > .5) put(leafy(r, .6 + r() * .25, G3), 1, open, tree());
  });
  spread('mountain', .5, put => {
    const q = r();
    if (q < .3) put(boulder(r), .8 + r() * .8, land => share(land, 'mountain') > .3 && land.shore > .62 && land.height < 1.1);
    else if (q < .75) put(pine(r, .38 + r() * .24, PINE), 1, land => share(land, 'mountain') > .25 && land.shore > .7 && land.height < .62, tree());
  });
  spread('river', .36, put => {
    const q = r();
    if (q < .2) put(r() < .5 ? reeds(r) : grass(r, 6, G2, .3, .16), .6, land => land.shore > RIVER + .04 && land.shore < RIVER + .26 && land.height < .1);
    else if (q < .32) put(lily(r), 1, land => land.shore < RIVER - .12 && land.shore > .06, later());
  });
  return things;
}
