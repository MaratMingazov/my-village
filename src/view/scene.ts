// The picture of the game: the island, the tile in hand and the stack. Shows the game, never changes it.
import * as THREE from 'three';
import type { Game } from '../game/game';
import type { Spot } from '../game/placing';
import { SEEN } from '../game/stack';
import { SIZE, toWorld, type Place } from '../game/hex';
import type { Tile } from '../game/tiles';
import { createHand } from './hand';
import { createIsland } from './island';
import { createPetals } from './petals';
import { createPointer } from './pointer';
import { createStack } from './stack';
import { startWave } from './waves';
import { createWorld } from './world';

const WAVE = .2; // how strong the wave is from a tile that was placed or clicked

export function createScene(onClick: (place: Place, touch: boolean) => void) {
  const world = createWorld(), { scene, seasons, controls } = world;
  const island = createIsland(scene, seasons), hand = createHand(scene, seasons), stack = createStack(seasons, SEEN), petals = createPetals(scene);
  const pointer = createPointer(world.canvas, world.camera, onClick);
  for (const part of [island, hand, stack]) world.onSeason(part.repaint);

  // a rim around the tile with the menu
  const rim = new THREE.Mesh(new THREE.RingGeometry(SIZE * .9, SIZE * 1.01, 6, 1, Math.PI / 6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff8e4', transparent: true, opacity: .8, depthTest: false }));
  rim.visible = false;
  scene.add(rim);

  let night = 0;
  return {
    hovered: pointer.hovered,
    onFrame: world.onFrame,
    meter: world.meter,
    sync(game: Game, instant = false) {
      const fresh = island.sync(game, instant);
      if (!instant && fresh.length < 5) for (const { x, z } of fresh) { petals.rise(x, z); startWave(x, z, WAVE); }
    },
    // a tile of the island was clicked
    touch(place: Place) { const { x, z } = toWorld(place); startWave(x, z, WAVE); },
    // the tile in hand and the next ones
    take(next: { tile: Tile; number: number }[]) { hand.take(next[0].tile, next[0].number); stack.show(next); },
    // the tile with the menu, null: none
    mark(place: Place | null) {
      rim.visible = !!place;
      if (place) { const { x, z } = toWorld(place); rim.position.set(x, .04, z); }
    },
    // the whole island at once
    overview() { const far = Math.max(34, island.reach * 3.7); controls.target.set(0, 0, far * .05); world.camera.position.set(0, far * .72, far * .72); },
    // a point above the middle of a tile, in pixels
    onScreen(place: Place, high = 1.6) { const { x, z } = toWorld(place); return world.onScreen(x, high, z); },
    handOnScreen: stack.onScreen,
    showSpots: (spots: Spot[], turn: number) => hand.showSpots(spots, turn),
    // Returns how dark it is, 0..1. bare: without the stack
    draw({ dt, time, days, game, over, turn, bare }: { dt: number; bare: boolean; game: Game; time: number; days: number; over: Spot | null; turn: number }) {
      controls.target.clampLength(0, island.reach + 4); // the island never gets lost
      island.update(dt);
      petals.update(dt);
      hand.update(dt, game, over, turn, night);
      world.canvas.style.cursor = over ? 'pointer' : '';
      night = world.draw(time, days, island.reach);
      stack.draw(world.renderer, dt, turn, controls.getAzimuthalAngle(), night, bare);
      return night;
    },
  };
}
