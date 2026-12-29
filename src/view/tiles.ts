// Whole tiles: the land and what stands on it. The island is one such set, the tile in hand and the stack are others.
import type * as THREE from 'three';
import { seedOf } from '../game/random';
import type { Building } from '../game/game';
import type { Tile } from '../game/tiles';
import { dress, slab, stump, type Thing } from './dress';
import { createFalls, type Falls } from './falls';
import { createGround } from './ground';
import type { Fade } from './instances';
import { CAMP } from './models/camp';
import { HUT } from './models/hut';
import { createMeadow, type Field, type Grass } from './meadow';
import type { Part } from './models/parts';
import type { Seasons } from './seasons';
import { ALONE, landAt, type Around, type Site } from './terrain';
import { createThings, type Standing } from './things';

const SETTLE = 1.6; // seconds until a new tile and its trees come to rest
const REPAINT = 25; // tiles that get new colors in one frame when the season changes
const STUMPS = 7; // steps until the stumps of a cut forest are gone

export interface Look extends Site { grass?: Grass; building?: Building; stands?: number; yard?: number } // grass: what grows on its meadow, wild if nothing is said, stands: for how many steps the building has been there, yard: how far from the middle nothing grows
// yard: how far around a building nothing grows, pieces: step: when it is there, x, z: from where it grows
interface Plan { yard: number; pieces: { step: number; parts: Part[]; x?: number; z?: number }[] }
const BUILDINGS: Record<Building['kind'], Plan> = { camp: { yard: 1.3, pieces: CAMP }, hut: { yard: 1, pieces: HUT } };
const yardOf = (building?: Building) => building ? BUILDINGS[building.kind].yard : 0;
// everything that is on the tile with its building, by name
function furnish(tile: Tile, number: number, grass: Grass, rot: number, building?: Building, yard = yardOf(building)) {
  const things = dress(tile, number, grass);
  for (const [name, { x, z }] of things) if (name !== 'soil' && Math.hypot(x, z) < yard) things.delete(name);
  if (!building) return things;
  // the door always looks to where the camera is at first
  const c = Math.cos(rot), s = Math.sin(rot);
  BUILDINGS[building.kind].pieces.forEach(({ step, parts, x = 0, z = 0 }, i) => things.set(`${building.kind} ${i}`, { parts, x: x * c - z * s, z: x * s + z * c, rot: -rot, size: 1, stands: () => true, grows: step ? [[0, 0], [step, 1]] : [] }));
  return things;
}
const isBuilt = (name: string) => Object.keys(BUILDINGS).some(kind => name.startsWith(kind));
export interface Shown extends Look { number: number; settled: number; ground: number; field: Field; falls: Falls; things: Map<string, Standing> }
export const inStack = (tile: Tile): Site => ({ x: 0, z: 0, rot: 0, tile, around: ALONE });

