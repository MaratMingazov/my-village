// Water that falls: from the cliff of a spring into its pool, and from a river over the end of the island into the air.
// All waterfalls are one mesh: a curved sheet, some foam and drops. The graphics card moves them.
// Only the thin sheet is transparent: it covers few pixels. Mist of many transparent layers would be slow on phones.
import * as THREE from 'three';
import { INNER, SIDES } from '../game/hex';
import { Pool, prepare } from './instances';
import { PAINT } from './paint';
import { landAt, NOISE, NOISE_CODE, NONE, riverEnds, SPRING, way, type Site } from './terrain';
import { trialWater } from './water';

const OVER = { reach: 1, drop: 3.3, wide: .33 }; // over the end of the island: how far out, how deep and half how wide it falls
const GROW = 1.1; // seconds until the water of a new waterfall has come down

/* ───────── The shape ───────── */
// piece: 0 sheet, 1 foam, 2 drop, then its phase, direction and size. In the sheet position is: across -1..1, down -.25..1
function fallGeometry() {
  const points: number[] = [], normals: number[] = [], pieces: number[] = [], index: number[] = [], ACROSS = 10, DOWN = 14;
  for (let j = 0; j <= DOWN; j++) for (let i = 0; i <= ACROSS; i++) {
    points.push(i / ACROSS * 2 - 1, j / DOWN * 1.25 - .25, 0); normals.push(1, 0, 0); pieces.push(0, 0, 0, 0);
    if (i < ACROSS && j < DOWN) { const a = j * (ACROSS + 1) + i, b = a + ACROSS + 1; index.push(a, a + 1, b, a + 1, b + 1, b); }
  }
  const add = (ball: THREE.BufferGeometry, piece: number[]) => {
    const { position } = ball.attributes, from = points.length / 3;
    for (let i = 0; i < position.count; i++) { const p = [position.getX(i), position.getY(i), position.getZ(i)]; points.push(...p); normals.push(...p); pieces.push(...piece); index.push(from + i); }
  };
  const foam = new THREE.IcosahedronGeometry(1, 1), drop = new THREE.OctahedronGeometry(1);
  for (let i = 0; i < 9; i++) add(foam, [1, i / 9, i * 2.4, .045 + .015 * (i % 3)]);
  for (let i = 0; i < 12; i++) add(drop, [2, (i * .618) % 1, i * 2.4, .018 + .006 * (i % 3)]);
  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(index);
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('piece', new THREE.Float32BufferAttribute(pieces, 4));
  return geometry;
}
const GEOMETRY = fallGeometry();

