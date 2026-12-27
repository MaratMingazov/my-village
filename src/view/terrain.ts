// The shape of the land: mountains rise, rivers and lakes lie lower. Everything flows into the neighbouring tiles.
// Written twice, for the graphics card (LAND) and for placing things on it (landAt). Change both together.
import * as THREE from 'three';
import { INNER, keyOf, neighbour, opposite, SIDES, type Place } from '../game/hex';
import { rng } from '../game/random';
import type { Game } from '../game/game';
import { groundOf, type Ground, type Patch, type Tile } from '../game/tiles';

export const KINDS: Ground[] = ['meadow', 'forest', 'mountain', 'water'];
export const kindOf = (patch: Patch) => KINDS.indexOf(groundOf(patch));
export const NONE = 4; // no tile there yet: mountains and lakes end before such a side

// What lies around a tile, in the order of its own sides. next: across the side,
// left and right: on both sides of the border between the neighbours i and i + 1, mouths: sides where a neighbour's river runs into this lake
export interface Around { next: number[]; left: number[]; right: number[]; mouths: number }
export const ALONE: Around = { next: Array(6).fill(NONE), left: Array(6).fill(NONE), right: Array(6).fill(NONE), mouths: 0 };

// for a tile that lies nowhere yet: its lake goes to the very end, so one sees that this side is water
export const afloat = (tile: Tile): Around => ({ ...ALONE, next: tile.sides.map(side => side.relief === 'water' ? KINDS.indexOf('water') : NONE) });

export function lookAround({ island }: Pick<Game, 'island'>, place: Place, tile: Tile, turn: number): Around {
  const at = SIDES.map(i => island.get(keyOf(neighbour(place, (i + turn) % 6))));
  const kind = (i: number, side: number) => { const other = at[i % 6]; return other ? kindOf(other.tile.sides[side % 6]) : NONE; };
  return {
    next: SIDES.map(i => kind(i, opposite(i + turn))),
    left: SIDES.map(i => kind(i, i + turn + 2)),
    right: SIDES.map(i => kind(i + 1, i + turn + 5)),
    mouths: SIDES.reduce<number>((sum, i) => sum + (tile.sides[i].relief === 'water' && at[i]?.tile.sides[opposite(i + turn) % 6].river ? 2 ** i : 0), 0),
  };
}

export const way = (side: number) => [Math.cos(side * Math.PI / 3), Math.sin(side * Math.PI / 3)];
const OWN = INNER * .72, NEXT = INNER * 1.28;
// where the ground of each side is felt most: own sides, sides across, left and right ones
const SPOTS = [
  SIDES.map(i => way(i).map(v => v * OWN)), SIDES.map(i => way(i).map(v => v * NEXT)),
  SIDES.map(i => way(i).map((v, k) => v * 2 * INNER + way(i + 2)[k] * OWN)), SIDES.map(i => way(i + 1).map((v, k) => v * 2 * INNER + way(i + 5)[k] * OWN)),
];
export const RIVER = .4; // half of its width
const VALLEY = RIVER + .5; // that far from a river mountains are as high as they get. Less than from the river to a corner of the tile: the tile behind it does not know the river
const MEET = .7; // how wide the water is where three rivers meet
// A spring: a pool with a cliff behind it, the water falls down from there. All measured along the river, 0 is the middle of the tile
export const SPRING = { pool: .1, wide: .5, cliff: -.8, high: 1.25, lip: -.66, land: -.14, fall: .2 };
const THREE_ENDS = 6;
const FOOT = 1.1; // how far from the end of the island a mountain reaches its full height
const RIM = .15; // how wide the bank is that holds a lake where the island ends
const HEART = 2.5, ROCK = .5; // how strongly the heart is felt against one side, how high a lone rock is against a mountain

/* ───────── The same random numbers for both ───────── */
const GRID = 64, table = new Float32Array(GRID * GRID), random = rng(77);
for (let i = 0; i < table.length; i++) table[i] = random();
const texture = new THREE.DataTexture(table, GRID, GRID, THREE.RedFormat, THREE.FloatType);
texture.needsUpdate = true;
export const NOISE = { value: texture };

