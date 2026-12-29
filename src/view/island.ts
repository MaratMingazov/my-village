// Draws the tiles that lie on the island. Compares the game with the picture and changes only what is different.
import type * as THREE from 'three';
import type { Building, Game, Placed } from '../game/game';
import { keyOf, neighbour, SIDES, toWorld } from '../game/hex';
import { turned, type Tile } from '../game/tiles';
import type { Seasons } from './seasons';
import { lookAround } from './terrain';
import { createTiles, type Shown } from './tiles';

export function createIsland(scene: THREE.Scene, seasons: Seasons) {
  const tiles = createTiles(scene, seasons, 1024), shown = new Map<string, { tile: Shown; drawn: Tile; building?: Building }>(); // drawn, building: those of the game it was made from
  let reach = 0, step = 0, island: Game['island'] | null = null;
  return {
    get reach() { return reach; },
    // returns the places of the new tiles
    sync(game: Game, instant = false) {
      if (island !== game.island) { // another island was loaded
        tiles.clear();
        shown.clear();
        reach = 0;
        step = game.step;
        island = game.island;
      }
      for (; step < game.step; step++) tiles.step();
      const changed = [...game.island.values()].filter(placed => { const seen = shown.get(keyOf(placed)); return seen?.drawn !== placed.tile || seen.building !== placed.building; }), fresh: Placed[] = [], around = new Map<string, Placed>();
      for (const placed of changed) {
        const key = keyOf(placed), before = shown.get(key), tile = turned(placed.tile, 6 - placed.turn), land = lookAround(game, placed, tile, placed.turn);
        if (before) {
          tiles.cover(before.tile, tile, land, placed.building, before.drawn === placed.tile);
          Object.assign(before, { drawn: placed.tile, building: placed.building });
        } else {
          const { x, z } = toWorld(placed);
          shown.set(key, { drawn: placed.tile, building: placed.building, tile: tiles.add({ x, z, rot: -placed.turn * Math.PI / 3, tile, around: land, building: placed.building, stands: placed.building && game.step - placed.building.since }, placed.number, game.step - placed.since, instant) });
          reach = Math.max(reach, Math.hypot(x, z));
          fresh.push(placed);
        }
        for (const side of SIDES) { const near = game.island.get(keyOf(neighbour(placed, side))); if (near && !changed.includes(near)) around.set(keyOf(near), near); }
      }
      for (const [key, placed] of around) { const { tile } = shown.get(key)!; tiles.surround(tile, lookAround(game, placed, tile.tile, placed.turn)); }
      return fresh.map(toWorld);
    },
    repaint: () => tiles.repaint(),
    update: (dt: number) => tiles.update(dt),
  };
}
