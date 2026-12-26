// Draws the tiles that lie on the island.
import type * as THREE from 'three';
import type { Game, Placed } from '../game/game';
import { keyOf, neighbour, opposite, SIDES, toWorld } from '../game/hex';
import { turned } from '../game/tiles';
import type { Seasons } from './seasons';
import { createTiles, type Shown } from './tiles';

export function createIsland(scene: THREE.Scene, seasons: Seasons) {
  const tiles = createTiles(scene, seasons, 1024), shown = new Map<string, Shown>();
  let reach = 0;

  // tells a tile what lies around it, in the order of its own sides
  function lookAround(game: Game, placed: Placed) {
    const around = SIDES.map(i => {
      const side = (i + placed.turn) % 6, other = game.island.get(keyOf(neighbour(placed, side)));
      return other ? other.tile[opposite(side)].ground : null;
    });
    tiles.neighbours(shown.get(keyOf(placed))!, around);
  }
  return {
    get reach() { return reach; },
    // returns the places of the new tiles
    sync(game: Game, instant = false) {
      const fresh = [...game.island.values()].filter(placed => !shown.has(keyOf(placed)));
      for (const placed of fresh) {
        const { x, z } = toWorld(placed);
        shown.set(keyOf(placed), tiles.add(turned(placed.tile, 6 - placed.turn), placed.turn, placed.number, x, z, instant));
        reach = Math.max(reach, Math.hypot(x, z));
      }
      const changed = new Map<string, Placed>();
      for (const placed of fresh) for (const near of [placed, ...SIDES.map(side => game.island.get(keyOf(neighbour(placed, side))))]) if (near) changed.set(keyOf(near), near);
      for (const placed of changed.values()) lookAround(game, placed);
      return fresh.map(toWorld);
    },
    repaint: () => tiles.repaint(),
    update: (dt: number, time: number) => tiles.update(dt, time),
  };
}
