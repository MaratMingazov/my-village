// Draws many model parts cheaply. A part is written once, when its tile is placed. The wind and the snow are added on the graphics card.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { SIZE } from '../game/hex';
import { FARMER } from './models/farmer';
import type { Geo, Part } from './models/parts';
import { materialFor, paintMove, type Move } from './moves';
import { SHINE } from './finish';
import { isSoft, paintSkin, type Skin } from './skins';
import { SOFT } from './soft';
import { STILL, WAVES, WAVE_CODE, WAVE_LIFT } from './waves';

const triangle = new THREE.Shape([new THREE.Vector2(-.5, 0), new THREE.Vector2(.5, 0), new THREE.Vector2(0, 1)]);
const GEO: Record<Exclude<Geo, keyof typeof FARMER>, THREE.BufferGeometry> = {
  box: new THREE.BoxGeometry(1, 1, 1),
  rbox: new RoundedBoxGeometry(1, 1, 1, 2, .09),
  cone: new THREE.ConeGeometry(1, 1, 8),
  blade: new THREE.ConeGeometry(1, 1, 4, 1, true),
  ball: new THREE.IcosahedronGeometry(1, 1),
  gore: new THREE.SphereGeometry(1, 2, 12, 0, Math.PI / 6), // a twelfth of a balloon
  flame: new THREE.LatheGeometry([[0, 0], [.75, .06], [1, .22], [.82, .42], [.5, .63], [.22, .83], [0, 1]].map(([x, y]) => new THREE.Vector2(x, y)), 7),
  cloth: new THREE.PlaneGeometry(1, 1, 10, 2).translate(.5, 0, 0), // hangs on its left side
  disc: new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2),
  square: new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2),
  ...SOFT,
  gem: new THREE.IcosahedronGeometry(1, 0),
  cyl: new THREE.CylinderGeometry(.85, 1, 1, 10),
  gable: new THREE.ExtrudeGeometry(triangle, { depth: 1, bevelEnabled: false }).translate(0, 0, -.5),
  soil: new THREE.CylinderGeometry(SIZE * .995, SIZE * .96, 1, 6),
  rock: new THREE.CylinderGeometry(SIZE * .94, SIZE * .5, 1, 6),
};

const shapeOf = (geo: Geo) => geo in FARMER ? FARMER[geo as keyof typeof FARMER]() : GEO[geo as keyof typeof GEO];

// the same for everything in the world
export const WORLD = { time: { value: 0 }, snow: { value: 0 }, dark: { value: 0 } };

// How a set of tiles is shown. value: below 1 it turns into a fine sieve, so nothing has to be sorted, waves: do the waves of the island lift it
export interface Fade { value: number; waves?: boolean }

// Makes a material see WORLD, fade and the waves
export function prepare<M extends THREE.Material>(material: M, fade: Fade, change: (shader: THREE.WebGLProgramParametersWithUniforms) => void, key: string): M {
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, { time: WORLD.time, snow: WORLD.snow, dark: WORLD.dark, fade, waves: WAVES.waves, reaches: WAVES.reaches, waving: fade.waves && !(material instanceof THREE.MeshDepthMaterial) ? WAVES.waving : STILL });
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', 'uniform float fade, time;\n#include <common>')
      .replace('#include <clipping_planes_fragment>', `if (fade < .99 && fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))) > fade) discard;`);
    change(shader);
    shader.vertexShader = shader.vertexShader.replace('void main() {', `${WAVE_CODE}\nvoid main() {`).replace(/\}\s*$/, `${WAVE_LIFT}\n}`);
  };
  material.customProgramCacheKey = () => key;
  return material;
}
const windAndSnow = (shader: THREE.WebGLProgramParametersWithUniforms) => {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nattribute vec2 extra; uniform float time, snow;') // extra: sway, snow (1: only there in winter, -1: never in winter)
    .replace('#include <begin_vertex>', 'vec3 transformed = position * (extra.y > 0. ? snow : extra.y < 0. ? 1. - snow : 1.);')
    .replace('#include <project_vertex>', `
      vec4 mvPosition = instanceMatrix * vec4(transformed, 1.);
      mvPosition.x += sin(time * 1.1 + instanceMatrix[3].x * .5 + instanceMatrix[3].z * .35) * extra.x * max(0., mvPosition.y);
      mvPosition = modelViewMatrix * mvPosition;
      gl_Position = projectionMatrix * mvPosition;`);
};

// a buffer that sends to the graphics card only what was written since the last time
class Dirty {
  private from = Infinity; private to = 0;
  mark(slot: number) { this.from = Math.min(this.from, slot); this.to = Math.max(this.to, slot + 1); }
  flush(data: THREE.BufferAttribute) {
    if (this.to <= this.from) return;
    data.clearUpdateRanges();
    data.addUpdateRange(this.from * data.itemSize, (this.to - this.from) * data.itemSize);
    data.needsUpdate = true;
    this.from = Infinity;
    this.to = 0;
  }
}

