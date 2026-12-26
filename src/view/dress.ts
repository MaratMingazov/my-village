// What grows on a tile. Always the same for the same tile. The middle is kept free of trees, unless a grove is its heart: somebody will build there.
import { GROWN } from '../game/game';
import { INNER, SIDES } from '../game/hex';
import { seedOf, type Random } from '../game/random';
import { groundOf, patches, type Ground, type Tile } from '../game/tiles';
import { bush, FALL, G1, G2, G3, grass, leafy, PINE, pine, reeds } from './models/nature';
import { of, P, type Part } from './models/parts';
import { grassOf } from './meadow';
import { KINDS, RIVER, riverEnds, type Land } from './terrain';

type Grows = [step: number, size: number][];
// One thing on the tile: its place, turn and size. stands: can it be there, once it is known how the land lies,
// grows: its size in every stage of its life and the steps when the stages begin, trunk: how thick, for the stump a tree leaves
export interface Thing { parts: Part[]; x: number; z: number; rot: number; size: number; stands: (land: Land) => boolean; grows: Grows; trunk?: number }
// The name of a thing says what it is and where. When the cover of the tile changes, things with the same name stay
export type Dress = Map<string, Thing>;

const SOIL = ['#b98a5b', '#ad7f53', '#c09466'], ROCK = ['#93806f', '#9d8a78', '#877466'], STONE = ['#b3a998', '#a59c90', '#978d80'];
const PETALS = ['#f6f0e0', '#f0b7c4', '#f3d36b', '#c3a9e2', '#ee8f8c'];

const flower = (r: Random): Part[] => {
  const color = of(r, PETALS);
  return Array.from({ length: 4 }, () => {
    const x = (r() - .5) * .34, z = (r() - .5) * .34, h = .09 + r() * .07;
    return [P('blade', x, h / 2, z, .014, h, .014, '#7fb04c', { sway: .1, kind: 'grass', snow: -1 }), P('gem', x, h, z, .036, .026, .036, color, { sway: .1, snow: -1 })];
  }).flat();
};
const boulder = (r: Random) => [P('gem', 0, .07, 0, .14 + r() * .12, .13, .13, of(r, STONE)), P('gem', .17, .04, .07, .08, .07, .09, of(r, STONE))];
const lily = (r: Random) => [P('cyl', 0, .015, 0, .1, .014, .1, '#6f9d50', { snow: -1 }), P('cyl', .17, .012, .06, .07, .012, .07, '#7ba656', { snow: -1 }), ...(r() < .5 ? [P('gem', 0, .045, 0, .045, .035, .045, '#f6b6c1', { snow: -1 })] : [])];
// what is left of a tree
export const stump = (tree: Thing): Thing => ({ ...tree, grows: [], trunk: undefined, size: 1, parts: [P('cyl', 0, .05, 0, tree.trunk! * 1.15, .12, tree.trunk! * 1.15, '#7c5a42'), P('cyl', 0, .112, 0, tree.trunk! * .9, .012, tree.trunk! * .9, '#e6c79a')] });

// the ground below a tile that lies in the stack
export const slab = (soil: Thing): Thing => ({ ...soil, parts: [P('soil', 0, -.6, 0, 1, .2, 1, soil.parts[0].c)] });

const share = (land: Land, ground: Ground) => land.share[KINDS.indexOf(ground)];

