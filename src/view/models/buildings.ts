// Models of what people build and grow. The front of a building looks along +z.
import { P, smoke, snow, type Part } from './parts';

export const ROOF = ['#c4593f', '#cf6e48', '#b34d44', '#4f7b8c', '#d08a45'];
export const WALL = ['#f4e8d0', '#efdcbc', '#f8f0e0'];
export const ACCENT = ['#5f8f8c', '#6f8fb0', '#8a9a5b', '#a8683f']; // doors and shutters
export const LOGS = ['#c99a68', '#bd8c5c', '#d2a676'];
export const TENTS = [['#f6ead0', '#d9705a'], ['#f3e3c3', '#6f9fa8'], ['#e9b06c', '#fbf3e0'], ['#d9705a', '#fbf3e0']]; // canvas and stripes
export const MILL_CAPS = ['#b8583f', '#4f7b8c', '#c4703f'];
const GLASS = '#f5dc93', FRAME = '#fffaf0', STONE = '#a59c90', DOOR = '#6d4c3a';

// window in a wall that looks along (nx, nz)
export function windowAt(x: number, y: number, z: number, nx: number, nz: number, size = .1) {
  const pane = (s: number, out: number, color: string, o: Partial<Part> = {}) => P('box', x + nx * out, y, z + nz * out, nx ? .02 : s, s, nz ? .02 : s, color, o);
  return [pane(size + .05, .004, FRAME), pane(size, .012, GLASS, { glow: 1 })];
}
// walls up to the ridge and two sloping sides that hang over them; t: how thick the roof is
export function gabled(w: number, h: number, d: number, rise: number, wall: string, roof: string, t = .055) {
  const a = Math.atan2(rise, w / 2), len = Math.hypot(w / 2, rise) + .09;
  const slope = (side: number) => P('box', side * (Math.cos(a) * len / 2 + Math.sin(a) * t / 2), h + rise - Math.sin(a) * len / 2 + Math.cos(a) * t / 2, 0, len, t, d + .14, roof, { tilt: -side * a });
  // snow lies on the upper part of each side and over the ridge
  const cover = (side: number) => { const l = len * .86, up = t + .02; return snow('box', side * (Math.cos(a) * l / 2 + Math.sin(a) * up), h + rise - Math.sin(a) * l / 2 + Math.cos(a) * up, 0, l, .05, d + .1, { tilt: -side * a }); };
  return [cover(-1), cover(1), snow('box', 0, h + rise + t + .035, 0, .12, .07, d + .1), P('box', 0, h / 2, 0, w, h, d, wall), P('gable', 0, h, 0, w, rise, d, wall), slope(-1), slope(1), P('box', 0, h + rise + .045, 0, .07, .05, d + .16, roof)];
}

// ridge tent with stripes, an open entrance and a campfire
export function tent(canvas: string, stripe: string) {
  const w = .6, h = .46, d = .52, z = -.1;
  const logs = [0, 1, 2].map(i => P('box', .24, .03, .34, .17, .035, .035, '#7c5a42', { r: i * 1.05 }));
  return [
    P('gable', 0, 0, z, w, h, d, canvas), snow('gable', 0, h * .5, z, w * .56, h * .57, d * 1.03),
    ...[-.17, .17].map((dz: number) => P('gable', 0, 0, z + dz, w * 1.03, h * 1.03, .09, stripe)),
    P('gable', 0, 0, z + d / 2, w * .52, h * .78, .02, '#4f3d33'),
    ...[-1, 1].map((s: number) => P('box', 0, h * .98, z + s * d / 2, .03, .1, .03, '#8a6548')),
    ...logs, P('cone', .24, .11, .34, .055, .17, .055, '#ff9d42', { glow: 1 }), P('cone', .24, .09, .34, .03, .11, .03, '#ffe08a', { glow: 1 }),
  ];
}

// small log cabin
export function hut(logs: string, roof: string) {
  const w = .56, h = .3, d = .5;
  const seams = [.1, .2].map(y => P('box', 0, y, 0, w + .015, .018, d + .015, '#8a6548'));
  const corners = [-1, 1].flatMap((x: number) => [-1, 1].map((z: number) => P('box', x * w / 2, h / 2, z * d / 2, .06, h, .06, '#8a6548')));
  return [
    ...gabled(w, h, d, .27, logs, roof), ...seams, ...corners,
    P('box', -.1, .115, d / 2 + .01, .14, .23, .02, DOOR), ...windowAt(.13, .17, d / 2, 0, 1),
    ...windowAt(0, .17, -d / 2, 0, -1), ...windowAt(w / 2, .17, 0, 1, 0), ...windowAt(-w / 2, .17, 0, -1, 0),
  ];
}

