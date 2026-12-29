// The hut of a lumberjack: a log cabin with a red roof. It is built piece by piece, every piece has the step at which it is there. The door looks along +z.
import { gabled } from './buildings';
import { P, snow, type Part } from './parts';

const W = 1.08, D = .92, LOG = .068, LAYERS = 5, HIGH = LAYERS * LOG * 1.85; // in units of the world: a person is .66 high
const LOGS = ['#bd8c5c', '#c99a68', '#b38252'], END = '#e6c79a', DARK = '#7c5a42', STONE = '#a59c90', GLASS = '#7fa3ad', FRAME = '#f4e8d0', IRON = '#8d99a3';

const across = Math.PI / 2;
// four logs, two of them lie on the other two
function layer(i: number): Part[] {
  const y = LOG * (1 + i * 1.85), c = LOGS[i % LOGS.length], long = .1;
  return [
    ...[-1, 1].flatMap(s => [P('cyl', 0, y, s * D / 2, LOG, W + long * 2, LOG, c, { tilt: across }), ...[-1, 1].map(e => P('cyl', e * (W / 2 + long), y, s * D / 2, LOG * .8, .012, LOG * .8, END, { tilt: across }))]),
    ...[-1, 1].flatMap(s => [P('cyl', s * W / 2, y + LOG * .5, 0, LOG, D + long * 2, LOG, c, { rx: across }), ...[-1, 1].map(e => P('cyl', s * W / 2, y + LOG * .5, e * (D / 2 + long), LOG * .8, .012, LOG * .8, END, { rx: across }))]),
  ];
}
const front = D / 2 + LOG;
const windowIn = (x: number, z: number, side: boolean) => [P('box', x, .4, z, side ? .03 : .24, .22, side ? .24 : .03, FRAME), P('box', x, .4, z, side ? .045 : .17, .15, side ? .17 : .045, GLASS)]; // dark: nobody lives here yet

export const HUT: { step: number; parts: Part[] }[] = [
  { step: 0, parts: [P('cyl', 0, .008, 0, 1, .016, 1, '#a99c5a'), snow('cyl', 0, .012, 0, .99, .02, .99)] }, // the yard
  { step: 0, parts: [-1, 1].flatMap(x => [-1, 1].map(z => P('gem', x * W / 2, .03, z * D / 2, .13, .09, .13, STONE))) },
  ...Array.from({ length: LAYERS }, (_, i) => ({ step: 1 + i, parts: layer(i) })),
  { step: 7, parts: gabled(W + .04, HIGH, D + .04, .44, '#d2a676', '#c4593f', .07) },
  { step: 8, parts: [P('box', -.2, .28, front, .34, .56, .03, DARK), P('box', -.2, .27, front + .012, .27, .5, .03, '#8a5a3c'), P('ball', -.11, .27, front + .035, .018, .018, .018, IRON), P('box', -.2, .025, front + .1, .38, .05, .16, STONE)] },
  { step: 8, parts: [...windowIn(.27, front, false), ...windowIn(W / 2 + LOG, 0, true), ...windowIn(-W / 2 - LOG, 0, true)] },
  // a block to split wood on, with an axe in it
  { step: 9, parts: [P('cyl', .42, .08, .78, .11, .16, .11, DARK), P('cyl', .42, .163, .78, .092, .012, .092, END), P('cyl', .33, .3, .78, .014, .3, .014, '#a98461', { tilt: .6 }), P('box', .42, .19, .78, .1, .07, .025, IRON, { tilt: .6 })] },
];
