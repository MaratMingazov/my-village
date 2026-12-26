// The top of the tiles: meadow, forest floor, mountains, rivers and lakes. Drawn on the graphics card, its shape comes from terrain.ts.
import * as THREE from 'three';
import { SIZE } from '../game/hex';
import type { Tile } from '../game/tiles';
import { Pool, prepare } from './instances';
import type { Seasons } from './seasons';
import { kindOf, LAND, NOISE, pack, RIVER, riverEnds, SPRING, type Around } from './terrain';

// summer colors, the other seasons are in seasons.ts
const COLORS = { meadow: '#8db453', forest: '#5f8f45', rock: '#a59b8d', water: '#5fb0c0', sand: '#cbb98a' };
const PAINT = Object.fromEntries(Object.keys(COLORS).map(name => [name, { value: new THREE.Color() }]));
export function paintGround(seasons: Seasons) { for (const [name, summer] of Object.entries(COLORS)) seasons.tile(PAINT[name].value, summer); }

const FINE = 8; // how finely a side of the tile is divided, for the slopes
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

function shape(shader: THREE.WebGLProgramParametersWithUniforms) {
  Object.assign(shader.uniforms, PAINT, { noiseTable: NOISE });
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>
      attribute vec4 grounds; attribute vec4 inner;
      varying vec2 vP, vW; varying float vTop, vHeight; flat varying vec2 vAx, vAz; flat varying vec4 vGrounds; flat varying vec4 vInner;
      ${LAND}`)
    .replace('#include <begin_vertex>', `
      vec3 transformed = position;
      mat4 place = modelMatrix * instanceMatrix;
      vP = position.xz; vW = (place * vec4(position, 1.)).xz; vTop = position.y; vHeight = 0.;
      vAx = place[0].xz; vAz = place[2].xz; vGrounds = grounds; vInner = inner;
      if (position.y > -.01) transformed.y = vHeight = landAt(vP, vW, vAx, vAz, grounds, inner).height;`);
}
function color(shader: THREE.WebGLProgramParametersWithUniforms) {
  shape(shader);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>
      uniform vec3 meadow, forest, rock, water, sand; uniform float snow;
      varying vec2 vP, vW; varying float vTop, vHeight; flat varying vec2 vAx, vAz; flat varying vec4 vGrounds; flat varying vec4 vInner;
      ${LAND}
      vec3 groundColor() {
        float rough = noise(vW * 5.), wide = noise(vW * .8 + 7.);
        Land land = landAt(vP, vW, vAx, vAz, vGrounds, vInner);
        vec4 share = kinds / max(1e-20, dot(kinds, vec4(1.))); // without the emptiness around the island
        // a mountain is green at its foot, then bare, then white
        vec3 stone = mix(forest * .95, rock * (.88 + .24 * wide), smoothstep(.12, .42, vHeight + rough * .16));
        stone = mix(stone, vec3(.9, .94, .98), smoothstep(1.75 - snow * 1.1, 1.85 - snow * 1.1, vHeight + rough * .3));
        vec3 c = meadow * (.93 + .14 * wide) * share.x + forest * (.86 + .2 * wide) * share.y + stone * share.z + sand * share.w;
        c *= .97 + .06 * rough;
        if (vTop < -.01) return c * .9;
        float w = land.shore;
        vec3 bank = sand;
        bool spring = isSpring(vInner);
        vec2 at = spring ? onRiver(vP, vInner) : vec2(9.);
        if (spring) bank = mix(rock * .85, sand, smoothstep(.3, .8, at.x)); // stones around the pool
        c = mix(bank * (.95 + .1 * rough), c, smoothstep(${f(RIVER + .1)}, ${f(RIVER + .2)}, w));
        // water: darker in the middle, a light rim that breathes, slow glints
        vec3 wet = mix(water * .8, water * 1.08, smoothstep(0., ${f(RIVER)}, w));
        wet = mix(wet, vec3(.9, .97, .95), .5 * smoothstep(.055, .02, abs(w - ${f(RIVER - .03)} + .02 * sin(time * .9 + wide * 20.))));
        wet += .16 * smoothstep(.7, .85, noise(vW * vec2(2.2, 5.) + vec2(time * .16, time * .1))) * smoothstep(.35, .2, w);
        c = mix(wet, c, smoothstep(${f(RIVER)}, ${f(RIVER + .03)}, w));
        if (spring) { // the water falls down the cliff and foams below
          float streaks = noise(vec2(at.y * 24., vHeight * 2.5 + at.x * 1.5 + time * 2.6)), wide = ${f(SPRING.fall)} + .05 * (noise(vec2(vHeight * 3. + at.x * 3., 4.)) - .5);
          float fall = smoothstep(wide, wide - .03, abs(at.y)) * smoothstep(-1., -.94, at.x) * smoothstep(-.34, -.4, at.x);
          float foam = smoothstep(.34, .1, length((at - vec2(-.36, 0.)) * vec2(1., .8)) + .16 * noise(vP * 9. + time * .9)) * step(-.42, at.x);
          c = mix(c, mix(mix(water, vec3(.93, .98, 1.), .3), vec3(.93, .98, 1.), smoothstep(.2, .65, streaks)), fall);
          c = mix(c, vec3(.93, .98, 1.), foam * .8);
        }
        return c;
      }`)
    .replace('#include <color_fragment>', 'diffuseColor.rgb = groundColor();');
}

export function createGround(parent: THREE.Object3D, fade: { value: number }, capacity: number) {
  const material = prepare(new THREE.MeshStandardMaterial({ roughness: .95, flatShading: true, shadowSide: THREE.DoubleSide }), fade, color, 'ground');
  const shadow = prepare(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), fade, shape, 'ground shadow'); // mountains throw shadows
  const pool = new Pool(parent, GEOMETRY, material, { grounds: 4, inner: 4 }, { cast: true, receive: true }, capacity, shadow);
  const matrix = new THREE.Matrix4();
  return {
    add: () => pool.add(),
    describe(slot: number, tile: Tile, { next, left, right, mouths }: Around) {
      pool.write('grounds', slot, [tile.sides.map(kindOf), next, left, right].map(pack));
      pool.write('inner', slot, [...riverEnds(tile), mouths, tile.heart ? kindOf(tile.heart) : -1]);
    },
    move(slot: number, x: number, y: number, z: number, rot: number) {
      pool.write('matrix', slot, matrix.makeRotationY(rot).setPosition(x, y, z).elements);
    },
    clear() { pool.clear(); },
    flush() { pool.flush(); },
  };
}
