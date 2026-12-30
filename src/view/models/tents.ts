// Tents to choose from for the camp, only in the gallery: thick canvas, smooth poles, soft shadows. The shapes are in view/soft.ts. The front looks along +z.
import { rng } from '../../game/random';
import { BOARDS, CAMP, PILE, rope, TENT } from './camp';
import { P, type Part } from './parts';
import { move } from './town';

const TIMBER = '#8f5b45', CORD = '#c9b48a', IRON = '#55565c';

// a pole from a to b
const timber = (a: number[], b: number[], thick: number, c = TIMBER): Part => ({ ...rope(a[0], a[1], a[2], b[0], b[1], b[2], thick), geo: 'timber', c, skin: 'timber' });
// a pole from the ground at x, z to where it is tied, and a bit further. h: how high that is
const leg = (x: number, z: number, dx: number, h: number, dz: number, thick = .04): Part => {
  const tied = [dx, h + .035, dz], way = [tied[0] - x, tied[1], tied[2] - z], more = .15 / Math.hypot(...way);
  return timber([x, -.02, z], tied.map((t, i) => t + way[i] * more), thick);
};
const cord = (x: number, y: number, z: number, wide: number, turns = 3): Part[] => Array.from({ length: turns }, (_, i) => P('ring', x, y + i * .028, z, wide - i * .003, .06, wide * .94, CORD, { skin: 'felt', r: i }));
const peg = (x: number, z: number, s: number): Part[] => [timber([x, -.02, z], [x + s * .015, .09, z], .028), timber([x + s * .012, .085, z], [x + s * .024, .15, z], .025)];
// a mattress with a blanket and a pillow, the head is at the back
const bed = (x: number, z: number, blanket: string): Part[] => [P('rbox', x, .06, z, .26, .1, .68, '#d8c9a4', { skin: 'felt' }), P('rbox', x, .085, z + .1, .285, .1, .47, blanket, { skin: 'felt' }), P('rbox', x, .125, z - .25, .2, .08, .13, '#f6f0e0', { skin: 'felt' })];
const shade = (wide: number, long: number): Part => P('square', 0, .024, 0, wide, 1, long, '#2b2417', { anim: 'shade', glow: 1, noShadow: 1 });

// Three strong poles at each end, a big sheet over a small tent. As in doc/tent.jpg
const heavy = (): Part[] => {
  const h = .92, d = 1.14, end = d / 2, wide = .58, edge = .2, side = .37, long = .98, CLOTH = '#d3c69c', BELOW = '#bfb086';
  return [
    shade(side + .24, long / 2 + .2),
    ...[0, Math.PI].flatMap(r => [P('sheet', 0, edge, 0, wide, h - edge, d, CLOTH, { skin: 'felt', r }), P('sheetsnow', 0, edge, 0, wide, h - edge, d, '#f1f7fc', { snow: 1, skin: 'felt', r })]),
    P('inner', 0, 0, 0, side, h - .07, long, BELOW, { skin: 'felt' }), P('frontL', 0, 0, long / 2 - .01, side, h - .08, 1, BELOW, { skin: 'felt' }), P('frontR', 0, 0, long / 2 - .01, side, h - .08, 1, BELOW, { skin: 'felt' }),
    ...(['behindL', 'behindR'] as const).map(geo => P(geo, 0, 0, -long / 2 + .01, side, h - .08, 1, BELOW, { skin: 'felt', r: Math.PI })),
    timber([0, h - .03, -end - .09], [0, h - .03, end + .09], .026),
    ...[-1, 1].flatMap(e => [leg(-.54, e * (end + .1), .035, h, e * (end + .05)), leg(.54, e * (end + .1), -.035, h, e * (end + .05)), leg(-e * .2, e * (end + .32), 0, h, e * (end + .085)), ...cord(0, h + .01, e * (end + .065), .066)]),
    ...[-1, 1].flatMap(s => [-1, 0, 1].flatMap(at => { const z = at * end * .95; return [...peg(s * (wide + .16), z, s), rope(s * (wide + .01), edge + .015, at * end * .97, s * (wide + .15), .12, z, .009)]; })),
    ...bed(.12, .02, '#9c5146'),
  ];
};

