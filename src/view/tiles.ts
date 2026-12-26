// Whole tiles with everything on them. The island is one such set, the tile in hand and the stack are others.
import * as THREE from 'three';
import type { Ground, Tile } from '../game/tiles';
import { seedOf } from '../game/random';
import { dress } from './dress';
import { createGround } from './ground';
import { createParts, type Pool } from './instances';
import type { Part } from './models/parts';
import type { Seasons } from './seasons';

const SETTLE = 1.6; // seconds until a new tile and its trees come to rest
const REPAINT = 25; // tiles that get new colors in one frame when the season changes

interface Piece { part: Part; pool: Pool; slot: number; matrix: THREE.Matrix4; x: number; z: number; vary: number; late: number }
export interface Shown { x: number; z: number; rot: number; age: number; ground: number; pieces: Piece[]; moving: Piece[] }

const O = new THREE.Object3D(), M = new THREE.Matrix4(), color = new THREE.Color();
O.rotation.order = 'YXZ';

export function createTiles(parent: THREE.Object3D, seasons: Seasons, capacity: number) {
  const fade = { value: 1 }, ground = createGround(parent, fade, Math.ceil(capacity / 8)), parts = createParts(parent, fade, capacity);
  let all: Shown[] = [], queue: Shown[] = [];
  const settling = new Set<Shown>();

  function paint(tile: Shown) {
    for (const { part, pool, slot, vary } of tile.pieces) {
      seasons.part(color, part);
      if (vary) color.offsetHSL(vary * .4, 0, vary);
      pool.write('color', slot, [color.r, color.g, color.b]);
    }
  }
  // the tile sinks into its place, then everything on it bounces a little
  function settle(tile: Shown) {
    const t = tile.age, lift = t < SETTLE ? .3 * Math.exp(-7 * t) * Math.cos(9 * t) : 0;
    ground.move(tile.ground, tile.x, lift, tile.z, tile.rot);
    for (const { pool, slot, matrix, x, z, late } of tile.pieces) {
      const q = t - late, grow = t < SETTLE && q > 0 ? 1 + .2 * Math.exp(-4 * q) * Math.sin(11 * q) : 1, e = M.copy(matrix).elements;
      for (const i of [1, 5, 9, 13]) e[i] *= late ? grow : 1;
      if (late) { const thin = 1 - (grow - 1) * .5; for (const i of [0, 4, 8]) { e[i] *= thin; e[i + 2] *= thin; } e[12] = x + (e[12] - x) * thin; e[14] = z + (e[14] - z) * thin; }
      e[13] += lift;
      pool.write('matrix', slot, e);
    }
  }

  return {
    fade,
    // tile: as it lies in the stack, turn: how it is turned on the island
    add(tile: Tile, turn: number, number: number, x: number, z: number, instant: boolean): Shown {
      const rot = -turn * Math.PI / 3, r = seedOf(number, 9, 4), cos = Math.cos(rot), sin = Math.sin(rot);
      const shown: Shown = { x, z, rot, age: instant ? SETTLE : 0, ground: ground.add(tile), pieces: [], moving: [] };
      for (const thing of dress(tile, number)) {
        const X = x + thing.x * cos + thing.z * sin, Z = z - thing.x * sin + thing.z * cos, angle = rot + thing.rot, c = Math.cos(angle), s = Math.sin(angle), late = .12 + Math.hypot(thing.x, thing.z) * .12;
        for (const part of thing.parts) {
          O.position.set(X + (part.x * c + part.z * s) * thing.size, part.y * thing.size, Z + (-part.x * s + part.z * c) * thing.size);
          O.rotation.set(part.rx ?? 0, angle + (part.r ?? 0), part.tilt ?? 0);
          O.scale.set(part.sx, part.sy, part.sz).multiplyScalar(thing.size);
          O.updateMatrix();
          const pool = parts.poolFor(part), under = part.geo === 'soil' || part.geo === 'rock';
          const piece: Piece = { part, pool, slot: pool.add(), matrix: O.matrix.clone(), x: X, z: Z, vary: part.glow || part.snow ? 0 : (r() - .5) * .04, late: under ? 0 : late };
          pool.write('extra', piece.slot, [part.sway ?? 0, part.snow ?? 0]);
          (part.anim ? shown.moving : shown.pieces).push(piece);
        }
      }
      all.push(shown);
      settle(shown);
      if (!instant) settling.add(shown);
      paint(shown);
      for (const { part, pool, slot } of shown.moving) { color.set(part.c); pool.write('color', slot, [color.r, color.g, color.b]); }
      return shown;
    },
    neighbours: (tile: Shown, grounds: (Ground | null)[]) => ground.neighbours(tile.ground, grounds),
    clear() { ground.clear(); parts.clear(); all = []; queue = []; settling.clear(); },
    // the season has changed
    repaint() { queue = [...all]; },
    update(dt: number, time: number) {
      for (const tile of settling) {
        tile.age += dt;
        settle(tile);
        if (tile.age >= SETTLE) settling.delete(tile);
      }
      for (const tile of queue.splice(0, REPAINT)) paint(tile);
      for (const tile of all) for (const { part, pool, slot, matrix } of tile.moving) {
        M.copy(matrix);
        const e = M.elements, size = Math.hypot(e[4], e[5], e[6]) / part.sy;
        if (part.anim === 'smoke') {
          const q = (time * .22 + part.p!) % 1, k = Math.max(.001, Math.sin(q * Math.PI) * (.6 + q));
          M.scale(O.scale.setScalar(k));
          e[13] += q * .9 * size;
          e[12] += q * .3 * size;
        } else { // sails: turn around the hub, shifted from it by arm (outwards) and side
          const a = time * .7 + part.p!, dx = Math.cos(a) * part.side! - Math.sin(a) * part.arm!, dy = Math.sin(a) * part.side! + Math.cos(a) * part.arm!;
          const c = e[0] / Math.hypot(e[0], e[2]), s = -e[2] / Math.hypot(e[0], e[2]), X = e[12] + dx * c * size, Y = e[13] + dy * size, Z = e[14] - dx * s * size;
          O.rotation.set(0, Math.atan2(s, c), a);
          O.position.set(X, Y, Z);
          O.scale.set(part.sx, part.sy, part.sz).multiplyScalar(size);
          O.updateMatrix();
          M.copy(O.matrix);
        }
        pool.write('matrix', slot, M.elements);
      }
      ground.flush();
      parts.flush();
    },
  };
}
