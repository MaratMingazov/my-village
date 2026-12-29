// What grows on a meadow: every blade is only five numbers, the graphics card gives it its shape, its color and the wind.
// Every tile has its own small meshes, so tiles that are not seen cost nothing.
import * as THREE from 'three';
import { fromWorld, INNER } from '../game/hex';
import { seedOf } from '../game/random';
import { groundOf } from '../game/tiles';
import { prepare, type Fade } from './instances';
import { PHONE } from './quality';
import type { Seasons } from './seasons';
import { kindOf, KINDS, landAt, NOISE, type Site } from './terrain';

export type Grass = 'wild' | 'wheat'; // wheat is only in the gallery, it waits for the barn
export const trialGold = { value: 0 }; // 1 when the sun gilds the waves

/* ───────── The life of a meadow. age: in steps, returns how high something is, 0..1 ───────── */
const ease = (t: number) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };
// bare at first, then the grass comes and stays
export const grassAt = (age: number) => ease((age - 8) / 27);
// Flowers come and wither again and again. Every tile (number) has its own times, and it does not bloom every time
export function bloomAt(age: number, number: number): number {
  const own = seedOf(number, 11, 4), since = age - 60 - own() * 40, period = 95 + own() * 50, times = Math.floor(since / period), t = since - times * period;
  return since < 0 || seedOf(number, times, 12)() > .65 ? 0 : ease(t / 12) * (1 - ease((t - 48) / 14));
}
const wheatAt = (age: number) => .28 + .72 * Math.min(1, age / 26);

const DENSE = PHONE ? .5 : 1; // how many of the blades are drawn
const HUES = ['#fff6e2', '#f2a7bd', '#ffd45e', '#b79be8', '#ef6f5e'].map(c => new THREE.Color(c));

// summer colors, the other seasons are in seasons.ts
const COLORS = { grass: { root: '#1f4a22', tip: '#7fb548', ear: '#ffffff' }, wheat: { root: '#cfae58', tip: '#e2b64f', ear: '#ecc766' } };
const paints = (kind: keyof typeof COLORS) => Object.fromEntries(Object.keys(COLORS[kind]).map(name => [name, { value: new THREE.Color() }])) as Record<'root' | 'tip' | 'ear', { value: THREE.Color }>;
const PAINT = { grass: paints('grass'), wheat: paints('wheat') };
export function paintMeadow(seasons: Seasons) {
  for (const kind of ['grass', 'wheat'] as const) for (const name of ['root', 'tip', 'ear'] as const) seasons.part(PAINT[kind][name].value, { c: COLORS[kind][name], kind });
  PAINT.wheat.root.value.multiplyScalar(.5);
}

/* ───────── Shapes ───────── */
type Add = (x: number, y: number, z: number, tone: number) => number;
// A blade that gets thinner to its end. x: across, y: up, tone: 0 at the foot, 1 at the end, 2: an ear or petals, 3: the middle of a flower
function shape(rows: number[], more?: (add: Add, index: number[]) => void) {
  const points: number[] = [], tones: number[] = [], index: number[] = [];
  const add: Add = (x, y, z, tone) => { points.push(x, y, z); tones.push(tone); return tones.length - 1; };
  rows.forEach((wide, i) => {
    const y = i / rows.length, a = add(-wide / 2, y, 0, y), b = add(wide / 2, y, 0, y);
    if (i) index.push(a - 2, b - 2, b, a - 2, b, a);
  });
  const top = add(0, 1, 0, 1);
  index.push(top - 2, top - 1, top);
  more?.(add, index);
  return { index: new THREE.Uint16BufferAttribute(index, 1), position: new THREE.Float32BufferAttribute(points, 3), tone: new THREE.Float32BufferAttribute(tones, 1) };
}
const BLADE = shape([1, .86, .55]);
const EAR = shape([.5, .4], (add, index) => {
  for (const [x, z] of [[1.5, 0], [0, 1.5]]) {
    const [a, b, c, d] = [add(0, .66, 0, 2), add(-x, .81, -z, 2), add(x, .81, z, 2), add(0, 1.08, 0, 2)];
    index.push(a, c, b, b, c, d);
  }
});
const FLOWER = shape([.5, .4], (add, index) => {
  for (let i = 0; i < 5; i++) {
    const at = (a: number, far: number, y: number, tone: number) => add(Math.cos(i * 1.2566 + a) * far, y, Math.sin(i * 1.2566 + a) * far, tone);
    const [a, b, c, d] = [at(0, .3, 1, 2), at(-.5, 1.9, 1.05, 2), at(.5, 1.9, 1.05, 2), at(0, 2.9, 1.03, 2)], [e, f, g] = [at(0, .95, 1.08, 3), at(1.2566, .95, 1.08, 3), add(0, 1.12, 0, 3)];
    index.push(a, b, c, c, b, d, e, f, g);
  }
});

