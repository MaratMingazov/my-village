// What tiles there are, how they turn and which sides may touch.
import { rng, seedOf, type Random } from './random';

export type Ground = 'meadow' | 'field' | 'forest';
export type Line = 'river' | 'road';
// ground: what lies along every side, line: what crosses the side, if anything
export interface Side { ground: Ground; line: Line | null }
export type Tile = readonly Side[]; // six sides

// The whole rule about neighbours: a river and a road must go on, the ground may be anything
export const sidesFit = (a: Side, b: Side) => a.line === b.line;

export const turned = (tile: Tile, turn: number): Tile => tile.map((_, i) => tile[(i - turn % 6 + 12) % 6]);

const pick = <T>(r: Random, list: readonly T[]) => list[Math.floor(r() * list.length)];

// one, two or three stretches of ground around the tile
function grounds(r: Random): Ground[] {
  const kinds: Ground[] = ['meadow', 'field', 'forest'], q = r();
  const first = pick(r, kinds), second = pick(r, kinds.filter(k => k !== first)), third = kinds.find(k => k !== first && k !== second)!;
  if (q < .25) return Array(6).fill(first);
  if (q < .8) {
    const wide = 2 + Math.floor(r() * 3);
    return Array.from({ length: 6 }, (_, i) => i < wide ? first : second);
  }
  return [first, first, second, second, third, third];
}

function lay(lines: (Line | null)[], line: Line, r: Random) {
  const start = Math.floor(r() * 6);
  lines[start] = line;
  if (r() < .18) return; // it ends here: a small lake or the end of the road
  lines[(start + pick(r, [2, 3, 3, 4])) % 6] = line;
}

// The tile number n of the stack that belongs to the seed
export function tileFromStack(seed: number, n: number): Tile {
  const r = seedOf(seed, n, 1), ground = grounds(r), lines: (Line | null)[] = Array(6).fill(null), q = r();
  if (q < .05) { // a road crosses a river
    lines[0] = lines[3] = 'river';
    const side = pick(r, [1, 2]);
    lines[side] = lines[side + 3] = 'road';
  } else if (q < .27) lay(lines, 'river', r);
  else if (q < .5) lay(lines, 'road', r);
  return ground.map((g, i) => ({ ground: g, line: lines[i] }));
}

export const FIRST_TILE: Tile = (['meadow', 'meadow', 'forest', 'forest', 'meadow', 'field'] as const)
  .map((ground, i) => ({ ground, line: i === 0 || i === 3 ? 'river' : null }));

export const randomSeed = () => Math.floor(rng(Date.now())() * 1e9);
