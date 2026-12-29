// Pieces of houses like in an old town by the sea: wood, orange roof tiles, white stone, small square windows. And what lies around them.
import { P, snow, type Part } from './parts';
import type { Skin } from '../skins';

export const ROOF = '#dd7440', RIM = '#6e3b30', WHITE = '#f1ebdc', STONE = '#c9c1b2', FRAME = '#fbf6ea', GLASS = '#5f7f8b', BEAM = '#7a5138', DOOR = '#80523a', IRON = '#4b4a4d';
export const HONEY = '#cf9c63', LOGS = ['#bd8c5c', '#c99a68', '#b38252'], END = '#e6c79a', QUARTER = Math.PI / 2;

// moves parts and turns them around y
export const move = (parts: Part[], x: number, y: number, z: number, r = 0): Part[] => {
  const c = Math.cos(r), s = Math.sin(r);
  return parts.map(p => ({ ...p, x: x + p.x * c + p.z * s, y: y + p.y, z: z - p.x * s + p.z * c, r: (p.r ?? 0) + r }));
};

// One side of a roof that begins at the top (0, y) and goes down to side * w. A dark edge looks out under the tiles
export function slope(side: number, w: number, y: number, rise: number, d: number, over = .08): Part[] {
  const a = Math.atan2(rise, w), len = Math.hypot(w, rise) + over;
  const slab = (l: number, up: number, thick: number, deep: number, c: string, o: Partial<Part>) => P('box', side * (Math.cos(a) * l / 2 + Math.sin(a) * up), y - Math.sin(a) * l / 2 + Math.cos(a) * up, 0, l, thick, deep, c, { tilt: -side * a, ...o });
  return [slab(len + .02, .015, .035, d + over * 2 + .03, RIM, {}), slab(len, .055, .05, d + over * 2, ROOF, { skin: 'tiles' }), slab(len * .88, .09, .05, d + over * 2 - .03, '#f1f7fc', { snow: 1 })];
}
export const roof = (w: number, h: number, d: number, rise: number): Part[] => [
  ...[-1, 1].flatMap(side => slope(side, w / 2, h + rise, rise, d)),
  P('cyl', 0, h + rise + .075, 0, .045, d + .18, .045, '#c9612f', { rx: QUARTER }), snow('cyl', 0, h + rise + .1, 0, .06, d + .15, .06, { rx: QUARTER }),
];
// walls with a roof on them, the ridge goes along z
export const volume = (w: number, h: number, d: number, rise: number, wall: string, skin: Skin, gable = wall, gableSkin = skin): Part[] => [
  P('box', 0, h / 2, 0, w, h, d, wall, { skin }), P('gable', 0, h, 0, w, rise, d, gable, { skin: gableSkin }), ...roof(w, h, d, rise),
];

// what is on a wall that looks along +z
export const windowOn = (x: number, y: number, z: number, size = .15): Part[] => [
  P('box', x, y, z, size + .06, size + .06, .03, FRAME), P('box', x, y, z + .008, size, size, .03, GLASS),
  P('box', x, y, z + .014, .016, size, .03, FRAME), P('box', x, y, z + .014, size, .016, .03, FRAME), P('box', x, y - size / 2 - .04, z + .02, size + .1, .025, .06, STONE),
];
export const disc = (x: number, y: number, z: number, radius: number, c: string) => P('cyl', x, y, z, radius, .03, radius, c, { rx: QUARTER });
export const arch = (x: number, z: number, w: number, h: number, frame: string, inside: string): Part[] => [
  P('box', x, h / 2, z, w + .1, h, .03, frame), disc(x, h, z, w / 2 + .05, frame), P('box', x, h / 2, z + .012, w, h, .03, inside), disc(x, h, z + .012, w / 2, inside),
];
export const door = (x: number, z: number, frame = STONE): Part[] => [
  ...arch(x, z, .24, .36, frame, DOOR), P('box', x, .24, z + .02, .012, .46, .03, BEAM), P('ball', x + .07, .24, z + .045, .018, .018, .018, IRON), P('box', x, .025, z + .1, .4, .05, .18, STONE),
];
export const lantern = (x: number, y: number, z: number): Part[] => [P('box', x, y + .06, z + .04, .015, .015, .09, IRON), P('box', x, y, z + .08, .045, .065, .045, '#f5dc93', { glow: 1 }), P('box', x, y + .04, z + .08, .06, .015, .06, IRON)];
export const chimney = (x: number, y: number, z: number, high: number): Part[] => [P('box', x, y + high / 2, z, .15, high, .15, WHITE, { skin: 'stone' }), P('box', x, y + high, z, .19, .04, .19, ROOF)];
export const bush = (x: number, z: number, size: number): Part[] => [P('ball', x, size * .85, z, size, size, size, '#7fae5c', { kind: 'bush' })];
export const pot = (x: number, z: number): Part[] => [P('cyl', x, .06, z, .06, .12, .06, '#b9653f'), P('ball', x, .18, z, .095, .1, .095, '#7fae5c', { kind: 'bush' })];
export const yard = (size = 1): Part[] => [P('cyl', 0, .008, 0, size, .016, size, '#a99c5a'), snow('cyl', 0, .012, 0, size * .99, .02, size * .99)];
export const block = (x: number, z: number): Part[] => [P('cyl', x, .08, z, .11, .16, .11, BEAM), P('cyl', x, .163, z, .092, .012, .092, END), P('cyl', x - .09, .3, z, .014, .3, .014, '#a98461', { tilt: .6 }), P('box', x, .19, z, .1, .07, .025, '#8d99a3', { tilt: .6 })];
// split logs in a heap, their ends look along +z
export const pile = (x: number, z: number, wide: number, rows: number, long: number): Part[] => Array.from({ length: rows }, (_, row) => Array.from({ length: wide - row % 2 }, (_, i) => {
  const at = x + (i - (wide - row % 2 - 1) / 2) * .098, y = .05 + row * .086;
  return [P('cyl', at, y, z, .048, long, .048, LOGS[(i + row) % 3], { rx: QUARTER }), P('cyl', at, y, z + long / 2, .037, .012, .037, END, { rx: QUARTER })];
}).flat()).flat();

