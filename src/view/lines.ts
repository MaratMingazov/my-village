// Where rivers and roads run on a tile. ground.ts draws them by the same formulas on the graphics card.
import { INNER } from '../game/hex';
import type { Line, Tile } from '../game/tiles';

export const END: Record<Line, number> = { river: .3, road: .7 }; // a line that ends stops so far from the center
export const POND = .85;
export const ROAD = .2, RIVER = .4; // half of the width

export const angleOf = (side: number) => side * Math.PI / 3;
// the two sides a line joins; -1: none
export function endsOf(tile: Tile, line: Line): [number, number] {
  const [a = -1, b = -1] = tile.flatMap((s, i) => s.line === line ? [i] : []);
  return [a, b];
}

function toPath(x: number, z: number, [a, b]: [number, number], end: number): number {
  if (a < 0) return 9;
  const dx = Math.cos(angleOf(a)), dz = Math.sin(angleOf(a));
  if (b < 0) { const t = Math.max(end, x * dx + z * dz); return Math.hypot(x - dx * t, z - dz * t); }
  const k = (b - a + 6) % 6;
  if (k === 3) return Math.abs(dx * z - dz * x);
  const m = angleOf(k < 3 ? a + 1 : a - 1), far = 2 * INNER; // an arc that crosses both sides at a right angle
  return Math.abs(Math.hypot(x - Math.cos(m) * far, z - Math.sin(m) * far) - INNER * Math.sqrt(3));
}
// from a point of the tile to the middle of the line. The water of a pond counts as river
export function distanceTo(line: Line, tile: Tile, x: number, z: number): number {
  const ends = endsOf(tile, line), d = toPath(x, z, ends, END[line]);
  return line === 'river' && ends[0] >= 0 && ends[1] < 0 ? Math.min(d, Math.hypot(x, z) - POND + RIVER) : d;
}