// fall: reach, drop, half of the width, 1 for the end of the island, flow: how far down the water has come. +x is where the river goes
const change = (shader: THREE.WebGLProgramParametersWithUniforms) => {
  Object.assign(shader.uniforms, { water: PAINT.water, waterKind: trialWater, noiseTable: NOISE });
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>
      attribute vec4 piece; attribute vec4 fall; attribute float flow; uniform float time; varying vec4 vAt; varying vec2 vOver; varying float vFace; varying vec3 vAcross;
      ${NOISE_CODE}`)
    .replace('#include <beginnormal_vertex>', `
      vec3 spot, objectNormal = normal;
      float reach = fall.x, drop = fall.y, wide = fall.z, over = fall.w, last = sqrt(drop) * .8, own = instanceMatrix[3].x * 3.7 + instanceMatrix[3].z; // last: seconds it takes to fall
      vOver = vec2(over, own);
      if (piece.x < .5) {
        float u = position.x, p = position.y, t = p * last - time, along = max(p, 0.);
        float w = wide * (1. - .22 * smoothstep(0., .35, p) + .4 * along * along) * (1. + .14 * (noise(vec2(own, t * 2.)) - .5));
        vec2 way = normalize(p < 0. ? vec2(1., 0.) : vec2(reach, -2. * drop * p)), out_ = vec2(-way.y, way.x);
        float thick = (1. - u * u) * w * .55 * smoothstep(-.2, .25, p) + .3 * wide * (noise(vec2(u * 4. + own, t * 2.2)) - .5) * smoothstep(-.1, .2, p);
        spot = vec3((p < 0. ? p * mix(.8, .3, over) : reach * p) + out_.x * thick, -drop * along * along + out_.y * thick, u * w);
        objectNormal = normalize(vec3(out_, u * 1.1));
        vAt = vec4(u * wide, p, t, p - flow * 1.05);
      } else {
        float age = fract(piece.y + time / (piece.x < 1.5 ? 1.5 : 1.1)), a = piece.z + own, size = piece.w * smoothstep(.85, 1., flow);
        if (over > .5) { // parts of the sheet that have come loose
          float p = (piece.x < 1.5 ? .5 : .3) + .65 * age;
          spot = vec3(reach * p + .1 * cos(a), -drop * p * p, sin(a) * wide * (piece.x < 1.5 ? .75 : 1.3));
          size *= (piece.x < 1.5 ? .75 : 1.2) * sin(3.14 * age);
        } else if (piece.x < 1.5) { // foam comes up where the water hits the pool
          spot = vec3(reach + .16 * cos(a) * (.3 + age), -drop + .11 * sin(3.14 * age), .26 * sin(a) * (.3 + age));
          size *= sin(3.14 * age);
        } else { // splashes
          spot = vec3(reach + .1 + .34 * abs(cos(a)) * age, -drop + 1.3 * age * (1. - age), .4 * sin(a) * age);
          size *= 1. - age * age;
        }
        spot += position * size * vec3(1., 1. + 1.3 * over, 1.); // drops in the air are long
        vAt = vec4(0., 9., 0., -1.);
      }`)
    .replace('#include <begin_vertex>', 'vec3 transformed = spot;')
    .replace('#include <project_vertex>', `#include <project_vertex>
      vAcross = (modelViewMatrix * instanceMatrix * vec4(0., 0., 1., 0.)).xyz;
      vFace = abs(dot(normalize(transformedNormal), normalize(mvPosition.xyz)));`);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>
      uniform vec3 water; uniform int waterKind; varying vec4 vAt; varying vec2 vOver; varying float vFace; varying vec3 vAcross;
      ${NOISE_CODE}
      const vec3 FOAM = vec3(.9, .97, .95);
      vec4 fallColor() {
        if (vAt.y > 5.) return vec4(mix(water * 1.3, FOAM, vOver.x > .5 ? .35 : .6), .9);
        float u = vAt.x, p = vAt.y, t = vAt.z;
        if (vAt.w > 0. || vOver.x > .5 && noise(vec2(u * 15. + vOver.y, t * 4.)) < smoothstep(.4, 1., p)) discard; // it tears apart in the air
        float threads = noise(vec2(u * 34. + vOver.y, t * 1.6)), fine = noise(vec2(u * 70. + 7., t * 3.4)), wide = noise(vec2(u * 11. + 3., t * 1.1));
        float side = 1. - vFace; // where the sheet bends away one looks through more water
        float end = smoothstep(.72, 1., p) * (1. - .6 * vOver.x); // it breaks up at the end
        vec3 light = water * vec3(1.2, 1.45, 1.5), deep = water * vec3(.4, .85, 1.05);
        if (waterKind == 3) {
          float white = smoothstep(.66, .7, threads + .3 * end);
          return vec4(mix(mix(water * vec3(.7, .9, .95), light, smoothstep(.5, .54, wide)), FOAM, white), mix(.85, 1., white));
        }
        if (waterKind == 0) return vec4(mix(mix(water, FOAM, .3), FOAM, smoothstep(.2, .65, threads)), 1.);
        float white = min(1., .85 * smoothstep(.58, .8, threads * .55 + fine * .45 + .1 * wide) + .7 * end * smoothstep(.3, .7, fine + .4 * end));
        vec3 c = mix(mix(waterKind == 2 ? water : light, deep, smoothstep(.3, .75, wide)), light * 1.15, .5 * side);
        if (waterKind != 1) white = min(1., white + .8 * smoothstep(.84, .93, noise(vec2(u * 38. + 3., t * 7.)))); // drops that catch the light
        return vec4(mix(c, FOAM, white), min(1., mix(waterKind == 2 ? .72 : .58, .88, side * side) + white * .75));
      }`)
    .replace('#include <color_fragment>', 'diffuseColor = fallColor();')
    // the light slides over the ripples of the sheet
    .replace('#include <normal_fragment_maps>', 'if (vAt.y < 5.) normal = normalize(normal + .9 * (noise(vec2(vAt.x * 26. + 5., vAt.z * 2.)) - .5) * normalize(vAcross));');
};

