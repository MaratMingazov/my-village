// What tiles there are, how they turn and which sides may touch. Tiles are nature only: people build on them later.
import { rng, seedOf, type Random } from './random';

export type Ground = 'meadow' | 'forest' | 'mountain' | 'water';
// ground: what lies along every side, river: does one cross the side
export interface Side { ground: Ground; river: boolean }
export type Tile = readonly Side[]; // six sides

// The whole rule about neighbours: a river must go on or run into a lake, the ground may be anything
export const sidesFit = (a: Side, b: Side) => a.river === b.river || (a.river ? b : a).ground === 'water';

export const turned = (tile: Tile, turn: number): Tile => tile.map((_, i) => tile[(i - turn % 6 + 12) % 6]);

const pick = <T>(r: Random, list: readonly T[]) => list[Math.floor(r() * list.length)];
const OFTEN: Ground[] = ['meadow', 'meadow', 'meadow', 'meadow', 'forest', 'forest', 'forest', 'forest', 'mountain', 'mountain', 'water', 'water'];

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
  const r = seedOf(seed, n, 1), tile = grounds(r).map(ground => ({ ground, river: false }));
  if (r() < .3) {
    const start = Math.floor(r() * 6), ends = r() < .2 ? [start] : [start, (start + pick(r, [2, 3, 3, 4])) % 6]; // a river that ends has a pond there
    for (const side of ends) tile[side] = { ground: tile[side].ground === 'water' ? 'meadow' : tile[side].ground, river: true };
  }
  return tile;
}

export const FIRST_TILE: Tile = (['meadow', 'meadow', 'forest', 'forest', 'meadow', 'meadow'] as const).map((ground, i) => ({ ground, river: i === 0 || i === 3 }));

export const randomSeed = () => Math.floor(rng(Date.now())() * 1e9);
