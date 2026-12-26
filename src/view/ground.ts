// The top of the tiles: meadow, field and forest floor that flow into each other, rivers and roads. Drawn on the graphics card,
// which knows what lies on the neighbouring tiles too, so there is no seam between them.
import * as THREE from 'three';
import { INNER, SIZE } from '../game/hex';
import type { Ground, Tile } from '../game/tiles';
import { Pool, prepare } from './instances';
import { END, endsOf, POND, RIVER, ROAD } from './lines';
import type { Seasons } from './seasons';

const KINDS: Ground[] = ['meadow', 'field', 'forest'];
// summer colors, the other seasons are in seasons.ts
const COLORS = { meadow: '#b3c46c', field: '#dcc06a', forest: '#7fa84f', water: '#5fb0c0', road: '#d3bd90', sand: '#cbb98a' };
export const PAINT = Object.fromEntries(Object.keys(COLORS).map(name => [name, { value: new THREE.Color() }]));
export function paintGround(seasons: Seasons) { for (const [name, summer] of Object.entries(COLORS)) seasons.tile(PAINT[name].value, summer); }

const FINE = 7; // how finely a side of the tile is divided, for the slopes of the river banks
const THICK = .5;

function tileGeometry() {
  const points: number[] = [], corner = (i: number) => new THREE.Vector2(Math.cos((i - .5) * Math.PI / 3), Math.sin((i - .5) * Math.PI / 3)).multiplyScalar(SIZE);
  for (let side = 0; side < 6; side++) {
    const a = corner(side), b = corner(side + 1), at = (i: number, j: number) => [(a.x * i + b.x * j) / FINE, 0, (a.y * i + b.y * j) / FINE];
    for (let i = 0; i < FINE; i++) for (let j = 0; j < FINE - i; j++) {
      points.push(...at(i, j), ...at(i, j + 1), ...at(i + 1, j));
      if (i + j < FINE - 1) points.push(...at(i + 1, j), ...at(i, j + 1), ...at(i + 1, j + 1));
    }
    for (let i = 0; i < FINE; i++) {
      const p = at(FINE - i, i), q = at(FINE - i - 1, i + 1), low = (v: number[]) => [v[0], -THICK, v[2]];
      points.push(...p, ...q, ...low(q), ...p, ...low(q), ...low(p));
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.computeVertexNormals();
  return geometry;
}
const GEOMETRY = tileGeometry();

const f = (n: number) => n.toFixed(6);
// the same formulas as in lines.ts
const SHARED = `
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y); }
  vec2 way(float side) { float a = side * ${f(Math.PI / 3)}; return vec2(cos(a), sin(a)); }
  float toPath(vec2 p, vec2 ends, float end) {
    if (ends.x < -.5) return 9.;
    vec2 d = way(ends.x);
    if (ends.y < -.5) return length(p - d * max(end, dot(p, d)));
    float k = mod(ends.y - ends.x + 6., 6.);
    if (abs(k - 3.) < .5) return abs(d.x * p.y - d.y * p.x);
    return abs(length(p - way(k < 3. ? ends.x + 1. : ends.x - 1.) * ${f(2 * INNER)}) - ${f(INNER * Math.sqrt(3))});
  }
  float toRiver(vec2 p, vec2 w, vec2 ends) {
    float d = toPath(p, ends, ${f(END.river)});
    if (ends.x > -.5 && ends.y < -.5) d = min(d, length(p) - ${f(POND - RIVER)});
    return d + (noise(w * 1.7) - .5) * .16;
  }`;

function groundShader(shader: THREE.WebGLProgramParametersWithUniforms) {
  Object.assign(shader.uniforms, PAINT);
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>
      attribute vec3 ownA, ownB, nextA, nextB; attribute vec4 lines;
      varying vec2 vP, vW; varying float vTop; flat varying vec3 vOwnA, vOwnB, vNextA, vNextB; flat varying vec4 vLines;
      ${SHARED}`)
    .replace('#include <begin_vertex>', `
      vec3 transformed = position;
      vP = position.xz; vW = (modelMatrix * instanceMatrix * vec4(position, 1.)).xz; vTop = position.y;
      vOwnA = ownA; vOwnB = ownB; vNextA = nextA; vNextB = nextB; vLines = lines;
      if (position.y > -.01) transformed.y -= .2 * (1. - smoothstep(${f(RIVER - .08)}, ${f(RIVER + .2)}, toRiver(vP, vW, lines.xy)));`);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>
      uniform vec3 meadow, field, forest, water, road, sand;
      varying vec2 vP, vW; varying float vTop; flat varying vec3 vOwnA, vOwnB, vNextA, vNextB; flat varying vec4 vLines;
      ${SHARED}
      vec3 share; // of meadow, field and forest
      void count(float kind, vec2 q, vec2 at) {
        if (kind < -.5) return;
        vec2 d = q - at; float w = exp(-3.5 * dot(d, d));
        if (kind < .5) share.x += w; else if (kind < 1.5) share.y += w; else share.z += w;
      }
      vec3 groundColor() {
        float rough = noise(vW * 5.), wide = noise(vW * .8 + 7.);
        vec2 q = vP + (vec2(noise(vW * 1.6), noise(vW * 1.6 + 31.)) - .5) * .8;
        share = vec3(0.);
        for (int i = 0; i < 3; i++) {
          float s = float(i);
          count(vOwnA[i], q, way(s) * ${f(INNER * .72)}); count(vOwnB[i], q, way(s + 3.) * ${f(INNER * .72)});
          count(vNextA[i], q, way(s) * ${f(INNER * 1.28)}); count(vNextB[i], q, way(s + 3.) * ${f(INNER * 1.28)});
        }
        share = pow(share / (share.x + share.y + share.z), vec3(5.));
        share /= share.x + share.y + share.z;
        float furrow = .5 + .5 * sin(vP.y * ${f(2 * Math.PI / .34)});
        vec3 c = meadow * (.93 + .14 * wide) * share.x + field * (.86 + .16 * furrow) * share.y + forest * (.86 + .2 * wide) * share.z;
        c *= .97 + .06 * rough;
        if (vTop < -.01) return c * .9;
        float r = toPath(vP, vLines.zw, ${f(END.road)}) + (noise(vW * 3.5) - .5) * .09;
        c = mix(road * (.94 + .1 * rough), c, smoothstep(${f(ROAD - .03)}, ${f(ROAD + .05)}, r));
        float w = toRiver(vP, vW, vLines.xy);
        c = mix(sand * (.95 + .1 * rough), c, smoothstep(${f(RIVER + .1)}, ${f(RIVER + .2)}, w));
        // water: darker in the middle, a light rim that breathes, slow glints
        vec3 wet = mix(water * .8, water * 1.08, smoothstep(0., ${f(RIVER)}, w));
        wet = mix(wet, vec3(.9, .97, .95), .5 * smoothstep(.055, .02, abs(w - ${f(RIVER - .03)} + .02 * sin(time * .9 + wide * 20.))));
        wet += .16 * smoothstep(.7, .85, noise(vW * vec2(2.2, 5.) + vec2(time * .16, time * .1))) * smoothstep(.35, .2, w);
        return mix(wet, c, smoothstep(${f(RIVER)}, ${f(RIVER + .03)}, w));
      }`)
    .replace('#include <color_fragment>', 'diffuseColor.rgb = groundColor();');
}

export function createGround(parent: THREE.Object3D, fade: { value: number }, capacity: number) {
  const material = prepare(new THREE.MeshStandardMaterial({ roughness: .95, flatShading: true }), fade, groundShader, 'ground');
  const pool = new Pool(parent, GEOMETRY, material, { ownA: 3, ownB: 3, nextA: 3, nextB: 3, lines: 4 }, { cast: false, receive: true }, capacity);
  const matrix = new THREE.Matrix4();
  return {
    add(tile: Tile): number {
      const slot = pool.add(), own = tile.map(s => KINDS.indexOf(s.ground));
      pool.write('ownA', slot, own.slice(0, 3));
      pool.write('ownB', slot, own.slice(3));
      pool.write('lines', slot, [...endsOf(tile, 'river'), ...endsOf(tile, 'road')]);
      this.neighbours(slot, Array(6).fill(null));
      return slot;
    },
    // what lies across every side, null: nothing yet
    neighbours(slot: number, grounds: (Ground | null)[]) {
      const next = grounds.map(g => g ? KINDS.indexOf(g) : -1);
      pool.write('nextA', slot, next.slice(0, 3));
      pool.write('nextB', slot, next.slice(3));
    },
    move(slot: number, x: number, y: number, z: number, rot: number) {
      pool.write('matrix', slot, matrix.makeRotationY(rot).setPosition(x, y, z).elements);
    },
    clear() { pool.clear(); },
    flush() { pool.flush(); },
  };
}
