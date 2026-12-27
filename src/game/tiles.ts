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

// what one sees on the tile. The ground of a side with a river is not seen: its banks look like the sides next to it
export const patches = ({ sides, heart }: Tile): readonly Patch[] => [...sides.filter(side => !side.river), ...heart ? [heart] : []];
export const has = (tile: Tile, cover: Cover) => patches(tile).some(patch => patch.cover === cover);
// the same land with another cover on all of its plain
export function covered({ sides, heart }: Tile, cover: Cover): Tile {
  const change = <T extends Patch>(patch: T): T => patch.cover ? { ...patch, cover } : patch;
  return { sides: sides.map(change), heart: heart && change(heart) };
}

// A river must go on or run into a lake
export const riversFit = (a: Side, b: Side) => a.river === b.river || (a.river ? b : a).relief === 'water';
// The whole rule about neighbours: a side is one thing, a river or a ground, and lies only next to its own kind.
// What grows on the banks of a river does not matter, and a river may also run into a lake
export const sidesFit = (a: Side, b: Side) => a.river || b.river ? riversFit(a, b) : groundOf(a) === groundOf(b);

export const turned = ({ sides, heart }: Tile, turn: number): Tile => ({ sides: sides.map((_, i) => sides[(i - turn % 6 + 12) % 6]), heart });

const pick = <T>(r: Random, list: readonly T[]) => list[Math.floor(r() * list.length)];
const OFTEN: Ground[] = ['meadow', 'meadow', 'meadow', 'meadow', 'forest', 'forest', 'forest', 'forest', 'mountain', 'mountain', 'water', 'water'];

// Not in the stack for now, they come back when there is something to do with them. What can lie in the middle of a ground: a pond, a lone rock, a grove, a glade, a green valley, an islet
export const HEARTS: Record<Ground, Ground[]> = { meadow: ['water', 'mountain', 'forest'], forest: ['meadow', 'water', 'mountain'], mountain: ['water', 'meadow'], water: ['meadow', 'forest', 'mountain'] };

// One, two or three stretches of ground around the tile. whole: how often it is only one
function grounds(r: Random, often: Ground[], whole: number): Ground[] {
  const q = r(), first = pick(r, often), second = pick(r, often.filter(g => g !== first)), third = pick(r, often.filter(g => g !== first && g !== second));
  if (q < whole) return Array(6).fill(first);
  if (q < whole + (1 - whole) * .8) {
    const wide = 2 + Math.floor(r() * 3);
    return Array.from({ length: 6 }, (_, i) => i < wide ? first : second);
  }
  return [first, first, second, second, third, third];
}

// A tile with a river: the sides it crosses and the ground. There is never a lake on it, a river runs into the lake of another tile
export const BENDS = [2, 4], MEETING = [0, 2, 4]; // to which side a river turns, where three of them meet
function riverTile(r: Random): Tile {
  const kind = r(), start = Math.floor(r() * 6), dry = OFTEN.filter(g => g !== 'water');
  if (kind < .12) { // a spring: rivers begin only in the mountains
    const front = pick(r, dry), wide = r() < .5;
    return tileOf(Array.from({ length: 6 }, (_, i) => i === start || wide && (i + 1) % 6 === start || wide && (i + 5) % 6 === start ? front : 'mountain'), [start]);
  }
  const ends = kind < .2 ? MEETING : [0, kind < .6 ? 3 : pick(r, BENDS)];
  return tileOf(grounds(r, dry, .25), ends.map(end => (start + end) % 6));
}

// The tile number n of the stack that belongs to the seed. attempt: another one for the same number, if the island has no place for the first
export function tileFromStack(seed: number, n: number, attempt = 0): Tile {
  const r = seedOf(seed, n, attempt ? 100 + attempt : 1);
  return r() < .3 ? riverTile(r) : tileOf(grounds(r, OFTEN, .5));
}

// A tile made for one place. around: the sides of the neighbours that touch it, null where nobody lies yet. It always fits there.
// It may have more grounds than the tiles of the stack: some gaps cannot be filled by any of those
export function tileToFill(around: readonly (Side | null)[], r: Random): Tile {
  const all = around.map((_, i) => i), rivers = all.filter(i => around[i]?.river), dry = around.every(side => side?.relief !== 'water');
  const courses = all.flatMap(start => [[0, 3], ...BENDS.map(end => [0, end]), MEETING].map(ends => ends.map(end => (start + end) % 6)));
  const possible = rivers.length && dry ? courses.filter(ends => rivers.every(i => ends.includes(i)) && ends.every(i => !around[i] || around[i].river)) : [];
  const crossed = possible.length ? pick(r, possible) : []; // else the rivers run into a lake
  const needs = around.map(side => side && (side.river && !crossed.length ? 'water' : groundOf(side)));
  const turn = r() < .5 ? 1 : -1; // a free side is like the nearest one that is known
  const like = (i: number): Ground => { for (const by of [0, turn, -turn, 2 * turn, -2 * turn, 3]) { const ground = needs[(i + by + 6) % 6]; if (ground) return ground; } return 'meadow'; };
  return tileOf(all.map(like), crossed);
}

export const FIRST_TILE: Tile = tileOf(Array(6).fill('meadow')); // the island begins with seven of them

export const randomSeed = () => Math.floor(rng(Date.now())() * 1e9);