const { floor, max, min, abs, hypot } = Math;
const smooth = (a: number, b: number, x: number) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function noise(x: number, y: number) {
  const X = floor(x), Y = floor(y), u = smooth(0, 1, x - X), v = smooth(0, 1, y - Y), at = (i: number, j: number) => table[((Y + j) & (GRID - 1)) * GRID + ((X + i) & (GRID - 1))];
  return (at(0, 0) * (1 - u) + at(1, 0) * u) * (1 - v) + (at(0, 1) * (1 - u) + at(1, 1) * u) * v;
}

/* ───────── For placing things ───────── */
export interface Site { x: number; z: number; rot: number; tile: Tile; around: Around }
export interface Land { share: number[]; height: number; shore: number } // share: of each of the KINDS, shore: below RIVER there is water

// the two sides a river crosses. The second is -1 for a spring and 6 where three rivers meet: then the first one tells the others
export const riverEnds = (tile: Tile): [number, number] => { const [a = -1, b = -1, c = -1] = SIDES.filter(i => tile.sides[i].river); return [a, c < 0 ? b : THREE_ENDS]; };

function toRiver(x: number, z: number, [a, b]: [number, number], mouths: number) {
  let d = 9;
  const along = (side: number, end: number) => { const [dx, dz] = way(side), t = max(end, x * dx + z * dz); return hypot(x - dx * t, z - dz * t); };
  for (const i of SIDES) if (mouths >> i & 1) d = min(d, along(i, 1.1));
  if (a < 0) return d;
  const k = (b - a + 6) % 6, [dx, dz] = way(a);
  if (b < 0) return min(d, along(a, SPRING.pool), hypot(x - dx * SPRING.pool, z - dz * SPRING.pool) - SPRING.wide + RIVER);
  const bend = (side: number) => { const [mx, mz] = way(side); return abs(hypot(x - mx * 2 * INNER, z - mz * 2 * INNER) - INNER * Math.sqrt(3)); }; // an arc around the corner side, it crosses both sides next to it at a right angle
  if (b === THREE_ENDS) return min(d, bend(a + 1), bend(a + 3), bend(a + 5), hypot(x, z) - MEET + RIVER);
  if (k === 3) return min(d, abs(dx * z - dz * x));
  return min(d, bend(k < 3 ? a + 1 : a - 1));
}
// the cliff behind a spring. It ends before the sides of the tile, so the neighbours do not matter
function cliffAt(x: number, z: number, [a, b]: [number, number]) {
  if (a < 0 || b >= 0) return 0;
  const [dx, dz] = way(a), u = x * dx + z * dz, v = x * dz - z * dx;
  return SPRING.high * (1 - smooth(-.65, -.42, u)) * (1 - smooth(.35, .85, hypot(u - SPRING.cliff, v)));
}
// x, z: on the tile, before it is turned
export function landAt({ x: X, z: Z, rot, tile, around }: Site, x: number, z: number): Land {
  const c = Math.cos(rot), s = Math.sin(rot), wx = X + x * c + z * s, wz = Z - x * s + z * c;
  const bx = (noise(wx * 1.6, wz * 1.6) - .5) * .7, bz = (noise(wx * 1.6 + 31, wz * 1.6 + 31) - .5) * .7; // the borders are not straight
  const qx = x + bx * c - bz * s, qz = z + bx * s + bz * c, share = [0, 0, 0, 0, 0];
  if (tile.heart) share[kindOf(tile.heart)] += HEART * Math.exp(-3.5 * (qx * qx + qz * qz));
  [tile.sides.map(kindOf), around.next, around.left, around.right].forEach((kinds, k) => kinds.forEach((kind, i) => {
    const [sx, sz] = SPOTS[k][i];
    share[kind] += Math.exp(-3.5 * ((qx - sx) ** 2 + (qz - sz) ** 2));
  }));
  const all = share.reduce((a, b) => a + b), hill = share[2] / all; // hill: mountains change more softly than the colors
  for (let i = 0; i < 5; i++) share[i] = (share[i] / all) ** 4;
  const sum = share.reduce((a, b) => a + b);
  for (let i = 0; i < 5; i++) share[i] /= sum;
  const ends = riverEnds(tile), river = toRiver(x, z, ends, around.mouths) + (noise(wx * 1.7, wz * 1.7) - .5) * .16;
  const ridge = 1 - abs(2 * noise(wx * .62 + 11, wz * .62 + 5) - 1), rough = noise(wx * 1.9 + 3, wz * 1.9 + 8);
  // the same on both sides of a border between tiles: both of them see the same emptiness at its ends
  const edge = min(FOOT, ...SIDES.filter(i => around.next[i] === NONE).map(i => INNER - x * way(i)[0] - z * way(i)[1]));
  const lake = share[3] / max(1e-20, 1 - share[NONE]), rim = RIVER + (RIM + (rough - .5) * .1 - edge) * 1.6; // the emptiness does not push the water away, there is only a thin bank
  const shore = min(river, max(RIVER - (lake - .5) * .9, rim));
  const lone = tile.heart?.relief === 'mountain' ? ROCK + (1 - ROCK) * smooth(1, 1.6, hypot(x, z)) : 1;
  const rise = lone * smooth(0, FOOT, edge) * smooth(.4, 1, hill) * (.35 + 1.5 * ridge * ridge + .75 * rough) * smooth(RIVER + .1, VALLEY, river);
  return { share, shore, height: rise + cliffAt(x, z, ends) * (.85 + .3 * rough) - .2 * (1 - smooth(RIVER - .08, RIVER + .2, shore)) };
}

