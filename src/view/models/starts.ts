// What may stand in the middle of the island at the beginning: the first home and the store of everything, only in the gallery. The front looks along +z.
import { P, snow, type Part } from './parts';
import { arch, barrel, BEAM, boards, bush, campfire, chimney, crate, door, flag, HONEY, lantern, logs, LOGS, move, pile, pot, QUARTER, roof, sack, slope, STONE, volume, WHITE, windowOn, yard } from './town';

const CANVAS = '#f4e7cb', STRIPE = '#d9705a', ROPE = '#b59a6c';

// a tent whose ridge goes along z, open at the front
const tent = (w: number, h: number, d: number): Part[] => [
  P('gable', 0, 0, 0, w, h, d, CANVAS), snow('gable', 0, h * .42, 0, w * .62, h * .62, d * 1.02), ...[-.36, -.12, .12, .36].map(at => P('gable', 0, 0, at * d, w * 1.015, h * 1.012, d * .11, STRIPE)),
  P('gable', 0, 0, d / 2, w * .5, h * .8, .03, '#4a3a33'), ...[-1, 1].map(s => P('blade', s * w * .22, h * .3, d / 2 + .03, .07, h * .6, .04, CANVAS, { tilt: s * .32 })),
  ...[-1, 1].map(s => P('cyl', 0, h * .53, s * (d / 2 + .03), .022, h * 1.1, .022, BEAM)),
];
const rope = (x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, thick = .009): Part => {
  const dx = x2 - x1, dy = y2 - y1, dz = z2 - z1, flat = Math.hypot(dx, dz);
  return P('cyl', (x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2, thick, Math.hypot(flat, dy), thick, ROPE, { r: Math.atan2(dx, dz), rx: Math.atan2(flat, dy) });
};

const camp = (): Part[] => [
  ...move(tent(1.15, .98, 1.05), -.3, 0, -.22, .16), ...campfire(.62, .62), ...flag(.42, 0, -.62, 1.15),
  ...boards(.86, -.12, 4, .1), ...crate(.52, 0, -.2, .22, .2), ...crate(.53, .22, -.2, .16, .5), ...barrel(-.98, .3), ...sack(-.86, 0, .56), ...sack(-1.04, 0, .52), ...move(pile(0, 0, 3, 2, .6), .62, 0, -.82, .3),
];

const balloon = (): Part[] => {
  const x = -.1, z = -.3, y = 2.02, R = .74;
  const corners = [-1, 1].flatMap(a => [-1, 1].map(b => [a, b]));
  return [
    ...Array.from({ length: 12 }, (_, i) => P('gore', x, y, z, R, R * 1.12, R, i % 2 ? STRIPE : CANVAS, { r: i * Math.PI / 6 })), snow('ball', x, y + .3, z, R * .86, R * .9, R * .86),
    P('cyl', x, y - R * 1.08, z, .2, .16, .2, STRIPE, { rx: Math.PI }), P('cyl', x, y + R * 1.12, z, .09, .05, .09, '#e9c46a'),
    P('box', x, .21, z, .5, .4, .5, '#c0915a', { skin: 'planks' }), P('box', x, .43, z, .56, .06, .56, BEAM), P('box', x, .435, z, .44, .06, .44, '#4a3a33'), P('box', x, .03, z, .54, .06, .54, BEAM),
    ...corners.map(([a, b]) => rope(x + a * .25, .44, z + b * .25, x + a * .14, y - R * 1.02, z + b * .14, .011)), ...corners.map(([a, b]) => rope(x + a * .5, y - .25, z + b * .45, x + a * .92, .02, z + b * .78)), ...corners.map(([a, b]) => P('cone', x + a * .92, .05, z + b * .78, .03, .1, .03, BEAM)),
    ...[-1, 1].flatMap(a => [sack(x + a * .32, .02, z + .1), sack(x + a * .32, .02, z - .12)]).flat(), ...move(tent(.56, .52, .6), -.78, 0, .36, .35),
    ...campfire(.36, .55), ...crate(.6, 0, -.1, .22, .1), ...crate(.84, 0, -.02, .18, .5), ...crate(.62, .22, -.1, .15, .6), ...barrel(.62, -.42), ...boards(.86, .42, 3, .25),
  ];
};

// a log house with a deep porch, where the store lies in the dry
const storehouse = (): Part[] => {
  const w = 1.16, h = .74, back = .62, porch = .5, d = back + porch, z = -.32, front = z + back / 2, eave = front + porch, rise = .58, middle = z + porch / 2;
  return [
    P('box', 0, .05, middle, w + .16, .1, d + .14, WHITE, { skin: 'stone' }), P('box', 0, .1, front + porch / 2, w + .06, .03, porch, HONEY, { skin: 'planks' }), P('box', 0, .1 + h / 2 - .05, z, w, h - .05, back, LOGS[2]), ...move(logs(w, back, 5, .1), 0, 0, z),
    P('gable', 0, h, middle, w + .04, rise, d - .06, HONEY, { skin: 'boards' }), ...move(roof(w + .06, h, d, rise), 0, 0, middle),
    ...[-1, 1].flatMap(s => [P('box', s * (w / 2 - .02), h / 2 + .05, eave - .05, .075, h - .08, .075, BEAM), P('box', s * (w / 2 - .13), h - .1, eave - .05, .045, .28, .045, BEAM, { tilt: -s * .8 })]), P('box', 0, h - .01, eave - .05, w + .04, .07, .08, BEAM),
    // a beam to pull things up into the loft
    P('box', 0, h + rise - .14, eave + .13, .05, .05, .3, BEAM), rope(0, h + rise - .16, eave + .25, 0, h + .12, eave + .25), ...crate(0, h - .05, eave + .25, .15), ...arch(0, eave - .015, .2, .16, STONE, '#4a3a33').map(p => ({ ...p, y: p.y + h + .06 })),
    ...move(door(0, front + .06), 0, .08, 0), ...lantern(.2, .56, front + .06),
    ...move(pile(-.38, 0, 3, 4, .34), 0, .11, front + .27), ...crate(.36, .11, front + .2, .22), ...crate(.37, .33, front + .2, .16, .4), ...sack(.32, .11, front + .42), ...sack(.48, .11, front + .42),
    ...boards(.92, .1, 5), ...barrel(-.86, .34), ...barrel(-.88, .1), ...chimney(-.32, .85, z - .1, .6), ...campfire(.78, .78),
  ];
};

// a house of two floors, a long open shed for the store leans on it
const farm = (): Part[] => {
  const w = .84, d = .86, low = .5, high = .42, x = -.36, z = -.2, front = z + d / 2, W = w + .1, D = d + .1, face = z + D / 2, top = low + high, edge = x + w / 2, shed = .74;
  const frame = (width: number, at: number): Part[] => [...[-1, 0, 1].map(i => P('box', i * (width / 2 - .025), low + high / 2, at, .05, high, .03, BEAM)), ...[low + .025, top].map(y => P('box', 0, y, at, width, .05, .035, BEAM))];
  return [
    P('box', x, low / 2, z, w, low, d, WHITE, { skin: 'stone' }), ...move(volume(W, high, D, .6, '#f6eeda', 'stone', HONEY, 'boards'), x, low, z),
    ...[[W, D], [D, W], [W, D], [D, W]].flatMap(([width, deep], n) => move(frame(width, deep / 2 + .005), x, 0, z, n * QUARTER)),
    ...door(x - .14, front + .015), ...windowOn(x + .22, .28, front + .01, .13), ...[-.2, .2].flatMap(dx => windowOn(x + dx, low + .25, face + .01, .13)), ...windowOn(x, top + .24, face + .01, .11), ...[-.2, .2].flatMap(dz => move(windowOn(dz, low + .25, W / 2 + .01, .13), x, 0, z, -QUARTER)),
    ...move(slope(1, shed, .74, .3, d - .1), edge, 0, z), P('box', edge + shed / 2, .22, z - d / 2 + .08, shed, .44, .04, HONEY, { skin: 'planks' }), P('box', edge + shed / 2, .015, z, shed, .03, d - .1, HONEY, { skin: 'planks' }),
    ...[0, 1].flatMap(i => [-1, 1].map(s => P('box', edge + shed * (i ? .94 : .48), i ? .22 : .29, z + s * (d / 2 - .09), .055, i ? .44 : .56, .055, BEAM))), P('box', edge + shed * .94, .43, z, .06, .05, d - .08, BEAM),
    ...pile(edge + .18, z + .05, 3, 4, .7), ...crate(edge + .52, .03, z + .24, .22), ...crate(edge + .52, .03, z - .04, .22), ...boards(.62, .68, 4, QUARTER), ...barrel(.98, .36), ...sack(.2, 0, .48), ...sack(.32, 0, .56),
    ...chimney(x - .24, top + .12, z - .2, .62), ...pot(x + .1, front + .14), ...lantern(x + .06, .44, front + .01), ...bush(-.98, .3, .14), ...campfire(-.84, .72),
  ];
};

// a small hall of white stone with a bell tower: it can grow into a town hall
const hall = (): Part[] => {
  const w = .86, d = .84, h = .86, x = -.14, z = -.24, front = z + d / 2, edge = x + w / 2, tx = x - w / 2 - .02, tz = front - .14;
  return [
    ...move(volume(w, h, d, .56, WHITE, 'stone'), x, 0, z), ...door(x + .06, front + .015), ...windowOn(x + .06, .78, front + .01, .16), ...windowOn(x + .06, 1.12, front + .01, .11), ...windowOn(x + .31, .42, front + .01, .12),
    P('cyl', tx, .78, tz, .2, 1.56, .2, WHITE), P('cyl', tx, 1.52, tz, .2, .05, .2, STONE), ...Array.from({ length: 6 }, (_, i) => P('box', tx + Math.cos(i * 1.047) * .14, 1.65, tz + Math.sin(i * 1.047) * .14, .035, .22, .035, WHITE)), P('ball', tx, 1.66, tz, .075, .08, .075, '#e0b04c'),
    P('cyl', tx, 1.76, tz, .22, .035, .22, '#6e3b30'), P('cone', tx, 1.97, tz, .23, .4, .23, '#dd7440'), snow('cone', tx, 2.02, tz, .19, .34, .19), P('ball', tx, 2.18, tz, .03, .045, .03, '#e9c46a'), ...windowOn(tx, .62, tz + .19, .09), ...windowOn(tx, 1.1, tz + .18, .09),
    // the store under a lower roof, with a wide arch
    P('box', edge + .29, .24, z, .58, .48, d - .06, WHITE, { skin: 'stone' }), P('gable', edge, .48, z, 1.16, .3, d - .06, WHITE, { skin: 'stone' }), ...move(slope(1, .58, .8, .3, d - .06, .07), edge, 0, z),
    ...arch(edge + .3, front - .015, .38, .24, STONE, '#4a3a33'), ...pile(edge + .24, front - .02, 2, 3, .2), ...sack(edge + .42, 0, front + .06),
    ...boards(.94, .5, 4, .1), ...crate(.56, 0, .56, .2, .3), ...barrel(.5, .32), ...chimney(x + .22, .98, z - .2, .52), ...pot(x - .16, front + .13), ...flag(-.98, 0, -.4, 1.1), ...lantern(x + .24, .62, front + .01), ...campfire(-.86, .66),
  ];
};

export const STARTS: Record<string, Part[]> = Object.fromEntries(Object.entries({ 'tent camp': camp, 'balloon that has landed': balloon, 'log storehouse': storehouse, 'house with a shed': farm, 'little hall': hall }).map(([name, build]) => [name, [...yard(1.3), ...build()]]));
