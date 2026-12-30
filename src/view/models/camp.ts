// How the game begins: a balloon brings the first two people, and they put up a tent in the middle of the island. The front looks along +z.
import { P, snow, type Part } from './parts';
import { barrel, BEAM, boards, campfire, crate, flag, move, pile, sack, yard } from './town';

const CANVAS = '#f4e7cb', STRIPE = '#d9705a', ROPE = '#b59a6c';

const poles = (h: number, d: number) => [-1, 1].map(s => P('cyl', 0, h * .53, s * (d / 2 + .03), .022, h * 1.1, .022, BEAM));
// a tent whose ridge goes along z, open at the front
export const tent = (w: number, h: number, d: number): Part[] => [
  P('gable', 0, 0, 0, w, h, d, CANVAS), snow('gable', 0, h * .42, 0, w * .62, h * .62, d * 1.02), ...[-.36, -.12, .12, .36].map(at => P('gable', 0, 0, at * d, w * 1.015, h * 1.012, d * .11, STRIPE)),
  P('gable', 0, 0, d / 2, w * .5, h * .8, .03, '#4a3a33'), ...[-1, 1].map(s => P('blade', s * w * .22, h * .3, d / 2 + .03, .07, h * .6, .04, CANVAS, { tilt: s * .32 })),
  ...poles(h, d),
];
export const rope = (x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, thick = .009): Part => {
  const dx = x2 - x1, dy = y2 - y1, dz = z2 - z1, flat = Math.hypot(dx, dz);
  return P('cyl', (x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2, thick, Math.hypot(flat, dy), thick, ROPE, { r: Math.atan2(dx, dz), rx: Math.atan2(flat, dy) });
};


export const BALLOON: Part[] = (() => {
  const y = 2.02, R = .74, corners = [-1, 1].flatMap(a => [-1, 1].map(b => [a, b]));
  return [
    ...Array.from({ length: 12 }, (_, i) => P('gore', 0, y, 0, R, R * 1.12, R, i % 2 ? STRIPE : CANVAS, { r: i * Math.PI / 6 })), snow('ball', 0, y + .3, 0, R * .86, R * .9, R * .86),
    P('cyl', 0, y - R * 1.08, 0, .2, .16, .2, STRIPE, { rx: Math.PI }), P('cyl', 0, y + R * 1.12, 0, .09, .05, .09, '#e9c46a'),
    P('box', 0, .21, 0, .5, .4, .5, '#c0915a', { skin: 'planks' }), P('box', 0, .43, 0, .56, .06, .56, BEAM), P('box', 0, .435, 0, .44, .06, .44, '#4a3a33'), P('box', 0, .03, 0, .54, .06, .54, BEAM),
    ...corners.map(([a, b]) => rope(a * .25, .44, b * .25, a * .14, y - R * 1.02, b * .14, .011)),
  ];
})();

// The camp, piece by piece. The balloon stands in the middle from LANDS to LEAVES: until then they unload, after that there is room for the tent. All in steps
export const LANDS = 3.4, LEAVES = 7.2, READY = 11;
export const FIRE = { x: .5, z: .76 }, TENT = { x: -.3, z: -.22 }, PILE = { x: .62, z: -.82 }, BOARDS = { x: .86, z: -.12 };
const H = .98, D = 1.05, TURN = .16;
export const CAMP: { step: number; parts: Part[]; x?: number; z?: number }[] = [
  { step: 3, parts: yard(1.3) },
  { step: 4, ...BOARDS, parts: boards(0, 0, 4, .1) }, { step: 5, x: .52, z: -.2, parts: [...crate(0, 0, 0, .22, .2), ...crate(.01, .22, 0, .16, .5)] }, { step: 6, ...PILE, parts: move(pile(0, 0, 3, 2, .6), 0, 0, 0, .3) },
  { step: 5, x: -.98, z: .3, parts: barrel(0, 0) }, { step: 6, x: -.95, z: .54, parts: [...sack(.09, 0, .02), ...sack(-.09, 0, -.02)] },
  { step: 8, ...TENT, parts: move(poles(H, D), 0, 0, 0, TURN) }, { step: 9, ...TENT, parts: move(tent(1.15, H, D).slice(0, -2), 0, 0, 0, TURN) },
  { step: 10, x: .42, z: -.62, parts: flag(0, 0, 0, 1.15) }, { step: READY, ...FIRE, parts: campfire(0, 0) },
];
