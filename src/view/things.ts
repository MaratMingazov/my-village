// Everything that stands on the tiles: draws it, lets it grow, fall and disappear. Knows nothing about tiles.
import * as THREE from 'three';
import type { Thing } from './dress';
import { createParts, type Pool, type Fade } from './instances';
import type { Part } from './models/parts';
import type { Seasons } from './seasons';

const GROW = 1.4; // seconds that growing into the next stage takes
const FALL = 1.1, LIE = .7; // seconds a cut tree falls, and lies on the ground

interface Piece { part: Part; pool: Pool; slot: number; matrix: THREE.Matrix4; vary: number } // matrix: from the foot of the thing
// there: does the land allow it, age: in steps, target: the size it grows to, from: the one it had before, time: since then, below 0 it still waits
export interface Standing { thing: Thing; x: number; y: number; z: number; there: boolean; age: number; size: number; from: number; target: number; time: number; falls: number | null; leaves: boolean; until: number; pieces: Piece[] }

const O = new THREE.Object3D(), M = new THREE.Matrix4(), BASE = new THREE.Matrix4(), TILT = new THREE.Matrix4(), AXIS = new THREE.Vector3(), color = new THREE.Color();
O.rotation.order = 'YXZ';
const smooth = (q: number) => q * q * (3 - 2 * q);
const spring = (q: number) => 1 + 2.2 * (q - 1) ** 3 + 1.2 * (q - 1) ** 2; // slight overshoot
const sizeAt = ({ grows }: Thing, age: number) => grows.reduce((size, [step, next]) => age >= step ? next : size, 1);

export function createThings(parent: THREE.Object3D, seasons: Seasons, fade: Fade, capacity: number) {
  const parts = createParts(parent, fade, capacity);
  const moving = new Set<Standing>(), aging = new Set<Standing>(); // aging: those that are not grown up yet or will go some day

  // lift: height above its place, stretch: how much taller and thinner it is for a moment
  function draw(s: Standing, lift = 0, stretch = 0) {
    const wide = s.size * (1 - stretch * .5), high = s.size * (1 + stretch);
    BASE.makeTranslation(s.x, s.y + lift, s.z);
    if (s.falls !== null && s.time > 0) {
      const q = Math.min(1, s.time / FALL), bounce = s.time > FALL ? .07 * Math.exp(-6 * (s.time - FALL)) * Math.abs(Math.sin(12 * (s.time - FALL))) : 0;
      BASE.multiply(TILT.makeRotationAxis(AXIS.set(Math.cos(s.falls), 0, Math.sin(s.falls)), (q * q * q - bounce) * 1.45));
    }
    BASE.multiply(TILT.makeScale(wide, high, wide));
    for (const { pool, slot, matrix } of s.pieces) pool.write('matrix', slot, M.multiplyMatrices(BASE, matrix).elements);
  }
  // sets off to the size it should have now
  function aim(s: Standing, wait: number, instant = false) {
    const target = s.there && !s.leaves ? sizeAt(s.thing, s.age) : 0;
    if (instant) { s.size = s.target = target; moving.delete(s); return; }
    if (target === s.target) return;
    Object.assign(s, { from: s.size, target, time: -wait });
    moving.add(s);
  }
  function drop(s: Standing) {
    for (const { pool, slot } of s.pieces) pool.remove(slot);
    moving.delete(s);
    aging.delete(s);
  }

  return {
    draw, drop, // drop: it is gone at once
    // rot: turn in the world, until: the age at which it goes, vary: small differences of the color
    add(thing: Thing, x: number, z: number, rot: number, age: number, vary: () => number, until = Infinity): Standing {
      const c = Math.cos(rot), s = Math.sin(rot);
      const pieces = thing.parts.map((part): Piece => {
        O.position.set((part.x * c + part.z * s) * thing.size, part.y * thing.size, (-part.x * s + part.z * c) * thing.size);
        O.rotation.set(part.rx ?? 0, rot + (part.r ?? 0), part.tilt ?? 0);
        O.scale.set(part.sx, part.sy, part.sz).multiplyScalar(thing.size);
        O.updateMatrix();
        const pool = parts.poolFor(part), slot = pool.add();
        pool.write('extra', slot, [(part.anim ? part.p : part.sway) ?? 0, part.snow ?? 0]);
        return { part, pool, slot, matrix: O.matrix.clone(), vary: part.glow || part.snow === 1 ? 0 : (vary() - .5) * .04 };
      });
      const standing: Standing = { thing, x, y: 0, z, there: true, age, size: 0, from: 0, target: 0, time: 0, falls: null, leaves: false, until, pieces };
      if (until < Infinity || thing.grows.some(([step]) => step > age)) aging.add(standing);
      this.paint(standing);
      return standing;
    },
    // where it stands now, if at all
    put(s: Standing, y: number, there: boolean, instant: boolean) {
      s.y = y;
      s.there = there;
      aim(s, Math.random() * .4, instant);
    },
    // it shrinks and disappears
    remove(s: Standing) {
      s.leaves = true;
      if (s.size < .001) drop(s); else aim(s, Math.random() * .5);
    },
    // a tree falls and disappears
    fell(s: Standing, wait: number) {
      if (s.size < .001) { drop(s); return; }
      Object.assign(s, { leaves: true, falls: Math.random() * 6.28, from: s.size, target: 0, time: -wait });
      moving.add(s);
    },
    paint({ pieces }: Standing) {
      for (const { part, pool, slot, vary } of pieces) {
        seasons.part(color, part);
        if (vary) color.offsetHSL(vary * .4, 0, vary);
        pool.write('color', slot, [color.r, color.g, color.b]);
      }
    },
    // time went one step on
    step() {
      for (const s of aging) {
        s.age++;
        if (s.age >= s.until) this.remove(s);
        else if (!s.leaves) aim(s, Math.random() * 1.2); // not all at once
        if (s.until === Infinity && s.thing.grows.every(([step]) => step <= s.age)) aging.delete(s);
      }
    },
    clear() { parts.clear(); moving.clear(); aging.clear(); },
    update(dt: number) {
      for (const s of moving) {
        s.time += dt;
        if (s.time < 0) continue;
        const t = s.falls === null ? s.time / GROW : (s.time - FALL - LIE) / GROW * 2, q = Math.min(1, Math.max(0, t));
        s.size = s.from + (s.target - s.from) * (s.target > s.from ? spring(q) : smooth(q));
        if (q === 1 && s.leaves) { drop(s); continue; }
        if (q === 1) moving.delete(s);
        draw(s);
      }
      parts.flush();
    },
  };
}