/* ───────── What a field is made of ───────── */
// high, thick: size of a blade, droop: how much it bends by itself, where: in the world, does one stand there, grows: how high it is at which age
interface Sort { name: string; shape: ReturnType<typeof shape>; points: number[][]; high: number; thick: number; droop: number; paint: keyof typeof PAINT; hues?: true; grows: (age: number, number: number) => number; where?: (x: number, z: number) => boolean }

// Points all over a tile: x, z, turn and height. The same for all tiles, nobody sees that. Mixed, so any part of them is spread evenly too
function pattern(many: number, seed: number, stands = (_x: number, _z: number) => true) {
  const r = seedOf(seed, 7, 7), step = Math.sqrt(6 * INNER / many), points: number[][] = [];
  for (let x = -2; x < 2; x += step) for (let z = -2; z < 2; z += step) {
    const point = [x + r() * step, z + r() * step, r() * 6.28, .75 + r() * .5], at = fromWorld(point[0], point[1]);
    if (at.q === 0 && at.r === 0 && stands(point[0], point[1])) points.push([...point, r()]);
  }
  return points.sort((a, b) => a[4] - b[4]).slice(0, Math.ceil(points.length * DENSE));
}
const rows = (x: number, z: number) => { const at = (x * .5 + z * .87) / .433; return at - Math.floor(at) < .5; };
const CARPET: Sort = { name: 'grass', shape: BLADE, points: pattern(1500, 3), high: .38, thick: .062 / Math.sqrt(DENSE), droop: .35, paint: 'grass', grows: grassAt };
const BLOOM: Sort = { name: 'flowers', shape: FLOWER, points: pattern(150, 5), high: .47, thick: .034, droop: .2, paint: 'grass', hues: true, grows: bloomAt, where: (x, z) => Math.sin(x * 1.1 + 2) + Math.sin(z * 1.3 + x * .5) > .1 };
const SOWN: Sort = { name: 'wheat', shape: EAR, points: pattern(1100, 8, rows), high: .72, thick: .042, droop: .06, paint: 'wheat', grows: wheatAt };
const SORTS: Record<Grass, Sort[]> = { wild: [CARPET, BLOOM], wheat: [SOWN] };