export function createTiles(parent: THREE.Object3D, seasons: Seasons, capacity: number, where: 'laid' | 'held' | 'stacked' = 'laid') { // held: rivers do not fall over the end, stacked: also without the deep ground below, and meadows are empty, so nobody takes their tufts for trees
  const thin = where === 'stacked';
  const fade: Fade = { value: 1, waves: where === 'laid' }, ground = createGround(parent, fade, Math.ceil(capacity / 8)), things = createThings(parent, seasons, fade, capacity), meadow = createMeadow(parent, fade), falls = createFalls(parent, fade, where === 'laid');
  let all: Shown[] = [], queue: Shown[] = [];
  const settling = new Set<Shown>();

  // the tile sinks into its place, then everything on it bounces a little
  function settle(tile: Shown) {
    const t = tile.settled, lift = t < SETTLE ? .3 * Math.exp(-7 * t) * Math.cos(9 * t) : 0;
    ground.move(tile.ground, tile.x, lift, tile.z, tile.rot);
    meadow.move(tile.field, tile.x, lift, tile.z, tile.rot);
    falls.move(tile.falls, tile.x, lift, tile.z, tile.rot);
    for (const [name, standing] of tile.things) {
      const q = t - .12 - Math.hypot(standing.thing.x, standing.thing.z) * .12;
      things.draw(standing, lift, t < SETTLE && q > 0 && name !== 'soil' ? .2 * Math.exp(-4 * q) * Math.sin(11 * q) : 0);
    }
  }
  // puts everything on the ground as it lies now, and hides what would stand in the water or on the wrong ground
  function level(tile: Shown, instant: boolean, running = instant) { // running: new waterfalls have been there for a while
    ground.describe(tile.ground, tile.tile, tile.around);
    meadow.level(tile.field, tile, tile.yard ?? yardOf(tile.building));
    tile.falls = falls.level(tile.falls, tile, running);
    falls.move(tile.falls, tile.x, 0, tile.z, tile.rot);
    for (const [name, standing] of tile.things) {
      const land = landAt(tile, standing.thing.x, standing.thing.z);
      things.put(standing, name === 'soil' ? 0 : land.height, standing.thing.stands(land), instant);
      things.draw(standing);
    }
  }
  function stand(tile: Shown, name: string, thing: Thing, age: number, until?: number) {
    const c = Math.cos(tile.rot), s = Math.sin(tile.rot);
    const standing = things.add(thing, tile.x + thing.x * c + thing.z * s, tile.z - thing.x * s + thing.z * c, tile.rot + thing.rot, age, seedOf(tile.number, Math.round(thing.x * 99), Math.round(thing.z * 99)), until);
    tile.things.set(name, standing);
    return standing;
  }

  return {
    fade,
    // site.tile: as it lies in the stack, number: its place there, age: in steps
    add(site: Look, number: number, age: number, instant: boolean): Shown {
      const grass = site.grass ?? 'wild', tile: Shown = { ...site, number, settled: instant ? SETTLE : 0, ground: ground.add(), field: meadow.add(grass, number, thin ? 0 : age), falls: [], things: new Map() };
      for (const [name, thing] of furnish(site.tile, number, grass, site.rot, site.building, site.yard)) if (!thin || !name.startsWith('meadow')) stand(tile, name, thin && name === 'soil' ? slab(thing) : thing, isBuilt(name) ? site.stands ?? 0 : age);
      all.push(tile);
      if (!instant) settling.add(tile);
      level(tile, true, instant);
      settle(tile);
      return tile;
    },
    // something else lies around the tile now
    surround(tile: Shown, around: Around) {
      tile.around = around;
      level(tile, false);
    },
    // Another cover: what belongs to both of them stays, the rest goes and new things grow. A forest is cut and leaves stumps
    // building: what stands there now. The grass around it only begins anew if the cover is another one
    cover(tile: Shown, next: Tile, around: Around, building?: Building, same = false) {
      const grass = tile.grass ?? 'wild', now = furnish(next, tile.number, grass, tile.rot, building);
      for (const [name, standing] of [...tile.things]) {
        if (now.has(name)) continue;
        tile.things.delete(name);
        const { thing, size } = standing;
        if (!thing.trunk || size < .001) { things.remove(standing); continue; }
        things.fell(standing, Math.random() * 2.5);
        stand(tile, `stump ${name}`, { ...stump(thing), stands: () => true }, 0, STUMPS + Math.floor(Math.random() * 4));
      }
      for (const [name, thing] of now) if (!tile.things.has(name)) stand(tile, name, thing, 0);
      if (!same) {
        meadow.remove(tile.field);
        tile.field = meadow.add(grass, tile.number, 0);
      }
      Object.assign(tile, { tile: next, around, building });
      meadow.move(tile.field, tile.x, 0, tile.z, tile.rot);
      level(tile, false);
    },
    // for a set that is moved around as a whole: where it is in the world, so the land has the right shape
    standAt(tile: Shown, site: Pick<Site, 'x' | 'z' | 'rot' | 'around'>) {
      const { x, z, rot } = tile;
      Object.assign(tile, site);
      level(tile, true);
      Object.assign(tile, { x, z, rot });
      settle(tile);
    },
    step() { things.step(); meadow.step(); },
    clear() { ground.clear(); things.clear(); meadow.clear(); falls.clear(); all = []; queue = []; settling.clear(); },
    // the season has changed
    repaint() { queue = [...all]; },
    update(dt: number) {
      for (const tile of settling) {
        tile.settled += dt;
        settle(tile);
        if (tile.settled >= SETTLE) settling.delete(tile);
      }
      for (const tile of queue.splice(0, REPAINT)) for (const standing of tile.things.values()) things.paint(standing);
      things.update(dt);
      meadow.update(dt);
      falls.update(dt);
      ground.flush();
    },
  };
}
