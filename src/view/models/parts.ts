// Models are lists of parts: P(shape, position, size, color, options). Shapes live in instances.ts.
import type { Random } from '../../game/random';
import type { SOFT } from '../soft';
import type { FARMER } from './farmer';
import type { Move } from '../moves';
import type { Skin } from '../skins';

export type Geo = 'box' | 'rbox' | 'cone' | 'blade' | 'ball' | 'gore' | 'flame' | 'cloth' | 'disc' | 'square' | 'gem' | 'cyl' | 'gable' | 'soil' | 'rock' | keyof typeof SOFT | keyof typeof FARMER;
interface Options {
  rx?: number; r?: number; tilt?: number; // turns around x, y and z
  sway?: number; // how much the wind bends it
  kind?: string; // changes its color with the seasons, see seasons.ts
  snow?: 1 | -1; // 1: only there in winter, -1: never there in winter
  glow?: 1; // shines by itself
  skin?: Skin; // a pattern painted on it
  noShadow?: 1;
  anim?: Move | 'spin'; p?: number; arm?: number; side?: number; // p: where in the movement it starts, 0..1
}
export interface Part extends Options { geo: Geo; x: number; y: number; z: number; sx: number; sy: number; sz: number; c: string }

export const P = (geo: Geo, x: number, y: number, z: number, sx: number, sy: number, sz: number, c: string, o: Options = {}): Part => ({ geo, x, y, z, sx, sy, sz, c, ...o });

// random element of a list
export const of = <T>(r: Random, list: readonly T[]): T => list[Math.floor(r() * list.length)];

export const snow = (geo: Geo, x: number, y: number, z: number, sx: number, sy: number, sz: number, o?: Options) => P(geo, x, y, z, sx, sy, sz, '#f1f7fc', { ...o, snow: 1 });

export const smoke = (x: number, y: number, z: number, size = .11) => [0, .33, .66].map(p => P('ball', x, y, z, size, size, size, '#f7f2e8', { anim: 'smoke', p, noShadow: 1 }));
