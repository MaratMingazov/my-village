// The hut of a lumberjack: planks, orange roof tiles and an open shed full of wood. The door looks along +z.
import { P, type Part } from './parts';
import { BEAM, block, bush, chimney, door, HONEY, lantern, move, pile, QUARTER, slope, volume, WHITE, windowOn, yard } from './town';

const w = .78, d = .84, h = .64, x = -.2, edge = x + w / 2, shed = .42, front = d / 2 + .01;
export const LUMBERJACK: Part[] = [
  ...yard(),
  ...move(volume(w, h, d, .56, HONEY, 'planks', HONEY, 'boards'), x, 0, 0), P('box', x, .08, 0, w + .04, .16, d + .04, WHITE, { skin: 'stone' }),
  ...move(door(-.18, front + .015), x, 0, 0), ...windowOn(x + .2, .4, front), ...windowOn(x, .84, front, .11), ...move(windowOn(0, .42, w / 2 + .01), x, 0, 0, -QUARTER),
  // an open shed at the side, full of wood
  ...move(slope(1, shed, .66, .26, d - .06), edge, 0, 0), P('box', edge + shed / 2, .2, -d / 2 + .06, shed, .4, .04, HONEY, { skin: 'planks' }),
  ...[-1, 1].map(s => P('box', edge + shed - .04, .2, s * (d / 2 - .07), .055, .42, .055, BEAM)), P('box', edge + shed - .04, .41, 0, .06, .05, d - .06, BEAM),
  ...pile(edge + .18, 0, 3, 4, .66), ...chimney(x - .2, .75, -.2, .55), ...lantern(x + .02, .5, front), ...block(.42, .74), ...bush(-.72, .42, .13),
];
