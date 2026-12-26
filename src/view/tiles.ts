// Whole tiles with everything that grows on them. The island is one such set, the tile in hand and the stack are others.
import * as THREE from 'three';
import { seedOf } from '../game/random';
import type { Tile } from '../game/tiles';
import { dress, GROWN, type Thing } from './dress';
import { createGround } from './ground';
import { createParts, type Pool } from './instances';
import type { Part } from './models/parts';
import type { Seasons } from './seasons';
import { ALONE, landAt, type Around, type Site } from './terrain';

const SETTLE = 1.6; // seconds until a new tile and its trees come to rest
const REPAINT = 25; // tiles that get new colors in one frame when the season changes
const GROW = 1.4; // seconds that growing into the next stage takes

interface Piece { part: Part; pool: Pool; slot: number; matrix: THREE.Matrix4; vary: number } // matrix: from the foot of the thing
interface Growing { thing: Thing; x: number; y: number; z: number; there: boolean; size: number; from: number; to: number; since: number; late: number; pieces: Piece[] }
export interface Shown extends Site { settled: number; age: number; ground: number; things: Growing[] } // age: in steps

const O = new THREE.Object3D(), M = new THREE.Matrix4(), color = new THREE.Color();
O.rotation.order = 'YXZ';
const spring = (q: number) => 1 + 2.2 * (q - 1) ** 3 + 1.2 * (q - 1) ** 2; // slight overshoot
const sizeAt = ({ grows }: Thing, age: number) => grows.reduce((size, [step, next]) => age >= step ? next : size, 1);

export function createTiles(parent: THREE.Object3D, seasons: Seasons, capacity: number) {
  const fade = { value: 1 }, ground = createGround(parent, fade, Math.ceil(capacity / 8)), parts = createParts(parent, fade, capacity);
  let all: Shown[] = [], queue: Shown[] = [];
  const settling = new Set<Shown>(), growing = new Set<Growing>(), young = new Set<Shown>();

  function paint(tile: Shown) {
    for (const { pieces } of tile.things) for (const { part, pool, slot, vary } of pieces) {
      seasons.part(color, part);
      if (vary) color.offsetHSL(vary * .4, 0, vary);
      pool.write('color', slot, [color.r, color.g, color.b]);
    }
  }
  // lift: of the whole tile, stretch: how much taller and thinner the thing is for a moment
  function draw(g: Growing, lift = 0, stretch = 0) {
    const size = g.there ? g.size : 0, wide = size * (1 - stretch * .5), high = size * (1 + stretch);
    for (const { pool, slot, matrix } of g.pieces) {
      const e = M.copy(matrix).elements;
      for (let i = 0; i < 16; i += 4) { e[i] *= wide; e[i + 1] *= high; e[i + 2] *= wide; }
      e[12] += g.x; e[13] += g.y + lift; e[14] += g.z;
      pool.write('matrix', slot, e);
    }
  }
  // the tile sinks into its place, then everything on it bounces a little
  function settle(tile: Shown) {
    const t = tile.settled, lift = t < SETTLE ? .3 * Math.exp(-7 * t) * Math.cos(9 * t) : 0;
    ground.move(tile.ground, tile.x, lift, tile.z, tile.rot);
    for (const g of tile.things) {
      const q = t - g.late;
      draw(g, lift, t < SETTLE && q > 0 && g.late ? .2 * Math.exp(-4 * q) * Math.sin(11 * q) : 0);
    }
  }
  // puts everything on the ground as it lies now, and hides what would stand in the water or on the wrong ground
  function level(tile: Shown) {
    ground.describe(tile.ground, tile.tile, tile.around);
    for (const g of tile.things) {
      if (!g.late) continue; // the soil
      const land = landAt(tile, g.thing.x, g.thing.z);
      g.there = g.thing.stands(land);
      g.y = land.height;
    }
  }

  return {
    fade,
    // site.tile: as it lies in the stack, number: its place there, age: in steps
    add(site: Site, number: number, age: number, instant: boolean): Shown {
      const { x, z, rot, tile } = site, r = seedOf(number, 9, 4), cos = Math.cos(rot), sin = Math.sin(rot);
      const things = dress(tile, number).map((thing, i): Growing => {
        const angle = rot + thing.rot, c = Math.cos(angle), s = Math.sin(angle), size = sizeAt(thing, age);
        const pieces = thing.parts.map((part): Piece => {
          O.position.set((part.x * c + part.z * s) * thing.size, part.y * thing.size, (-part.x * s + part.z * c) * thing.size);
          O.rotation.set(part.rx ?? 0, angle + (part.r ?? 0), part.tilt ?? 0);
          O.scale.set(part.sx, part.sy, part.sz).multiplyScalar(thing.size);
          O.updateMatrix();
          const pool = parts.poolFor(part), slot = pool.add();
          pool.write('extra', slot, [part.sway ?? 0, part.snow ?? 0]);
          return { part, pool, slot, matrix: O.matrix.clone(), vary: part.glow || part.snow ? 0 : (r() - .5) * .04 };
        });
        return { thing, pieces, x: x + thing.x * cos + thing.z * sin, y: 0, z: z - thing.x * sin + thing.z * cos, there: true, size, from: size, to: size, since: 0, late: i ? .12 + Math.hypot(thing.x, thing.z) * .12 : 0 };
      });
      const shown: Shown = { ...site, settled: instant ? SETTLE : 0, age, ground: ground.add(), things };
      all.push(shown);
      if (!instant) settling.add(shown);
      if (age < GROWN) young.add(shown);
      level(shown);
      settle(shown);
      paint(shown);
      return shown;
    },
    // something else lies around the tile now
    surround(tile: Shown, around: Around) {
      tile.around = around;
      level(tile);
      settle(tile);
    },
    // for a set that is moved around as a whole: where it is in the world, so the land has the right shape
    standAt(tile: Shown, site: Pick<Site, 'x' | 'z' | 'rot' | 'around'>) {
      const { x, z, rot } = tile;
      Object.assign(tile, site);
      level(tile);
      Object.assign(tile, { x, z, rot });
      settle(tile);
    },
    // time went one step on
    step() {
      for (const tile of young) {
        tile.age++;
        for (const g of tile.things) {
          const to = sizeAt(g.thing, tile.age);
          if (to === g.to) continue;
          Object.assign(g, { from: g.size, to, since: -Math.random() * 1.2 }); // not all at once
          growing.add(g);
        }
        if (tile.age >= GROWN) young.delete(tile);
      }
    },
    clear() { ground.clear(); parts.clear(); all = []; queue = []; for (const set of [settling, growing, young]) set.clear(); },
    // the season has changed
    repaint() { queue = [...all]; },
    update(dt: number) {
      for (const g of growing) {
        g.since += dt;
        if (g.since < 0) continue;
        g.size = g.from + (g.to - g.from) * spring(Math.min(1, g.since / GROW));
        if (g.since >= GROW) growing.delete(g);
        draw(g);
      }
      for (const tile of settling) {
        tile.settled += dt;
        settle(tile);
        if (tile.settled >= SETTLE) settling.delete(tile);
      }
      for (const tile of queue.splice(0, REPAINT)) paint(tile);
      ground.flush();
      parts.flush();
    },
  };
}
export const inStack = (tile: Tile): Site => ({ x: 0, z: 0, rot: 0, tile, around: ALONE });