const NOTHING = new Float32Array(16);
// instances of one geometry, as many as needed. names: its own attributes besides the matrix and the color, with their sizes
export class Pool {
  mesh: THREE.InstancedMesh;
  private dirty = new Map<string, Dirty>();
  private free: number[] = []; // slots given back
  constructor(private parent: THREE.Object3D, private geometry: THREE.BufferGeometry, private material: THREE.Material, private names: Record<string, number>, private shadow: { cast: boolean; receive: boolean }, private capacity: number, private depth?: THREE.Material) {
    for (const name of ['matrix', 'color', ...Object.keys(names)]) this.dirty.set(name, new Dirty());
    this.mesh = this.create();
  }
  private create() {
    const geometry = this.geometry.clone();
    for (const [name, size] of Object.entries(this.names)) geometry.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(this.capacity * size), size));
    const mesh = new THREE.InstancedMesh(geometry, this.material, this.capacity);
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.capacity * 3).fill(1), 3);
    mesh.count = 0;
    if (this.depth) mesh.customDepthMaterial = this.depth;
    mesh.castShadow = this.shadow.cast;
    mesh.receiveShadow = this.shadow.receive;
    mesh.frustumCulled = false;
    if (this.material.transparent) mesh.renderOrder = 1; // after the free places
    this.parent.add(mesh);
    return mesh;
  }
  private data(name: string, mesh = this.mesh) { return (name === 'matrix' ? mesh.instanceMatrix : name === 'color' ? mesh.instanceColor! : mesh.geometry.getAttribute(name)) as THREE.BufferAttribute; }
  add(): number {
    if (this.free.length) return this.free.pop()!;
    if (this.mesh.count === this.capacity) {
      const old = this.mesh;
      this.capacity *= 2;
      this.mesh = this.create();
      this.mesh.count = old.count;
      for (const name of this.dirty.keys()) this.data(name).array.set(this.data(name, old).array);
      this.parent.remove(old);
      old.geometry.dispose();
      old.dispose();
    }
    return this.mesh.count++;
  }
  remove(slot: number) { this.write('matrix', slot, NOTHING); this.free.push(slot); }
  clear() { this.mesh.count = 0; this.free = []; }
  write(name: string, slot: number, values: ArrayLike<number>) {
    const data = this.data(name);
    data.array.set(values, slot * data.itemSize);
    this.dirty.get(name)!.mark(slot);
  }
  flush() { for (const [name, dirty] of this.dirty) dirty.flush(this.data(name)); }
}

// all the pools the parts of models need, inside of one object
export function createParts(parent: THREE.Object3D, fade: Fade, capacity: number) {
  const pools = new Map<string, Pool>();
  const plain = prepare(new THREE.MeshStandardMaterial({ roughness: .95, flatShading: true }), fade, windAndSnow, 'part');
  const glowing = prepare(new THREE.MeshBasicMaterial(), fade, windAndSnow, 'glow');
  const skins = new Map<Skin, THREE.Material>();
  const moves = new Map<Move, THREE.Material>();
  function materialOf({ glow, skin, anim }: Part) {
    if (anim && anim !== 'spin') {
      let material = moves.get(anim);
      if (!material) moves.set(anim, material = prepare(materialFor(anim), fade, shader => { windAndSnow(shader); paintMove(shader, anim); }, `part ${anim}`));
      return material;
    }
    if (glow || !skin) return glow ? glowing : plain;
    let material = skins.get(skin);
    if (!material) skins.set(skin, material = prepare(new THREE.MeshStandardMaterial(isSoft(skin) ? { roughness: SHINE[skin] ?? .9 } : { roughness: .95, flatShading: true }), fade, shader => { windAndSnow(shader); paintSkin(shader, skin); }, `part ${skin}`));
    return material;
  }
  return {
    // moving parts are written every frame, so they are kept apart from those that stand still
    poolFor(p: Part): Pool {
      const cast = !p.noShadow && !p.glow && !p.snow && /* its shadow would stay */ p.geo !== 'soil' && p.geo !== 'rock', key = `${p.geo} ${!!p.glow} ${cast} ${p.anim} ${p.skin}`;
      let pool = pools.get(key);
      if (!pool) pools.set(key, pool = new Pool(parent, shapeOf(p.geo), materialOf(p), { extra: 2 }, { cast, receive: !p.glow && !p.anim }, capacity));
      return pool;
    },
    clear() { for (const pool of pools.values()) pool.clear(); },
    flush() { for (const pool of pools.values()) pool.flush(); },
  };
}
