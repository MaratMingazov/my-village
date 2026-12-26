// Draws the tiles that lie on the island.
import type * as THREE from 'three';
import type { Game, Placed } from '../game/game';
import { keyOf, neighbour, SIDES, toWorld } from '../game/hex';
import { turned } from '../game/tiles';
import type { Seasons } from './seasons';
import { lookAround } from './terrain';
import { createTiles, type Shown } from './tiles';

export function createIsland(scene: THREE.Scene, seasons: Seasons) {
  const tiles = createTiles(scene, seasons, 1024), shown = new Map<string, Shown>();
  let reach = 0, step = 0;
  return {
    get reach() { return reach; },
    // returns the places of the new tiles
    sync(game: Game, instant = false) {
      for (; step < game.step; step++) tiles.step();
      const fresh = [...game.island.values()].filter(placed => !shown.has(keyOf(placed))), changed = new Map<string, Placed>();
      for (const placed of fresh) {
        const { x, z } = toWorld(placed), tile = turned(placed.tile, 6 - placed.turn);
        shown.set(keyOf(placed), tiles.add({ x, z, rot: -placed.turn * Math.PI / 3, tile, around: lookAround(game, placed, tile, placed.turn) }, placed.number, game.step - placed.born, instant));
        reach = Math.max(reach, Math.hypot(x, z));
        for (const side of SIDES) { const near = game.island.get(keyOf(neighbour(placed, side))); if (near && !fresh.includes(near)) changed.set(keyOf(near), near); }
      }
      for (const [key, placed] of changed) { const tile = shown.get(key)!; tiles.surround(tile, lookAround(game, placed, tile.tile, placed.turn)); }
      return fresh.map(toWorld);
    },
    repaint: () => tiles.repaint(),
    update: (dt: number) => tiles.update(dt),
  };
}