// walls of round logs that lie on each other and cross in the corners
export function logs(w: number, d: number, layers: number, y0: number): Part[] {
  const R = .064, one = (long: number, c: string) => [P('cyl', 0, 0, 0, R, long + .2, R, c, { tilt: QUARTER }), ...[-1, 1].map(e => P('cyl', e * (long / 2 + .1), 0, 0, R * .8, .014, R * .8, END, { tilt: QUARTER }))];
  return Array.from({ length: layers }, (_, i) => {
    const y = y0 + R * (1 + i * 1.85), c = LOGS[i % 3];
    return [-1, 1].flatMap(s => [...move(one(w, c), 0, y, s * d / 2), ...move(one(d, c), s * w / 2, y + R * .5, 0).map(p => p.y === y + R * .5 ? { ...p, x: s * w / 2, z: p.x - s * w / 2, tilt: undefined, rx: QUARTER } : p)]);
  }).flat();
}

// what people have in store
export const crate = (x: number, y: number, z: number, size = .2, r = 0): Part[] => move([
  P('box', 0, size / 2, 0, size, size, size, '#c9a06c', { skin: 'planks' }), ...[-1, 1].flatMap(s => [P('box', s * size * .46, size / 2, 0, size * .14, size + .012, size + .016, '#a1754c'), P('box', 0, size / 2 + s * size * .45, 0, size + .014, size * .13, size + .014, '#a1754c')]),
], x, y, z, r);
export const barrel = (x: number, z: number): Part[] => [P('cyl', x, .07, z, .1, .14, .1, '#a5713f', { rx: Math.PI }), P('cyl', x, .21, z, .1, .14, .1, '#a5713f'), ...[.05, .23].map(y => P('cyl', x, y, z, .1, .022, .1, IRON)), P('cyl', x, .285, z, .075, .012, .075, '#c9a06c')];
export const sack = (x: number, y: number, z: number): Part[] => [P('ball', x, y + .085, z, .1, .1, .09, '#e0cfa6'), P('cone', x, y + .2, z, .045, .08, .045, '#d0bb8c', { rx: Math.PI }), P('cyl', x, y + .165, z, .028, .02, .028, '#8a6548')];
// sawn boards, crosswise so that they dry
export const boards = (x: number, z: number, rows: number, r = 0): Part[] => move(Array.from({ length: rows }, (_, row) => [
  ...[-1, 0, 1].map(i => P('box', i * .105, .05 + row * .062, 0, .095, .035, .62, ['#dcb27a', '#d2a56b', '#e3bd88'][(i + row + 4) % 3])), ...[-1, 1].map(s => P('box', 0, .018 + row * .062, s * .2, .32, .03, .04, '#a1754c')),
]).flat(), x, 0, z, r);
export const campfire = (x: number, z: number): Part[] => [
  ...Array.from({ length: 7 }, (_, i) => P('gem', x + Math.cos(i * .9) * .16, .03, z + Math.sin(i * .9) * .16, .05, .04, .05, '#a59c90')), ...[0, 1, 2].map(i => P('box', x, .05, z, .22, .04, .04, BEAM, { r: i * 1.05 })),
  ...[[0, 0, .085, .34], [.05, .03, .055, .24], [-.055, .02, .055, .22], [.005, -.05, .055, .26]].map(([dx, dz, wide, high], i) => P('flame', x + dx, .05, z + dz, wide, high, wide, '#ffffff', { glow: 1, anim: 'flame', p: i * .27 })),
  ...[0, .3, .55, .8].map(p => P('gem', x, .22, z, .012, .012, .012, '#ffc861', { glow: 1, anim: 'spark', p })), ...[0, .17, .33, .5, .67, .83].map(p => P('ball', x, .36, z, .085, .085, .085, '#efebe4', { anim: 'smoke', p, noShadow: 1 })),
  P('disc', x, .03, z, 1.5, 1, 1.5, '#ff9a3c', { glow: 1, anim: 'halo' }),
];
export const flag = (x: number, y: number, z: number, high: number, c = '#d9604a'): Part[] => [P('cyl', x, y + high / 2, z, .016, high, .016, BEAM), P('ball', x, y + high, z, .026, .026, .026, '#e9c46a'), P('cloth', x + .012, y + high - .13, z, .36, .2, .36, c, { anim: 'flag', noShadow: 1 })];
