// The world without a game: camera, light, sky, seasons. The game and the gallery put their tiles into it.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createCost } from './cost';
import { createDaylight } from './daylight';
import { paintMeadow } from './meadow';
import { paintGround } from './paint';
import { WORLD } from './instances';
import { createQuality, SHADOW_EVERY } from './quality';
import { createBirds, createClouds } from './scenery';
import { createSeasons, snowfall } from './seasons';
import { createSnowfall } from './snowfall';
import { createWalk } from './walk';
import { updateWaves } from './waves';

export function createWorld() {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  document.body.prepend(renderer.domElement);

  const camera = new THREE.PerspectiveCamera(28, 1, 1, 400);
  camera.position.set(0, 1, 1).setLength(innerWidth < innerHeight ? 36 : 34);
  const controls = new OrbitControls(camera, renderer.domElement);
  Object.assign(controls, { enableDamping: true, screenSpacePanning: false, maxPolarAngle: 1.3, minDistance: 12, maxDistance: 120 });
  const walk = createWalk(camera, controls.target);

  const scene = new THREE.Scene(), seasons = createSeasons(), repaints: (() => void)[] = [];
  const clouds = createClouds(scene), birds = createBirds(scene), daylight = createDaylight(scene, clouds.material, birds.material);
  const meter = createCost(renderer);
  const snow = createSnowfall(scene);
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

  const point = new THREE.Vector3();
  const GLOOM = .6; // how much the snow clouds hide the sun
  let frame = 0, last = 0;
  return {
    renderer, camera, controls, scene, seasons, canvas: renderer.domElement,
    onSeason(repaint: () => void) { repaints.push(repaint); },
    meter,
    onFrame: (f: (ms: number) => void) => renderer.setAnimationLoop(ms => { meter.begin(); f(ms); meter.end(); }),
    // where a point of the world is on the screen, in pixels
    onScreen(x: number, y: number, z: number) {
      point.set(x, y, z).project(camera);
      return { x: (point.x + 1) / 2 * innerWidth, y: (1 - point.y) / 2 * innerHeight };
    },
    // days: since the beginning of summer, reach: how far the land goes. Returns how dark it is, 0..1
    draw(time: number, days: number, reach: number) {
      quality.frame();
      WORLD.time.value = time % 3600;
      if (seasons.update(days)) {
        WORLD.snow.value = seasons.snow;
        paintGround(seasons);
        paintMeadow(seasons);
        for (const repaint of repaints) repaint();
      }
      const dt = Math.max(0, Math.min(.05, time - last));
      updateWaves(dt);
      walk(dt, reach + 4);
      last = time;
      controls.update();
      clouds.update(time, reach);
      birds.update(time);
      const falling = snowfall(days), night = daylight.update(days % 1 * 24, time, falling * GLOOM, controls.target);
      WORLD.dark.value = night;
      snow.update(falling, controls.target, camera.position.distanceTo(controls.target), renderer.domElement.height / 2);
      renderer.shadowMap.needsUpdate = frame++ % SHADOW_EVERY === 0;
      // Three.js sends instances to the GPU once per frame number, and drawing shadows already takes the next number.
      // Without this, frames without shadows would show old data
      renderer.info.render.frame++;
      renderer.render(scene, camera);
      return night;
    },
  };
}
