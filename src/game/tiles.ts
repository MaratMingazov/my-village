// What tiles there are, how they turn and which sides may touch. Tiles are nature only: people build on them later.
import { rng, seedOf, type Random } from './random';

// The relief never changes. The cover grows on a plain and can become another one
export type Relief = 'plain' | 'mountain' | 'water';
export type Cover = 'grass' | 'forest';
// what lies along a side of the tile, cover: null where nothing can be planted, river: does one cross the side
export interface Side { relief: Relief; cover: Cover | null; river: boolean }
export type Tile = readonly Side[]; // six sides

// The whole rule about neighbours: a river must go on or run into a lake, the ground may be anything
// both layers together: what one sees there
export type Ground = 'meadow' | 'forest' | 'mountain' | 'water';
export const groundOf = ({ relief, cover }: Side): Ground => relief !== 'plain' ? relief : cover === 'forest' ? 'forest' : 'meadow';
export const sideOf = (ground: Ground, river = false): Side => ground === 'mountain' || ground === 'water' ? { relief: ground, cover: null, river } : { relief: 'plain', cover: ground === 'forest' ? 'forest' : 'grass', river };

export const has = (tile: Tile, cover: Cover) => tile.some(side => side.cover === cover);
// the same land with another cover on all of its plain
export const covered = (tile: Tile, cover: Cover): Tile => tile.map(side => side.cover ? { ...side, cover } : side);

export const sidesFit = (a: Side, b: Side) => a.river === b.river || (a.river ? b : a).relief === 'water';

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
  const r = seedOf(seed, n, 1), ground = grounds(r), crossed: number[] = [];
  if (r() < .3) {
    const start = Math.floor(r() * 6), alone = r() < .2;
    crossed.push(start, ...alone ? [] : [(start + pick(r, [2, 3, 3, 4])) % 6]); // a river that ends has a pond there
  }
  return ground.map((g, i) => { const river = crossed.includes(i); return sideOf(river && g === 'water' ? 'meadow' : g, river); });
}

export const FIRST_TILE: Tile = (['meadow', 'meadow', 'forest', 'forest', 'meadow', 'meadow'] as const).map((ground, i) => sideOf(ground, i === 0 || i === 3));

export const randomSeed = () => Math.floor(rng(Date.now())() * 1e9);
