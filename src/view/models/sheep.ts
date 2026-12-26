// A sheep that stands and grazes, looks along +z.
import type { Random } from '../../game/random';
import { P, of, type Part } from './parts';

const COATS = [['#f6f1e6', '#4a403c'], ['#f1e9d8', '#4a403c'], ['#fbf8f0', '#3d3533'], ['#f3ecdf', '#d8b99a'], ['#5b504b', '#2f2927']]; // wool, face and legs

export function sheep(r: Random): Part[] {
  const [wool, skin] = of(r, COATS);
  return [
    P('ball', 0, .76, 0, .4, .36, .55, wool),
    ...[[-.2, .92, .22], [.2, .9, .18], [0, 1, -.08], [-.2, .88, -.28], [.2, .9, -.3], [0, .8, .42], [0, .8, -.46]].map(([x, y, z]) => P('ball', x, y, z, .24, .22, .24, wool, { r: r() * 6.28 })),
    P('rbox', 0, .55, .78, .22, .4, .25, skin, { rx: -.35 }), P('ball', 0, .78, .68, .18, .14, .16, wool),
    ...[-1, 1].map(s => P('ball', s * .19, .7, .72, .12, .045, .07, skin, { tilt: -s * .35 })),
    ...[-.19, .19].flatMap(x => [-.32, .3].map(z => P('cyl', x, .22, z, .06, .46, .07, skin))),
  ];
}
