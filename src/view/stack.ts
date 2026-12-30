// The stack of tiles in the corner of the screen: the tile in hand hovers on top, the next ones wait under it, the rest is a pile.
import * as THREE from 'three';
import { GROWN } from '../game/game';
import { SIZE } from '../game/hex';
import type { Tile } from '../game/tiles';
import type { Seasons } from './seasons';
import { createTiles, inStack } from './tiles';

const STEEP = .7; // how far from above the camera looks, in radians
const HEIGHTS = [7.6, 3.5, 0]; // where the tile in hand and the next ones are
const BOTTOM = -3.8, TOP = 9.6, WIDTH = 6; // what the camera sees, in units of the world
const BIG = 1.2; // the tile in hand is larger
const RISE = .55; // seconds in which the stack moves up
const LEAVE = 9; // how quickly it goes down out of sight and comes back
const LAYER = .5, SLAB = .7, PILE = 12; // how thick a tile of the pile is, a tile above it, how many tiles of the pile are drawn
const DAY = new THREE.Color('#ffe2b4'), NIGHT = new THREE.Color('#8fa6ff'); // sunlight and moonlight
const GREEN = '#8db453', SOIL = ['#b98a5b', '#ad7f53', '#c09466'];

// the tiles below, only their edges can be seen
function createPile(scene: THREE.Scene, seasons: Seasons) {
  const layer = (y: number, high: number, wide: number, paint: (color: THREE.Color, i: number) => void) => {
    const mesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(SIZE * wide, SIZE * wide, high, 6), new THREE.MeshStandardMaterial({ roughness: .95, flatShading: true }), PILE), matrix = new THREE.Matrix4(), color = new THREE.Color();
    mesh.frustumCulled = false;
    // not laid quite exactly on each other
    for (let i = 0; i < PILE; i++) mesh.setMatrixAt(i, matrix.makeRotationY(Math.sin(i * 7) * .025).setPosition(Math.sin(i * 5) * .04, y - SLAB - i * LAYER, Math.cos(i * 3) * .04));
    scene.add(mesh);
    return () => { for (let i = 0; i < PILE; i++) { paint(color, i); mesh.setColorAt(i, color); } mesh.instanceColor!.needsUpdate = true; };
  };
  const paints = [layer(-.13, .26, .99, color => seasons.tile(color, GREEN)), layer(-.37, .2, .95, (color, i) => color.set(SOIL[i % SOIL.length]))];
  return { repaint() { for (const paint of paints) paint(); } };
}

export function createStack(seasons: Seasons, count: number) {
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-WIDTH / 2, WIDTH / 2, TOP, BOTTOM, 1, 90), sky = new THREE.HemisphereLight('#e8f2f5', '#b08f66', 1.9), sun = new THREE.DirectionalLight(DAY, 2.6);
  scene.add(sky, sun);
  const pile = createPile(scene, seasons), places = Array.from({ length: count }, () => {
    const group = new THREE.Group();
    scene.add(group);
    return { group, tiles: createTiles(group, seasons, 128, 'stacked') };
  });
  const point = new THREE.Vector3(), box = { x: 0, w: 0, h: 0 }; // box: where on the screen the stack is, in pixels from the bottom left
  let angle = 0, rise = 0, top = -1, away = 0; // away: 1 when it is hidden below the screen, rise: 1 when a tile was just taken, 0 when the others have moved up, top: number of the tile in hand
  return {
    repaint() { pile.repaint(); for (const { tiles } of places) tiles.repaint(); },
    // forests are shown grown up, to tell them from meadows. On the island they begin with young trees
    show(next: { tile: Tile; number: number }[]) {
      next.forEach(({ tile, number }, i) => { places[i].tiles.clear(); places[i].tiles.add(inStack(tile), number, GROWN, true); });
      if (top >= 0) rise = 1;
      top = next[0].number;
    },
    // the middle of the tile in hand, in pixels
    onScreen() {
      const { x, y } = point.copy(places[0].group.position).project(camera);
      return { x: box.x + (x + 1) / 2 * box.w, y: innerHeight - (y + 1) / 2 * box.h };
    },
    // azimuth: where the camera stands, so the tile looks here as it does on the island
    draw(renderer: THREE.WebGLRenderer, dt: number, turn: number, azimuth: number, night: number, hidden: boolean) {
      away += (Number(hidden) - away) * (1 - Math.exp(-dt * LEAVE));
      if (hidden && away > .99) return;
      angle += (-turn * Math.PI / 3 - angle) * (1 - Math.exp(-dt * 14));
      rise = Math.max(0, rise - dt / RISE);
      const below = rise * rise * (3 - 2 * rise); // how much of the way up is still ahead
      places.forEach(({ group, tiles }, i) => {
        const from = HEIGHTS[i + 1] ?? -LAYER;
        group.position.y = HEIGHTS[i] + (from - HEIGHTS[i]) * below;
        if (i === 0) {
          group.scale.setScalar(BIG + (1 - BIG) * below);
          group.rotation.y = Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - below); // it lay unturned before
        }
        tiles.update(dt);
      });
      camera.position.set(Math.sin(azimuth) * Math.cos(STEEP), Math.sin(STEEP), Math.cos(azimuth) * Math.cos(STEEP)).multiplyScalar(45);
      camera.lookAt(0, 0, 0);
      sun.position.set(Math.sin(azimuth - 1) * 5, 6, Math.cos(azimuth - 1) * 5);
      sky.intensity = 1.9 - night * 1.1;
      sun.intensity = 2.6 - night * 1.6;
      sun.color.lerpColors(DAY, NIGHT, night);

      const unit = Math.min(32, innerHeight * .66 / (TOP - BOTTOM), innerWidth * .06); // pixels
      const w = Math.round(unit * WIDTH), h = Math.round(unit * (TOP - BOTTOM)), x = innerWidth - w - Math.round(unit * .4);
      Object.assign(box, { x, w, h });
      renderer.autoClear = false;
      renderer.setScissorTest(true);
      renderer.setViewport(x, -h * away, w, h);
      renderer.setScissor(x, 0, w, h);
      renderer.clearDepth();
      renderer.render(scene, camera);
      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, innerWidth, innerHeight);
      renderer.autoClear = true;
    },
  };
}