export function dress(tile: Tile, number: number, meadow = grassOf(number)): Dress {
  const things: Dress = new Map(), own = seedOf(number, 5, 3), soil = 1 + own() * .7, rock = 1.2 + own() * 2.2;
  things.set('soil', { x: 0, z: 0, rot: 0, size: 1, stands: () => true, grows: [], parts: [P('soil', 0, -.5 - soil / 2, 0, 1, soil, 1, of(own, SOIL)), P('rock', 0, -.5 - soil - rock / 2, 0, 1, rock, 1, of(own, ROCK))] });
  const firs = own() < .4 ? .85 : .15; // some woods are mostly fir

  // Tries places all over the tile that are close to a side with this ground. Every place has its own random numbers,
  // so what stands there does not depend on the rest of the tile
  type Put = (parts: Part[], size: number, stands: Thing['stands'], grows?: Grows, trunk?: number) => void;
  const spread = (name: Ground | 'shore', step: number, plant: (put: Put, r: Random, x: number, z: number) => void) => {
    const sides = SIDES.filter(i => name === 'shore' || groundOf(tile.sides[i]) === name).map(i => [Math.cos(i * Math.PI / 3) * 1.25, Math.sin(i * Math.PI / 3) * 1.25]);
    const wide = Math.ceil(4 / step), kind = ['shore', ...KINDS].indexOf(name), heart = tile.heart && (name === 'shore' || groundOf(tile.heart) === name);
    for (let n = 0; n < wide * wide; n++) {
      const r = seedOf(number, n, 20 + kind), x = -2 + (n % wide) * step + (r() - .5) * step * .7, z = -2 + Math.floor(n / wide) * step + (r() - .5) * step * .7;
      if (SIDES.some(k => x * Math.cos(k * Math.PI / 3) + z * Math.sin(k * Math.PI / 3) > INNER * .96)) continue;
      if (!(heart && Math.hypot(x, z) < 1.1) && sides.every(([sx, sz]) => Math.hypot(x - sx, z - sz) > 1.35)) continue;
      plant((parts, size, stands, grows = [], trunk) => { things.set(`${name} ${n}`, { parts, x, z, rot: r() * 6.28, size, stands, grows, trunk }); }, r, x, z);
    }
  };
  // a young tree, then a bigger one, then a grown one. Every tree has its own time
  const tree = (r: Random): Grows => [[0, .36 + r() * .1], [5 + Math.floor(r() * 8), .68], [GROWN - Math.floor(r() * 14), 1]];
  const later = (r: Random): Grows => [[0, 0], [2 + Math.floor(r() * 16), 1]];

  spread('forest', .52, (put, r, x, z) => {
    if (Math.hypot(x, z) < .4 && tile.heart?.cover !== 'forest') return;
    const S = .52 + r() * .38, dry = (land: Land) => share(land, 'forest') > .45 && land.shore > .72;
    if (r() < .06) put(bush(r, G2), .8, dry, later(r));
    else put(r() < firs ? pine(r, S, PINE) : leafy(r, S, r() < .05 ? FALL : G3), 1, dry, tree(r), S * .1);
  });
  // Long grass, flowers and wheat are in meadow.ts, this is a meadow without them. No trees: those only grow in a forest
  if (meadow === 'none') spread('meadow', .43, (put, r) => {
    const q = r(), open = (land: Land) => share(land, 'meadow') > .55 && land.shore > .66;
    if (q < .34) put(grass(r, 4, G1, .2, .14), 1, open);
    else if (q < .47) put(flower(r), 1, open, later(r));
    else if (q < .5) put(bush(r, G2), .65, open, later(r));
    else if (q < .515) put(boulder(r), .7, open);
  });
  const [from, to] = riverEnds(tile), spring = from >= 0 && to < 0;
  spread('mountain', .5, (put, r, x, z) => {
    const q = r(), dx = Math.cos(from * Math.PI / 3), dz = Math.sin(from * Math.PI / 3);
    if (spring && x * dx + z * dz < .2 && Math.abs(x * dz - z * dx) < .45) return; // the water falls there
    if (q < .3) put(boulder(r), .8 + r() * .8, land => share(land, 'mountain') > .3 && land.shore > .62 && land.height < 1.1);
    else if (q < .75) put(pine(r, .38 + r() * .24, PINE), 1, land => share(land, 'mountain') > .25 && land.shore > .7 && land.height < .62, tree(r));
  });
  if (tile.sides.some(side => side.river) || patches(tile).some(patch => patch.relief === 'water')) spread('shore', .36, (put, r) => {
    const q = r();
    if (q < .2) put(r() < .5 ? reeds(r) : grass(r, 6, G2, .3, .16), .6, land => land.shore > RIVER + .04 && land.shore < RIVER + .26 && land.height < .1);
    else if (q < .32) put(lily(r), 1, land => land.shore < RIVER - .12 && land.shore > .06, later(r));
  });
  return things;
}
