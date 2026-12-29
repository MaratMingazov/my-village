// Huts to choose from, only in the gallery. The door looks along +z.
import { HUT } from './hut';
import { P, type Part } from './parts';
import { BEAM, HONEY, LOGS, QUARTER, STONE, WHITE, arch, block, bush, chimney, door, lantern, logs, move, pile, pot, roof, slope, volume, windowOn, yard } from './town';

const logHut = (): Part[] => {
  const w = .98, d = .84, h = .66, front = d / 2 + .062;
  return [
    P('box', 0, .04, 0, w + .2, .08, d + .2, WHITE, { skin: 'stone' }), P('box', 0, h / 2, 0, w, h, d, LOGS[2]), ...logs(w, d, 5, .07),
    P('gable', 0, h, 0, w + .06, .52, d + .04, HONEY, { skin: 'boards' }), ...roof(w + .06, h, d + .06, .52),
    ...move(door(-.2, front), 0, .02, 0), ...windowOn(.25, .4, front), ...windowOn(0, .86, d / 2 + .03, .11), ...[-1, 1].flatMap(s => move(windowOn(0, .4, w / 2 + .062), 0, 0, 0, s * QUARTER)),
    ...chimney(.28, .7, -.2, .6), ...lantern(.03, .5, front), ...block(.5, .76), ...pot(-.52, .66),
  ];
};

const woodshed = (): Part[] => {
  const w = .78, d = .84, h = .64, x = -.2, edge = x + w / 2, shed = .42, front = d / 2 + .01;
  return [
    ...move(volume(w, h, d, .56, HONEY, 'planks', HONEY, 'boards'), x, 0, 0), P('box', x, .08, 0, w + .04, .16, d + .04, WHITE, { skin: 'stone' }),
    ...move(door(-.18, front + .015), x, 0, 0), ...windowOn(x + .2, .4, front), ...windowOn(x, .84, front, .11), ...move(windowOn(0, .42, w / 2 + .01), x, 0, 0, -QUARTER),
    // an open shed at the side, full of wood
    ...move(slope(1, shed, .66, .26, d - .06), edge, 0, 0), P('box', edge + shed / 2, .2, -d / 2 + .06, shed, .4, .04, HONEY, { skin: 'planks' }),
    ...[-1, 1].map(s => P('box', edge + shed - .04, .2, s * (d / 2 - .07), .055, .42, .055, BEAM)), P('box', edge + shed - .04, .41, 0, .06, .05, d - .06, BEAM),
    ...pile(edge + .18, 0, 3, 4, .66), ...chimney(x - .2, .75, -.2, .55), ...lantern(x + .02, .5, front), ...block(.42, .74), ...bush(-.72, .42, .13),
  ];
};

const halfTimbered = (): Part[] => {
  const w = .82, d = .72, low = .5, W = .94, D = .84, high = .42, top = low + high, rise = .58, front = D / 2;
  const beams = (width: number, z: number): Part[] => [
    ...[-1, 0, 1].map(i => P('box', i * (width / 2 - .025), low + high / 2, z, .05, high, .03, BEAM)), ...[low + .025, top].map(y => P('box', 0, y, z, width, .05, .035, BEAM)),
    ...[-1, 1].map(s => P('box', s * width * .42, low + .13, z, .035, .26, .025, BEAM, { tilt: s * .5 })),
  ];
  return [
    P('box', 0, low / 2, 0, w, low, d, WHITE, { skin: 'stone' }), ...move(volume(W, high, D, rise, '#f6eeda', 'stone', HONEY, 'boards'), 0, low, 0),
    ...[0, 2].flatMap(n => move(beams(W, front + .005), 0, 0, 0, n * QUARTER)), ...[1, 3].flatMap(n => move(beams(D, W / 2 + .005), 0, 0, 0, n * QUARTER)),
    ...[-.36, 0, .36].map(x => P('box', x, low - .03, front - .03, .06, .06, .14, BEAM)), // the upper floor rests on them
    ...move(door(-.17, d / 2 + .015), 0, 0, 0), ...windowOn(.2, .28, d / 2 + .01, .13), ...[-.2, .2].flatMap(x => windowOn(x, low + .25, front + .01, .13)), ...windowOn(0, top + .22, front + .01, .1),
    ...[-1, 1].flatMap(s => move(windowOn(.2, low + .25, W / 2 + .01, .13), 0, 0, 0, s * QUARTER)),
    ...chimney(-.26, top + .1, -.18, .62), ...pile(.62, 0, 2, 3, .56), ...pot(.02, .56), ...block(.5, .74),
  ];
};

