// The hexagonal grid. A place is q, r (axial coordinates). Side d of a tile looks at d * 60 degrees, clockwise seen from above.
export interface Place { q: number; r: number }

export const SIDES = [0, 1, 2, 3, 4, 5] as const;
const STEPS = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]] as const;

export const neighbour = ({ q, r }: Place, side: number): Place => ({ q: q + STEPS[side][0], r: r + STEPS[side][1] });
export const opposite = (side: number) => (side + 3) % 6;
export const keyOf = ({ q, r }: Place) => `${q},${r}`;

export const SIZE = 2; // from the center of a tile to its corner
export const INNER = SIZE * Math.sqrt(3) / 2; // from the center to the middle of a side

export const toWorld = ({ q, r }: Place) => ({ x: INNER * 2 * (q + r / 2), z: SIZE * 1.5 * r });
export function fromWorld(x: number, z: number): Place {
  const r = z / (SIZE * 1.5), q = x / (INNER * 2) - r / 2, s = -q - r;
  let rq = Math.round(q), rr = Math.round(r);
  const rs = Math.round(s), dq = Math.abs(rq - q), dr = Math.abs(rr - r), ds = Math.abs(rs - s);
  if (dq > dr && dq > ds) rq = -rr - rs;
  else if (dr > ds) rr = -rq - rs;
  return { q: rq + 0, r: rr + 0 }; // + 0 turns -0 into 0
}