/* ───────── For the graphics card ───────── */
const f = (n: number) => n.toFixed(6), list = (spots: number[][]) => `vec2[6](${spots.map(([x, z]) => `vec2(${f(x)}, ${f(z)})`).join(', ')})`;
// numbers from 0 to 7, one for each side, in one number
export const pack = (kinds: number[]) => kinds.reduce((sum, kind, i) => sum + kind * 8 ** i, 0);

export const NOISE_CODE = `
  uniform sampler2D noiseTable;
  float cell(ivec2 i) { return texelFetch(noiseTable, i & ${GRID - 1}, 0).r; }
  float noise(vec2 p) { ivec2 i = ivec2(floor(p)); vec2 f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(cell(i), cell(i + ivec2(1, 0)), f.x), mix(cell(i + ivec2(0, 1)), cell(i + ivec2(1, 1)), f.x), f.y); }`;
// p: on the tile, w: in the world, ax and az: where the sides of the tile look in the world,
// grounds: four packs of kinds, inner: the ends of the river, the mouths and the heart
export const LAND = `${NOISE_CODE}
  const float EIGHT[6] = float[6](1., 8., 64., 512., 4096., 32768.);
  const vec2 OWN[6] = ${list(SPOTS[0])}; const vec2 NEXT[6] = ${list(SPOTS[1])};
  const vec2 LEFT[6] = ${list(SPOTS[2])}; const vec2 RIGHT[6] = ${list(SPOTS[3])};
  vec2 way(float side) { float a = side * ${f(Math.PI / 3)}; return vec2(cos(a), sin(a)); }
  float along(vec2 p, float side, float end) { vec2 d = way(side); return length(p - d * max(end, dot(p, d))); }
  float bend(vec2 p, float side) { return abs(length(p - way(side) * ${f(2 * INNER)}) - ${f(INNER * Math.sqrt(3))}); }
  bool isSpring(vec4 inner) { return inner.x > -.5 && inner.y < -.5; }
  // along the river and across it
  vec2 onRiver(vec2 p, vec4 inner) { vec2 d = way(inner.x); return vec2(dot(p, d), p.x * d.y - p.y * d.x); }
  float toRiver(vec2 p, vec4 inner) {
    float d = 9.;
    if (inner.z > .5) for (int i = 0; i < 6; i++) if ((int(inner.z + .5) >> i & 1) == 1) d = min(d, along(p, float(i), 1.1));
    if (inner.x < -.5) return d;
    if (inner.y < -.5) return min(d, min(along(p, inner.x, ${f(SPRING.pool)}), length(p - way(inner.x) * ${f(SPRING.pool)}) - ${f(SPRING.wide - RIVER)}));
    if (inner.y > ${f(THREE_ENDS - .5)}) return min(min(d, length(p) - ${f(MEET - RIVER)}), min(bend(p, inner.x + 1.), min(bend(p, inner.x + 3.), bend(p, inner.x + 5.))));
    float k = mod(inner.y - inner.x + 6., 6.); vec2 a = way(inner.x);
    if (abs(k - 3.) < .5) return min(d, abs(a.x * p.y - a.y * p.x));
    return min(d, bend(p, k < 3. ? inner.x + 1. : inner.x - 1.));
  }
  float cliffAt(vec2 p, vec4 inner) {
    if (!isSpring(inner)) return 0.;
    vec2 at = onRiver(p, inner);
    return ${f(SPRING.high)} * (1. - smoothstep(-.65, -.42, at.x)) * (1. - smoothstep(.35, .85, length(at - vec2(${f(SPRING.cliff)}, 0.))));
  }
  float kindAt(float packed, int i) { return mod(floor(packed / EIGHT[i]), 8.); }
  struct Land { vec4 share; float shore; float height; };
  float none; vec4 kinds;
  void feel(float kind, vec2 d, float strong) {
    float far = dot(d, d);
    if (far > 4.) return;
    float w = strong * exp(-3.5 * far);
    if (kind < .5) kinds.x += w; else if (kind < 1.5) kinds.y += w; else if (kind < 2.5) kinds.z += w; else if (kind < 3.5) kinds.w += w; else none += w;
  }
  Land landAt(vec2 p, vec2 w, vec2 ax, vec2 az, vec4 grounds, vec4 inner) {
    Land land;
    vec2 bend = (vec2(noise(w * 1.6), noise(w * 1.6 + 31.)) - .5) * .7, q = p + vec2(dot(bend, ax), dot(bend, az));
    kinds = vec4(0.); none = 0.;
    for (int i = 0; i < 6; i++) { feel(kindAt(grounds.x, i), q - OWN[i], 1.); feel(kindAt(grounds.y, i), q - NEXT[i], 1.); feel(kindAt(grounds.z, i), q - LEFT[i], 1.); feel(kindAt(grounds.w, i), q - RIGHT[i], 1.); }
    if (inner.w > -.5) feel(inner.w, q, ${f(HEART)});
    float all = dot(kinds, vec4(1.)) + none;
    kinds /= all; none /= all;
    float hill = kinds.z;
    kinds *= kinds; kinds *= kinds; none *= none; none *= none;
    land.share = kinds / (dot(kinds, vec4(1.)) + none);
    float river = toRiver(p, inner) + (noise(w * 1.7) - .5) * .16;
    float ridge = 1. - abs(2. * noise(w * .62 + vec2(11., 5.)) - 1.), rough = noise(w * 1.9 + vec2(3., 8.));
    float edge = ${f(FOOT)};
    for (int i = 0; i < 6; i++) if (kindAt(grounds.y, i) > ${f(NONE - .5)}) edge = min(edge, ${f(INNER)} - dot(p, way(float(i))));
    float lake = kinds.w / max(1e-20, dot(kinds, vec4(1.))), rim = ${f(RIVER)} + (${f(RIM)} + (rough - .5) * .1 - edge) * 1.6;
    land.shore = min(river, max(${f(RIVER)} - (lake - .5) * .9, rim));
    float lone = abs(inner.w - ${f(KINDS.indexOf('mountain'))}) < .5 ? mix(${f(ROCK)}, 1., smoothstep(1., 1.6, length(p))) : 1.;
    land.height = lone * smoothstep(0., ${f(FOOT)}, edge) * smoothstep(.4, 1., hill) * (.35 + 1.5 * ridge * ridge + .75 * rough) * smoothstep(${f(RIVER + .1)}, ${f(VALLEY)}, river)
      + cliffAt(p, inner) * (.85 + .3 * rough) - .2 * (1. - smoothstep(${f(RIVER - .08)}, ${f(RIVER + .2)}, land.shore));
    return land;
  }`;