const painted = (): Part[] => {
  const PAINT = '#e2bb5e', w = .62, d = .86, h = .74, x = -.26, front = d / 2 + .01;
  return [
    ...move(volume(w, h, d, .46, PAINT, 'boards'), x, 0, 0), P('box', x, .06, 0, w + .04, .12, d + .04, WHITE, { skin: 'stone' }),
    // a lower house stands across
    ...move(volume(.6, .46, .72, .38, PAINT, 'boards'), .3, 0, -.08, QUARTER), P('box', .32, .06, -.08, .74, .12, .64, WHITE, { skin: 'stone' }),
    ...windowOn(x, .32, front, .16), ...windowOn(x, .82, front, .12), ...move(door(.32, .235), 0, 0, 0), ...windowOn(.56, .3, .23, .1), ...move(windowOn(.08, .3, .67), 0, 0, 0, QUARTER), ...move(windowOn(0, .5, w / 2 + .01), x, 0, 0, -QUARTER),
    ...chimney(x + .16, .85, -.25, .52), ...pot(x - .2, .58), ...pot(x + .2, .58), ...block(.6, .62), ...pile(.2, .66, 3, 2, .3),
  ];
};

const tower = (): Part[] => {
  const w = .62, d = .62, h = 1.06, x = -.2, z = -.08, edge = x + w / 2, front = z + d / 2;
  return [
    P('box', x, .27, z, w + .06, .54, d + .06, WHITE, { skin: 'stone' }), ...move(volume(w, h, d, .56, HONEY, 'planks', HONEY, 'boards'), x, 0, z), P('box', x, .555, z, w + .1, .05, d + .1, BEAM),
    ...door(x, front + .045, STONE), ...[-.13, .13].flatMap(dx => windowOn(x + dx, .82, front + .01, .12)), ...windowOn(x, 1.22, front + .01, .1), ...move(windowOn(0, .82, w / 2 + .01, .13), x, 0, z, -QUARTER), ...move(windowOn(0, .9, w / 2 + .01, .13), x, 0, z, QUARTER),
    // a lower part with an arch, the wood lies in it
    P('box', edge + .24, .2, z, .48, .4, d - .04, WHITE, { skin: 'stone' }), P('gable', edge, .4, z, .96, .28, d - .04, WHITE, { skin: 'stone' }), ...move(slope(1, .48, .68, .28, d - .04, .07), edge, 0, z),
    ...arch(edge + .25, front - .005, .3, .22, STONE, '#4a3a33'), ...pile(edge + .25, front - .05, 3, 3, .16),
    ...chimney(x - .16, 1.15, z - .14, .5), ...lantern(x + .2, .42, front + .04), ...pot(x - .24, front + .16), ...block(.42, .7), ...bush(-.68, -.3, .14),
  ];
};

export const HUTS: Record<string, Part[]> = {
  'as it is now': HUT.flatMap(({ parts }) => parts),
  ...Object.fromEntries(Object.entries({ 'logs and roof tiles': logHut, 'planks with a woodshed': woodshed, 'half-timbered': halfTimbered, 'painted boards': painted, 'little tower': tower }).map(([name, build]) => [name, [...yard(), ...build()]])),
};