function materialOf({ name, thick, droop, paint, hues }: Sort, fade: Fade) {
  return prepare(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), fade, shader => {
    Object.assign(shader.uniforms, PAINT[paint], { noiseTable: NOISE, gold: trialGold, thick: { value: thick }, droop: { value: droop } });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec4 blade; attribute float ground; attribute float tone; ${hues ? 'attribute vec3 hue; varying vec3 vHue;' : ''}
        uniform float time, snow, thick, droop; uniform sampler2D noiseTable; varying float vTone, vGust, vWide;`)
      .replace('#include <project_vertex>', `
        vec3 foot = (modelMatrix * vec4(blade.x, ground, blade.y, 1.)).xyz;
        float size = length(modelMatrix[0].xyz), grown = length(modelMatrix[1].xyz); // a young field is a flat one
        // gusts go over the land as waves
        float gust = .5 + .5 * sin(time * 1.15 - foot.x * .75 - foot.z * .4 + 1.2 * sin(foot.z * .5 + foot.x * .2));
        float high = blade.w * grown * (.72 + .5 * texture2D(noiseTable, foot.xz * .011).r) * (1. - ${hues ? '1.' : paint === 'wheat' ? '.65' : '.45'} * snow);
        float y = position.y, c = cos(blade.z), s = sin(blade.z);
        vec2 lean = vec2(c, s) * droop + vec2(.88, .47) * (gust * gust * .75 + .12 * sin(time * 3.1 + foot.x * 2.3 + foot.z * 1.7)) * (1. - .7 * snow);
        float far = min(1., length(lean));
        foot += vec3(-s * position.x + c * position.z, 0., c * position.x + s * position.z) * thick * size * min(1., high * 4.);
        foot += vec3(lean.x * y, 1. - .35 * far * far * y, lean.y * y) * y * high;
        vec4 mvPosition = viewMatrix * vec4(foot, 1.);
        gl_Position = projectionMatrix * mvPosition;
        vTone = tone; vGust = gust * y; vWide = texture2D(noiseTable, foot.xz * .006 + .4).r; ${hues ? 'vHue = hue;' : ''}
        vNormal = normalize(mat3(viewMatrix) * normalize(vec3(lean.x * .55 * y, 1., lean.y * .55 * y)));`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform vec3 root, tip, ear; uniform float gold; varying float vTone, vGust, vWide; ${hues ? 'varying vec3 vHue;' : ''}`)
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);') // both sides of a blade get the same light
      .replace('#include <color_fragment>', `
        diffuseColor.rgb = vTone > 2.5 ? vec3(1., .74, .2) : vTone > 1.5 ? ${hues ? 'vHue' : 'ear'} * (.95 + .2 * vGust)
          : mix(root, tip, smoothstep(0., 1., vTone)) * (.86 + .28 * vWide) * (1. + .2 * vGust);`)
      .replace('#include <opaque_fragment>', `
        #if NUM_DIR_LIGHTS > 0
          float end = min(1., vTone);
          outgoingLight += gold * ${paint === 'grass' ? '1.' : '0.'} * directionalLights[0].color * vec3(.2, .17, .035) * end * end * (.12 + vGust * vGust);
        #endif
        #include <opaque_fragment>`);
  }, `meadow ${name}`);
}

/* ───────── The fields of a set of tiles ───────── */
interface Part { sort: Sort; mesh: THREE.Mesh<THREE.InstancedBufferGeometry>; size: number; goal: number } // size: 0..1, how high it is now, goal: how high it should be
export interface Field { parts: Part[]; age: number; number: number } // age: in steps, number: of the tile
const NEAR = new THREE.Sphere(new THREE.Vector3(), 2.9), MEADOW = KINDS.indexOf('meadow');
const CELL = .36, WIDE = 12, START = -CELL * (WIDE - 1) / 2; // a coarse net over the tile: the land is only looked at there
const fits = new Float32Array(WIDE * WIDE), heights = new Float32Array(WIDE * WIDE);
const grow = ({ parts, age, number }: Field) => { for (const part of parts) part.goal = part.sort.grows(age, number); };
// what has not grown yet or has withered costs nothing
function raise({ mesh, size }: Part) { mesh.scale.y = Math.max(.001, size); mesh.visible = size > .01 && mesh.geometry.instanceCount > 0; }