/* ───────── The waterfalls of a set of tiles ───────── */
// side: over which side of the tile, -1 for a spring, x, y, z: where the water begins to fall, on the tile
interface Fall { side: number; slot: number; x: number; y: number; z: number; turn: number; flow: number }
export type Falls = Fall[];

export function createFalls(parent: THREE.Object3D, fade: { value: number }, overEnds: boolean) { // overEnds: do rivers fall from the end of the island
  const material = prepare(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, transparent: true }), fade, change, 'fall');
  const pool = new Pool(parent, GEOMETRY, material, { fall: 4, flow: 1 }, { cast: false, receive: true }, 16), matrix = new THREE.Matrix4(), growing = new Set<Fall>();

  function begin(site: Site, side: number, instant: boolean): Fall {
    const [a] = riverEnds(site.tile), spring = side < 0, [dx, dz] = way(spring ? a : side), at = spring ? SPRING.lip : INNER;
    const fall: Fall = { side, slot: pool.add(), x: dx * at, y: 0, z: dz * at, turn: -(spring ? a : side) * Math.PI / 3, flow: instant ? 1 : 0 };
    pool.write('flow', fall.slot, [fall.flow]);
    if (!instant) growing.add(fall);
    return fall;
  }
  return {
    // The land has changed: which waterfalls are there now, and how high. Returns them
    level(falls: Falls, site: Site, instant: boolean): Falls {
      const { tile, around } = site, [a, b] = riverEnds(tile);
      const sides = [...a >= 0 && b < 0 ? [-1] : [], ...overEnds ? SIDES.filter(i => tile.sides[i].river && around.next[i] === NONE) : []];
      for (const fall of falls) if (!sides.includes(fall.side)) { pool.remove(fall.slot); growing.delete(fall); }
      return sides.map(side => {
        const fall = falls.find(fall => fall.side === side) ?? begin(site, side, instant), { slot, x, z } = fall;
        if (side < 0) {
          fall.y = landAt(site, x * 1.1, z * 1.1).height + .02;
          pool.write('fall', slot, [SPRING.land - SPRING.lip, fall.y + .15, SPRING.fall, 0]);
        } else {
          fall.y = -.19;
          pool.write('fall', slot, [OVER.reach, OVER.drop, OVER.wide, 1]);
        }
        return fall;
      });
    },
    move(falls: Falls, x: number, y: number, z: number, rot: number) {
      const c = Math.cos(rot), s = Math.sin(rot);
      for (const fall of falls) pool.write('matrix', fall.slot, matrix.makeRotationY(rot + fall.turn).setPosition(x + fall.x * c + fall.z * s, y + fall.y, z - fall.x * s + fall.z * c).elements);
    },
    update(dt: number) {
      for (const fall of growing) {
        fall.flow = Math.min(1, fall.flow + dt / GROW);
        pool.write('flow', fall.slot, [fall.flow]);
        if (fall.flow === 1) growing.delete(fall);
      }
      pool.flush();
    },
    clear() { pool.clear(); growing.clear(); },
  };
}
