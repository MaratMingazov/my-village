// A fishing village: what a farm by a lake turns into, and its pier. Everything looks along +z, which is turned to the water.
import type { Random } from '../../game/random';
import { P, of, smoke } from './parts';
import { grass, G1 } from './nature';
import { gabled, windowAt } from './buildings';

const BLUE = '#6f9db3', BLUE_DARK = '#5d889d', WHITE = '#f4ecd9', WHITE_DARK = '#dccfb4', TRIM = '#fbf5e6', RED = '#c4593f', TEAL = '#4f8f9d';
const STRAW = '#e3bd62', STRAW_DARK = '#c39a48', WOOD = '#a98461', DARK = '#7c5a42', STONE = '#a59c90';
export const BOATS = ['#d9604a', '#e9b045', '#4f8f9d'], FISH = ['#c9d6da', '#e0b59a', '#b4c7cf'];

// lines across a straw roof where one layer of straw covers the next, and its ridge
function thatch(w: number, h: number, d: number, rise: number, t: number) {
  const a = Math.atan2(rise, w / 2);
  const line = (side: number, down: number) => P('box', side * (Math.cos(a) * down + Math.sin(a) * t), h + rise - Math.sin(a) * down + Math.cos(a) * t, 0, .03, .022, d + .15, STRAW_DARK, { tilt: -side * a });
  return [...[-1, 1].flatMap((side: number) => [.2, .34].map(down => line(side, down))), P('box', 0, h + rise + t + .02, 0, .15, .06, d + .19, STRAW_DARK)];
}

// wooden house with a straw roof; back: how far it stands from the middle of the tile
function plankHouse({ w, h, d, back, wall, seam, corner, door }: Record<'w' | 'h' | 'd' | 'back', number> & Record<'wall' | 'seam' | 'corner' | 'door', string>) {
  const rise = .34, thick = .1, front = d / 2, chimney = h + rise;
  return [
    P('box', 0, .04, 0, w + .06, .08, d + .06, STONE), ...gabled(w, h, d, rise, wall, STRAW, thick), ...thatch(w, h, d, rise, thick),
    ...[.14, .22, .3].map(y => P('box', 0, y, 0, w + .012, .012, d + .012, seam)),
    ...[-1, 1].flatMap((x: number) => [-1, 1].map((z: number) => P('box', x * w / 2, h / 2, z * front, .05, h, .05, corner))),
    P('box', .15, .2, front + .008, .18, .29, .02, TRIM), P('box', .15, .19, front + .016, .13, .26, .02, door),
    ...windowAt(-.13, .25, front, 0, 1, .12), ...windowAt(0, h + .11, front, 0, 1, .08), ...windowAt(0, .25, -front, 0, -1), ...windowAt(w / 2, .25, 0, 1, 0), ...windowAt(-w / 2, .25, 0, -1, 0),
    P('box', -.18, chimney - .01, -.1, .1, .36, .1, STONE), ...smoke(-.18, chimney + .2, -.1),
  ].map(p => ({ ...p, z: p.z + back }));
}
const barrel = (x: number, z: number) => [P('cyl', x, .08, z, .085, .16, .085, WOOD), P('cyl', x, .13, z, .09, .02, .09, DARK)];

// open boat with its bow to +z; x, y, z: middle of its bottom, k: size
export const boat = (x: number, y: number, z: number, k: number, color: string) => [
  ...[-1, 1].flatMap((s: number) => [P('box', s * .1, .07, -.07, .025, .12, .34, color, { tilt: -s * .3 }), P('box', s * .055, .08, .19, .025, .12, .23, color, { r: -s * .5 })]),
  P('box', 0, .07, -.23, .2, .12, .025, color), P('box', 0, .025, -.05, .17, .03, .36, DARK), P('box', 0, .025, .17, .08, .03, .14, DARK), P('box', 0, .1, -.05, .2, .02, .07, '#f0dcae'),
].map(p => ({ ...p, x: x + p.x * k, y: y + p.y * k, z: z + p.z * k, sx: p.sx * k, sy: p.sy * k, sz: p.sz * k }));

// blue house, fish dry on a line in front of it
export function fishingHouse(r: Random) {
  const line = .37, high = .36;
  const fish = [-.24, -.12, 0].flatMap((x: number) => [P('gem', x, high - .09, line, .028, .07, .018, of(r, FISH)), P('box', x, high - .165, line, .045, .025, .012, of(r, FISH))]);
  return [
    ...plankHouse({ w: .64, h: .4, d: .5, back: -.14, wall: BLUE, seam: BLUE_DARK, corner: TRIM, door: RED }),
    ...[-.33, .09].map((x: number) => P('box', x, high / 2, line, .03, high, .03, DARK)), P('box', -.12, high, line, .48, .02, .02, DARK), ...fish, ...barrel(.34, .3),
  ];
}
// white house of a neighbour
export const fishingCottage = (r: Random) => [
  ...plankHouse({ w: .6, h: .36, d: .5, back: -.06, wall: WHITE, seam: WHITE_DARK, corner: TEAL, door: TEAL }),
  ...barrel(-.3, .32), ...grass(r, 4, G1, .2, .42),
];