export function createMeadow(parent: THREE.Object3D, fade: Fade) {
  const all = new Set<Field>(), group = new THREE.Group(), materials = new Map<Sort, THREE.Material>(), free = new Map<Sort, Part[]>();
  parent.add(group);

  function partOf(sort: Sort): Part {
    const old = free.get(sort)?.pop();
    if (old) { group.add(old.mesh); return old; }
    if (!materials.has(sort)) materials.set(sort, materialOf(sort, fade));
    const geometry = new THREE.InstancedBufferGeometry(), many = sort.points.length;
    geometry.setIndex(sort.shape.index);
    geometry.setAttribute('position', sort.shape.position);
    geometry.setAttribute('normal', sort.shape.position); // the real ones are made on the graphics card
    geometry.setAttribute('tone', sort.shape.tone);
    for (const [name, size] of [['blade', 4], ['ground', 1], ...(sort.hues ? [['hue', 3]] : [])] as [string, number][]) geometry.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(many * size), size));
    geometry.boundingSphere = NEAR;
    const mesh = new THREE.Mesh(geometry, materials.get(sort)!);
    group.add(mesh);
    return { sort, mesh, size: 0, goal: 0 };
  }
  function remove(field: Field) {
    for (const part of field.parts) {
      group.remove(part.mesh);
      free.set(part.sort, [...free.get(part.sort) ?? [], part]);
    }
    all.delete(field);
  }

  return {
    add(grass: Grass, number: number, age: number): Field {
      const field = { parts: SORTS[grass].map(partOf), age, number };
      grow(field);
      for (const part of field.parts) part.size = part.goal;
      all.add(field);
      return field;
    },
    remove,
    // grows where the meadow is now, and ends softly at the water, the trees and the rocks
    level(field: Field, site: Site, yard = 0) { // yard: how far from the middle nothing grows, somebody has built there
      const { tile, around } = site, any = [...tile.sides, ...tile.heart ? [tile.heart] : []].some(patch => groundOf(patch) === 'meadow') || around.next.includes(kindOf({ relief: 'plain', cover: 'grass' }));
      if (!any) { for (const part of field.parts) { part.mesh.geometry.instanceCount = 0; raise(part); } return; }
      for (let j = 0; j < WIDE; j++) for (let i = 0; i < WIDE; i++) {
        const land = landAt(site, START + i * CELL, START + j * CELL);
        const open = yard ? (Math.hypot(START + i * CELL, START + j * CELL) - yard) * 3 : 1;
        fits[j * WIDE + i] = Math.min(open, (land.share[MEADOW] - .52) * 5, (land.shore - .64) * 9);
        heights[j * WIDE + i] = land.height;
      }
      const c = Math.cos(site.rot), s = Math.sin(site.rot);
      for (const part of field.parts) {
        const { sort, mesh } = part;
        const { blade, ground, hue } = mesh.geometry.attributes as Record<string, THREE.InstancedBufferAttribute>;
        let n = 0;
        for (const [x, z, turn, high, luck] of sort.points) {
          const u = (x - START) / CELL, v = (z - START) / CELL, i = Math.min(WIDE - 2, Math.max(0, Math.floor(u))), j = Math.min(WIDE - 2, Math.max(0, Math.floor(v))), p = u - i, q = v - j, at = j * WIDE + i;
          const mix = (net: Float32Array) => (net[at] * (1 - p) + net[at + 1] * p) * (1 - q) + (net[at + WIDE] * (1 - p) + net[at + WIDE + 1] * p) * q;
          const fit = Math.min(1, mix(fits));
          if (fit < .15) continue;
          const wx = site.x + x * c + z * s, wz = site.z - x * s + z * c;
          if (sort.where && !sort.where(wx, wz)) continue;
          blade.setXYZW(n, x, z, turn, sort.high * high * (.45 + .55 * fit));
          ground.setX(n, mix(heights));
          if (hue) { const color = HUES[Math.floor((Math.sin(wx * .9) + Math.cos(wz * 1.1) + 2) / 4 * HUES.length + luck * 1.6) % HUES.length]; hue.setXYZ(n, color.r, color.g, color.b); }
          n++;
        }
        mesh.geometry.instanceCount = n;
        raise(part);
        for (const attribute of [blade, ground, hue]) if (attribute) attribute.needsUpdate = true;
      }
    },
    move(field: Field, x: number, y: number, z: number, rot: number) {
      for (const { mesh } of field.parts) { mesh.position.set(x, y, z); mesh.rotation.y = rot; }
    },
    step() { for (const field of all) { field.age++; grow(field); } },
    update(dt: number) {
      for (const { parts } of all) for (const part of parts) {
        const left = part.goal - part.size;
        if (Math.abs(left) < .001) continue;
        part.size += left * Math.min(1, dt * 1.5);
        raise(part);
      }
    },
    clear() { for (const field of all) remove(field); },
  };
}
