// How the game begins: a balloon brings the first two people, and they put up a tent in the middle of the island. The front looks along +z.
import { logs, rope, timbers } from './goods';
import { P, snow, type Part } from './parts';
import { sheetTent } from './tents';
import { barrel, BEAM, campfire, crate, flag, move, sack, yard } from './town';

export const CANVAS = '#f4e7cb', STRIPE = '#d9705a';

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
export const FIRE = { x: .5, z: .76 }, TENT = { x: -.3, z: -.22 }, PILE = { x: .68, z: -.8 }, BOARDS = { x: .86, z: -.12 };
const { frame, inside, sheet } = sheetTent(), TURN = .14;
export const CAMP: { step: number; parts: Part[]; x?: number; z?: number }[] = [
  { step: 3, parts: yard(1.3) },
  { step: 4, ...BOARDS, parts: move(timbers(), 0, 0, 0, .1) }, { step: 5, x: .565, z: -.17, parts: [...crate(0, 0, 0, .22, .2), ...crate(.01, .22, 0, .16, .5)] }, { step: 6, ...PILE, parts: move(logs(), 0, 0, 0, .85) },
  { step: 5, x: -.98, z: .3, parts: barrel(0, 0) }, { step: 6, x: -.95, z: .54, parts: [...sack(.09, 0, .02), ...sack(-.09, 0, -.02)] },
  ...[frame, inside, sheet].map((parts, i) => ({ step: 8 + i, ...TENT, parts: move(parts, 0, 0, 0, TURN) })),
  { step: 10, x: .42, z: -.62, parts: flag(0, 0, 0, 1.15) }, { step: READY, ...FIRE, parts: campfire(0, 0) },
];