// Loggers lived in such a tent for whole winters: walls, a roof that is tied to rails, and a stove with a pipe
const loggers = (): Part[] => {
  const h = .96, d = 1.12, end = d / 2, wide = .6, edge = .33, side = .49, long = 1, front = long / 2, CLOTH = '#e2d6b4', BELOW = '#d3c6a0', rail = .66, high = .38;
  const stove = { x: .2, z: .08 }, pipe = .035;
  return [
    shade(side + .2, front + .2),
    ...[0, Math.PI].flatMap(r => [P('roof', 0, edge, 0, wide, h - edge, d, CLOTH, { skin: 'felt', r }), P('roofsnow', 0, edge, 0, wide, h - edge, d, '#f1f7fc', { snow: 1, skin: 'felt', r })]),
    P('cabin', 0, 0, 0, side, h - .06, long, BELOW, { skin: 'felt' }), ...(['doorL', 'doorR'] as const).map(geo => P(geo, 0, 0, front - .01, side, h - .07, 1, BELOW, { skin: 'felt' })), ...(['wallL', 'wallR'] as const).map(geo => P(geo, 0, 0, -front + .01, side, h - .07, 1, BELOW, { skin: 'felt', r: Math.PI })),
    // the frame
    timber([0, h - .02, -end - .2], [0, h - .02, end + .2], .028), ...[-1, 1].flatMap(e => { const z = e * (end + .07); return [leg(-.52, z, .02, h, z - e * .03, .032), leg(.52, z, -.02, h, z + e * .03, .032), ...cord(0, h - .01, z, .058)]; }),
    ...[-1, 1].flatMap(s => [
      timber([s * rail, high, -end - .14], [s * rail, high, end + .14], .022), ...[-1, 1].flatMap(e => [timber([s * rail, -.02, e * (end + .06)], [s * rail, high + .07, e * (end + .06)], .026), ...cord(s * rail, high - .015, e * (end + .06), .04, 2)]),
      ...[-1, -.333, .333, 1].map(at => rope(s * (wide - .01), edge + .02, at * end * .96, s * rail, high, at * end * .96, .009)),
    ]),
    // the stove
    P('rbox', stove.x, .2, stove.z, .22, .22, .32, IRON, { skin: 'iron' }), P('rbox', stove.x, .32, stove.z, .25, .03, .35, IRON, { skin: 'iron' }), ...[-1, 1].flatMap(a => [-1, 1].map(b => P('cyl', stove.x + a * .08, .05, stove.z + b * .12, .014, .1, .014, IRON))),
    P('rbox', stove.x, .2, stove.z + .162, .13, .12, .02, '#3d3e44', { skin: 'iron' }), P('box', stove.x, .185, stove.z + .172, .08, .04, .01, '#ff9d42', { glow: 1 }),
    P('timber', stove.x, .8, stove.z - .1, pipe, 1, pipe, IRON, { skin: 'iron' }), P('ring', stove.x, .69, stove.z - .1, (pipe + .01) * 1.35, .07, pipe + .01, '#3d3e44', { skin: 'iron', tilt: -.76 }), P('ring', stove.x, 1.05, stove.z - .1, pipe + .006, .04, pipe + .006, '#3d3e44', { skin: 'iron' }), P('cone', stove.x, 1.36, stove.z - .1, .08, .07, .08, '#3d3e44', { skin: 'iron' }),
    ...[0, .2, .4, .6, .8].map(p => P('ball', stove.x, 1.38, stove.z - .1, .07, .07, .07, '#efebe4', { anim: 'smoke', p, noShadow: 1 })),
    ...bed(-.24, -.02, '#9c5146'), P('timber', -.24, .2, .2, .07, .3, .07, '#8a8c5e', { skin: 'felt', tilt: Math.PI / 2 }), ...[-1, 1].map(s => P('ring', -.24 + s * .08, .2, .2, .072, .04, .072, '#6b4a35', { skin: 'felt', tilt: Math.PI / 2 })),
  ];
};

