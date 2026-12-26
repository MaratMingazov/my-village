// What tiles there are, how they turn and which sides may touch. Tiles are nature only: people build on them later.
import { rng, seedOf, type Random } from './random';

// The relief never changes. The cover grows on a plain and can become another one
export type Relief = 'plain' | 'mountain' | 'water';
export type Cover = 'grass' | 'forest';
export interface Patch { relief: Relief; cover: Cover | null } // cover: null where nothing can be planted
export interface Side extends Patch { river: boolean } // what lies along a side of the tile, river: does one cross the side
// six sides, heart: something else in the middle, like a glade in a forest. It touches no neighbour, so it never matters whether tiles fit
export interface Tile { readonly sides: readonly Side[]; readonly heart: Patch | null }

// both layers together: what one sees there
export type Ground = 'meadow' | 'forest' | 'mountain' | 'water';
export const groundOf = ({ relief, cover }: Patch): Ground => relief !== 'plain' ? relief : cover === 'forest' ? 'forest' : 'meadow';
const patchOf = (ground: Ground): Patch => ground === 'mountain' || ground === 'water' ? { relief: ground, cover: null } : { relief: 'plain', cover: ground === 'forest' ? 'forest' : 'grass' };
// grounds: along the six sides, crossed: the sides a river crosses
export const tileOf = (grounds: readonly Ground[], crossed: readonly number[] = [], heart: Ground | null = null): Tile =>
  ({ sides: grounds.map((ground, i) => ({ ...patchOf(ground), river: crossed.includes(i) })), heart: heart && patchOf(heart) });

export const patches = ({ sides, heart }: Tile): readonly Patch[] => heart ? [...sides, heart] : sides;
export const has = (tile: Tile, cover: Cover) => patches(tile).some(patch => patch.cover === cover);
// the same land with another cover on all of its plain
export function covered({ sides, heart }: Tile, cover: Cover): Tile {
  const change = <T extends Patch>(patch: T): T => patch.cover ? { ...patch, cover } : patch;
  return { sides: sides.map(change), heart: heart && change(heart) };
}

// The whole rule about neighbours: a river must go on or run into a lake, the ground may be anything
export const sidesFit = (a: Side, b: Side) => a.river === b.river || (a.river ? b : a).relief === 'water';

export const turned = ({ sides, heart }: Tile, turn: number): Tile => ({ sides: sides.map((_, i) => sides[(i - turn % 6 + 12) % 6]), heart });

const pick = <T>(r: Random, list: readonly T[]) => list[Math.floor(r() * list.length)];
const OFTEN: Ground[] = ['meadow', 'meadow', 'meadow', 'meadow', 'forest', 'forest', 'forest', 'forest', 'mountain', 'mountain', 'water', 'water'];

// what can lie in the middle of a ground: a pond, a lone rock, a grove, a glade, a green valley, an islet
export const HEARTS: Record<Ground, Ground[]> = { meadow: ['water', 'mountain', 'forest'], forest: ['meadow', 'water', 'mountain'], mountain: ['water', 'meadow'], water: ['meadow', 'forest', 'mountain'] };
const HEART = [.65, .2, 0]; // how often a tile has a heart, with one, two and three grounds around it

// one, two or three stretches of ground around the tile
function grounds(r: Random): Ground[] {
  const q = r(), first = pick(r, OFTEN), second = pick(r, OFTEN.filter(g => g !== first)), third = pick(r, OFTEN.filter(g => g !== first && g !== second));
  if (q < .2) return Array(6).fill(first);
  if (q < .75) {
    const wide = 2 + Math.floor(r() * 3);
    return Array.from({ length: 6 }, (_, i) => i < wide ? first : second);
  }
  return [first, first, second, second, third, third];
}

// The tile number n of the stack that belongs to the seed
export function tileFromStack(seed: number, n: number): Tile {
  const r = seedOf(seed, n, 1), ground = grounds(r), crossed: number[] = [];
  if (r() < .3) {
    const start = Math.floor(r() * 6), alone = r() < .2;
    crossed.push(start, ...alone ? [] : [(start + pick(r, [2, 3, 3, 4])) % 6]); // a river that ends has a pond there
  }
  const sides = ground.map((g, i) => crossed.includes(i) && g === 'water' ? 'meadow' : g), kinds = [...new Set(sides)];
  const common = kinds.find(kind => sides.filter(g => g === kind).length >= 4), heart = pick(r, HEARTS[common ?? 'meadow'].filter(g => !kinds.includes(g)));
  return tileOf(sides, crossed, !crossed.length && common && r() < HEART[kinds.length - 1] ? heart : null);
}

export const FIRST_TILE: Tile = tileOf(['meadow', 'meadow', 'forest', 'forest', 'meadow', 'meadow'], [0, 3]);

export const randomSeed = () => Math.floor(rng(Date.now())() * 1e9);
