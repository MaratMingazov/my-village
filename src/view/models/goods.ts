// Things that lie in the camp, made as finely as the tents. The shapes are in view/soft.ts, the wood is painted in view/finish.ts
import { rng } from '../../game/random';
import { P, snow, type Part } from './parts';

const TIMBER = '#8f5b45', ROPE = '#b59a6c';
export const CORD = '#c9b48a';

export const rope = (x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, thick = .009): Part => {
  const dx = x2 - x1, dy = y2 - y1, dz = z2 - z1, flat = Math.hypot(dx, dz);
  return P('cyl', (x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2, thick, Math.hypot(flat, dy), thick, ROPE, { r: Math.atan2(dx, dz), rx: Math.atan2(flat, dy) });
};
// a pole from a to b
export const timber = (a: number[], b: number[], thick: number, c = TIMBER): Part => ({ ...rope(a[0], a[1], a[2], b[0], b[1], b[2], thick), geo: 'timber', c, skin: 'timber' });
// a soft shadow on the ground under something
export const shade = (wide: number, long: number): Part => P('square', 0, .024, 0, wide, 1, long, '#2b2417', { anim: 'shade', glow: 1, noShadow: 1 });

// Logs with bark, thick and thin ones, as in doc/logs.jpg. Three lie on the ground, the others between them
export const logs = (): Part[] => {
  interface Log { x: number; y: number; r: number }
  const BARK = ['#7d6555', '#735a4a', '#86705f'];
  const onTop = (a: Log, b: Log, r: number): Log => { // it touches both
    const dx = b.x - a.x, dy = b.y - a.y, far = Math.hypot(dx, dy), p = a.r + r, q = b.r + r, along = (p * p - q * q + far * far) / 2 / far, up = Math.sqrt(p * p - along * along);
    return { x: a.x + (dx * along - dy * up) / far, y: a.y + (dy * along + dx * up) / far, r };
  };
  const next = (a: Log, r: number): Log => ({ x: a.x + 2 * Math.sqrt(a.r * r) + .004, y: r, r });
  const first = { x: -.135, y: .066, r: .066 }, second = next(first, .074), third = next(second, .056), left = onTop(first, second, .057), right = onTop(second, third, .062);
  return [
    shade(.3, .4),
    ...[first, second, third, left, right].flatMap(({ x, y, r }, i) => {
      const long = [.6, .56, .58, .57, .54][i], z = [0, .025, -.02, -.02, .03][i], way = { rx: i % 2 ? -Math.PI / 2 : Math.PI / 2, r: [.02, 0, -.03, .015, -.02][i] };
      return [P('log', x, y, z, r, long, r, BARK[i % 3], { ...way, skin: 'bark' }), ...i > 2 || i === 0 ? [snow('logsnow', x, y, z, r, long, r, { ...way, rx: Math.PI / 2, skin: 'felt' })] : []];
    }),
  ];
};

// Sawn boards, tied up with two ropes, as in doc/timber.jpg. They lie on two beams, so that they stay dry
export const timbers = (): Part[] => {
  const r = rng(5), WIDE = .064, THICK = .034, across = 5, rows = 5, long = .64, low = .038, w = across * (WIDE + .002), top = low + rows * (THICK + .002), PINE = '#efc88a', at = (across - 1) / 2;
  return [
    shade(w / 2 + .12, long / 2 + .12),
    ...[-1, 1].map(s => P('box', 0, .018, s * .2, .045, .04, w + .05, '#b98a52', { r: Math.PI / 2, skin: 'sawn' })),
    ...Array.from({ length: rows * across }, (_, i) => {
      const row = Math.floor(i / across), loose = row < rows - 1 ? .006 : .002; // the sides are a bit uneven, the top is not
      return P('box', (i % across - at) * (WIDE + .002) + (r() - .5) * loose, low + THICK / 2 + row * (THICK + .002), (r() - .5) * .03, WIDE - r() * .002, THICK, long - r() * .02, PINE, { skin: 'sawn' });
    }),
    ...[-.19, .19].flatMap(z => {
      const side = w / 2 + .006, up = top + .004, THIN = .0085;
      return [timber([-side, up, z], [side, up, z], THIN, CORD), ...[-1, 1].map(s => timber([s * side, low - .01, z], [s * side, up, z], THIN, CORD)), P('ring', .05, up + .004, z, .017, .022, .014, CORD, { r: .4 }), P('ring', .08, up + .004, z + .006, .015, .022, .012, CORD, { r: -.5 }), timber([.065, up + .004, z], [.1, up, z + .05], .006, CORD), timber([.065, up + .004, z], [.055, up, z + .055], .006, CORD)].map(part => ({ ...part, skin: 'felt' as const }));
    }),
    snow('flatsnow', 0, top, 0, w + .02, .045, long, { skin: 'felt' }),
  ];
};
