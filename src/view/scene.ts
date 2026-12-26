// The 3D scene: camera, light and everything in it. Shows the game, never changes it.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { Game, Spot } from '../game/game';
import { SIZE, toWorld, type Place } from '../game/hex';
import type { Tile } from '../game/tiles';
import { createDaylight } from './daylight';
import { paintGround } from './ground';
import { createHand } from './hand';
import { WORLD } from './instances';
import { createIsland } from './island';
import { createPetals } from './petals';
import { createPointer } from './pointer';
import { createQuality, SHADOW_EVERY } from './quality';
import { createBirds, createClouds } from './scenery';
import { createSeasons } from './seasons';
import { createStack } from './stack';

export const SHOWN = 3; // tiles of the stack that can be seen

export function createScene(onClick: (place: Place, touch: boolean) => void) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  document.body.prepend(renderer.domElement);

  const camera = new THREE.PerspectiveCamera(28, 1, 1, 400);
  camera.position.set(0, 1, 1).setLength(innerWidth < innerHeight ? 36 : 56);
  const controls = new OrbitControls(camera, renderer.domElement);
  Object.assign(controls, { enableDamping: true, screenSpacePanning: false, maxPolarAngle: 1.3, minDistance: 12, maxDistance: 120 });

  const scene = new THREE.Scene(), seasons = createSeasons();
  const island = createIsland(scene, seasons), hand = createHand(scene, seasons), stack = createStack(seasons, SHOWN), petals = createPetals(scene);
  const clouds = createClouds(scene), birds = createBirds(scene), daylight = createDaylight(scene, clouds.material, birds.material);
  const pointer = createPointer(renderer.domElement, camera, onClick);
  const quality = createQuality(() => size());

  function size() {
    renderer.setPixelRatio(quality.ratio);
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.fov = camera.aspect < 1 ? 50 : 28;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', size);
  size();

  // a rim around the tile with the menu
  const rim = new THREE.Mesh(new THREE.RingGeometry(SIZE * .9, SIZE * 1.01, 6, 1, Math.PI / 6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff8e4', transparent: true, opacity: .8, depthTest: false }));
  rim.visible = false;
  scene.add(rim);

  const point = new THREE.Vector3();
  let frame = 0, night = 0;
  return {
    hovered: pointer.hovered,
    sync(game: Game, instant = false) {
      const fresh = island.sync(game, instant);
      if (!instant && fresh.length < 5) for (const { x, z } of fresh) petals.rise(x, z);
    },
    // the tile in hand and the next ones
    take(next: { tile: Tile; number: number }[]) { hand.take(next[0].tile, next[0].number); stack.show(next); },
    // the tile with the menu, null: none
    mark(place: Place | null) {
      rim.visible = !!place;
      if (place) { const { x, z } = toWorld(place); rim.position.set(x, .04, z); }
    },
    // a point above the middle of a tile, in pixels
    onScreen(place: Place) {
      const { x, z } = toWorld(place);
      point.set(x, 1.6, z).project(camera);
      return { x: (point.x + 1) / 2 * innerWidth, y: (1 - point.y) / 2 * innerHeight };
    },
    showSpots: (spots: Spot[], turn: number) => hand.showSpots(spots, turn),
    onFrame: (f: (ms: number) => void) => renderer.setAnimationLoop(f),
    // days: since the beginning of summer. Returns how dark it is, 0..1
    draw({ dt, time, days, game, over, turn }: { dt: number; game: Game; time: number; days: number; over: Spot | null; turn: number }) {
      quality.frame();
      WORLD.time.value = time % 3600;
      if (seasons.update(days)) {
        WORLD.snow.value = seasons.snow;
        paintGround(seasons);
        for (const part of [island, hand, stack]) part.repaint();
      }
      controls.target.clampLength(0, island.reach + 4); // the island never gets lost
      controls.update();
      island.update(dt);
      petals.update(dt);
      hand.update(dt, game, over, turn, night);
      clouds.update(time, island.reach);
      birds.update(time);
      night = daylight.update(days % 1 * 24, time, 0, controls.target);
      renderer.domElement.style.cursor = over ? 'pointer' : '';
      renderer.shadowMap.needsUpdate = frame++ % SHADOW_EVERY === 0;
      // Three.js sends instances to the GPU once per frame number, and drawing shadows already takes the next number.
      // Without this, frames without shadows would show old data
      renderer.info.render.frame++;
      renderer.render(scene, camera);
      stack.draw(renderer, dt, turn, controls.getAzimuthalAngle(), night);
      return night;
    },
  };
}