// Logs with bark, thick and thin ones, as in doc/logs.jpg. Three lie on the ground, the others between them
const logs = (): Part[] => {
  interface Log { x: number; y: number; r: number }
  const BARK = ['#7d6555', '#735a4a', '#86705f'];
  const onTop = (a: Log, b: Log, r: number): Log => { // it touches both
    const dx = b.x - a.x, dy = b.y - a.y, far = Math.hypot(dx, dy), p = a.r + r, q = b.r + r, along = (p * p - q * q + far * far) / 2 / far, up = Math.sqrt(p * p - along * along);
    return { x: a.x + (dx * along - dy * up) / far, y: a.y + (dy * along + dx * up) / far, r };
  };
  const next = (a: Log, r: number): Log => ({ x: a.x + 2 * Math.sqrt(a.r * r) + .004, y: r, r });
  const first = { x: -.135, y: .066, r: .066 }, second = next(first, .074), third = next(second, .056), left = onTop(first, second, .057), right = onTop(second, third, .062);
  return [
    P('square', 0, .024, 0, .3, 1, .4, '#2b2417', { anim: 'shade', glow: 1, noShadow: 1 }),
    ...[first, second, third, left, right].flatMap(({ x, y, r }, i) => {
      const long = [.6, .56, .58, .57, .54][i], z = [0, .025, -.02, -.02, .03][i], way = { rx: i % 2 ? -Math.PI / 2 : Math.PI / 2, r: [.02, 0, -.03, .015, -.02][i] };
      return [P('log', x, y, z, r, long, r, BARK[i % 3], { ...way, skin: 'bark' }), ...i > 2 || i === 0 ? [P('logsnow', x, y, z, r, long, r, '#f1f7fc', { ...way, rx: Math.PI / 2, snow: 1, skin: 'felt' })] : []];
    }),
  ];
};

// Sawn boards, tied up with two ropes, as in doc/timber.jpg. They lie on two beams, so that they stay dry
const timbers = (): Part[] => {
  const r = rng(5), WIDE = .064, THICK = .034, across = 5, rows = 5, long = .64, low = .038, w = across * (WIDE + .002), top = low + rows * (THICK + .002), PINE = '#efc88a', at = (across - 1) / 2;
  return [
    P('square', 0, .024, 0, w / 2 + .12, 1, long / 2 + .12, '#2b2417', { anim: 'shade', glow: 1, noShadow: 1 }),
    ...[-1, 1].map(s => P('box', 0, .018, s * .2, .045, .04, w + .05, '#b98a52', { r: Math.PI / 2, skin: 'sawn' })),
    ...Array.from({ length: rows * across }, (_, i) => {
      const row = Math.floor(i / across), loose = row < rows - 1 ? .006 : .002; // the sides are a bit uneven, the top is not
      return P('box', (i % across - at) * (WIDE + .002) + (r() - .5) * loose, low + THICK / 2 + row * (THICK + .002), (r() - .5) * .03, WIDE - r() * .002, THICK, long - r() * .02, PINE, { skin: 'sawn' });
    }),
    ...[-.19, .19].flatMap(z => {
      const side = w / 2 + .006, up = top + .004, THIN = .0085;
      return [timber([-side, up, z], [side, up, z], THIN, CORD), ...[-1, 1].map(s => timber([s * side, low - .01, z], [s * side, up, z], THIN, CORD)), P('ring', .05, up + .004, z, .017, .022, .014, CORD, { r: .4 }), P('ring', .08, up + .004, z + .006, .015, .022, .012, CORD, { r: -.5 }), timber([.065, up + .004, z], [.1, up, z + .05], .006, CORD), timber([.065, up + .004, z], [.055, up, z + .055], .006, CORD)].map(part => ({ ...part, skin: 'felt' as const }));
    }),
    P('flatsnow', 0, top, 0, w + .02, .045, long, '#f1f7fc', { snow: 1, skin: 'felt' }),
  ];
};

// everything else around the tent stays as it is in the camp
const around = CAMP.filter(({ x, z }) => ![TENT, PILE, BOARDS].some(at => at.x === x && at.z === z)).flatMap(({ parts, x = 0, z = 0 }) => move(parts, x, 0, z)).concat(move(logs(), .68, 0, -.8, .85), move(timbers(), BOARDS.x, 0, BOARDS.z, .1));
export const TENTS: Record<string, Part[]> = Object.fromEntries(Object.entries({ 'sheet over strong poles': move(heavy(), 0, 0, 0, .14), 'loggers with a stove': move(loggers(), 0, 0, 0, .12) })
  .map(([name, tent]) => [name, [...around, ...move(tent, TENT.x, 0, TENT.z)]]));