// plastered house on a stone base: shutters, flowers, a chimney with smoke
export function house(h: number, wall: string, roof: string, accent: string) {
  const w = .62, d = .56, rise = .36, up = h - .15, chimney = h + rise + .02;
  const shutters = [-1, 1].flatMap((s: number) => [-1, 1].map(e => P('box', s * .17 + e * .085, up, d / 2 + .012, .035, .15, .02, accent)));
  const flowers = [-1, 1].flatMap((s: number) => [P('box', s * .17, up - .095, d / 2 + .03, .15, .035, .05, DOOR), ...[-.045, 0, .045].map((x: number) => P('gem', s * .17 + x, up - .06, d / 2 + .035, .026, .026, .026, '#ee8f8c'))]);
  return [
    P('box', 0, .04, 0, w + .06, .08, d + .06, STONE), ...gabled(w, h, d, rise, wall, roof),
    P('box', 0, .16, d / 2 + .006, .19, .28, .02, FRAME), P('box', 0, .15, d / 2 + .014, .14, .25, .02, accent), P('box', 0, .035, d / 2 + .07, .22, .05, .1, STONE),
    ...[-.17, .17].flatMap((x: number) => [...windowAt(x, up, d / 2, 0, 1), ...windowAt(x, up, -d / 2, 0, -1)]), ...windowAt(0, h + .12, d / 2, 0, 1, .07), ...windowAt(0, h + .12, -d / 2, 0, -1, .07),
    ...[-1, 1].flatMap((s: number) => [-.13, .13].flatMap((z: number) => windowAt(s * w / 2, up, z, s, 0))),
    ...shutters, ...flowers,
    P('box', .17, chimney - .14, -.12, .11, .36, .11, '#a8806a'), P('box', .17, chimney + .05, -.12, .14, .04, .14, STONE), ...smoke(.17, chimney + .1, -.12),
    P('ball', -.38, .09, .3, .1, .1, .1, '#76a04e', { kind: 'bush' }), P('ball', .38, .08, .27, .085, .085, .085, '#86ab4f', { kind: 'bush' }),
  ];
}

// windmill: stone base, plastered tower, turning sails
export function mill(cap: string) {
  const hub = { y: 1.0, z: .36 };
  const spin = (arm: number, side: number, w: number, h: number, d: number, z: number, color: string, turn: number) => P('box', 0, hub.y, hub.z + z, w, h, d, color, { anim: 'spin', p: turn, arm, side });
  const sails = [0, 1, 2, 3].flatMap(i => {
    const a = i * Math.PI / 2;
    return [
      spin(.3, 0, .035, .62, .03, 0, '#7c5a42', a), spin(.37, .075, .13, .42, .012, 0, '#fff6e2', a),
      ...[.22, .37, .52].map(arm => spin(arm, .075, .14, .014, .02, .002, '#a8806a', a)),
    ];
  });
  return [
    P('cyl', 0, .09, 0, .33, .18, .33, STONE), P('cyl', 0, .56, 0, .285, .8, .285, '#f4ead6'), P('cyl', 0, .955, 0, .29, .05, .29, '#8a6548'), P('cone', 0, 1.17, 0, .33, .4, .33, cap), snow('cone', 0, 1.27, 0, .25, .29, .25),
    P('box', 0, .22, .27, .15, .28, .06, DOOR), ...windowAt(0, .6, .275, 0, 1, .09), ...windowAt(.275, .55, 0, 1, 0, .09), ...windowAt(-.275, .55, 0, -1, 0, .09), ...windowAt(0, .55, -.275, 0, -1, .09),
    P('box', 0, hub.y, .29, .05, .05, .16, '#7c5a42'), ...sails, P('gem', 0, hub.y, hub.z + .02, .05, .05, .05, '#7c5a42'),
  ];
}

// a small bridge along x
export const bridge = (): Part[] => [
  ...Array.from({ length: 9 }, (_, i) => { const x = (i - 4) * .155; return P('box', x, .1 - x * x * .13, 0, .14, .045, .5, i % 2 ? '#a98461' : '#b8936e'); }),
  ...[-1, 1].flatMap(s => [...[-.62, 0, .62].map(x => P('box', x, .16 - x * x * .13, s * .24, .05, .3, .05, '#7c5a42')), ...[-1, 1].map(t => P('box', t * .32, .275, s * .24, .66, .035, .035, '#8a6548', { tilt: -t * .08 }))]),
];
