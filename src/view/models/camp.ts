// The camp in the middle of the island, and a balloon, which is only in the gallery now. The front looks along +z.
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

export const TENT = { x: -.3, z: -.22 };
const { frame, inside, sheet } = sheetTent();
// everything around the tent
export const SUPPLIES: Part[] = [
  ...move(timbers(), .86, 0, -.12, .1), ...crate(.565, 0, -.17, .22, .2), ...crate(.575, .22, -.17, .16, .5), ...move(logs(), .68, 0, -.8, .85),
  ...barrel(-.98, .3), ...sack(-.86, 0, .56), ...sack(-1.04, 0, .52), ...flag(.42, 0, -.62, 1.15), ...campfire(.5, .76),
];
export const CAMP: Part[] = [...yard(1.3), ...move([...frame, ...inside, ...sheet], TENT.x, 0, TENT.z, .14), ...SUPPLIES];
