// The tile in hand and the next ones, small models in the corner of the screen.
import * as THREE from 'three';
import { SIZE } from '../game/hex';
import type { Tile } from '../game/tiles';
import type { Seasons } from './seasons';
import { createTiles } from './tiles';

const MARGIN = 14, BIG = 160, SMALL = 92; // pixels

export function createStack(seasons: Seasons, count: number) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(25, 1, 1, 50), sky = new THREE.HemisphereLight('#e8f2f5', '#b08f66', 1.9), sun = new THREE.DirectionalLight('#ffe2b4', 2.6);
  // a pale disc behind each tile, so it does not get lost over the island
  const disc = new THREE.Mesh(new THREE.CircleGeometry(3.7, 48), new THREE.MeshBasicMaterial({ color: '#fff8e8', transparent: true, opacity: .6, depthWrite: false }));
  disc.position.z = -18; // behind the tile
  camera.add(disc);
  scene.add(sky, sun, camera);
  const places = Array.from({ length: count }, () => {
    const group = new THREE.Group();
    scene.add(group);
    return { group, tiles: createTiles(group, seasons, 128) };
  });
  let angle = 0;
  return {
    repaint() { for (const { tiles } of places) tiles.repaint(); },
    show(next: { tile: Tile; number: number }[]) {
      next.forEach(({ tile, number }, i) => { places[i].tiles.clear(); places[i].tiles.add(tile, 0, number, 0, 0, true); });
    },
    // azimuth: where the camera stands, so the tile looks here as it does on the island
    draw(renderer: THREE.WebGLRenderer, dt: number, time: number, turn: number, azimuth: number, night: number) {
      angle += (-turn * Math.PI / 3 - angle) * (1 - Math.exp(-dt * 14));
      places[0].group.rotation.y = angle;
      camera.position.set(Math.sin(azimuth) * 8, 9, Math.cos(azimuth) * 8);
      camera.lookAt(0, -SIZE * .22, 0);
      sun.position.set(Math.sin(azimuth - 1) * 5, 6, Math.cos(azimuth - 1) * 5);
      disc.material.opacity = .6 - night * .4;
      sky.intensity = 1.9 - night * .8;
      sun.intensity = 2.6 - night * 1.4;
      renderer.autoClear = false;
      renderer.setScissorTest(true);
      let x = MARGIN;
      const k = innerWidth < 500 ? .8 : 1;
      for (const place of places) {
        const size = (place === places[0] ? BIG : SMALL) * k;
        for (const other of places) other.group.visible = other === place;
        place.tiles.update(dt, time);
        renderer.setViewport(x, MARGIN, size, size);
        renderer.setScissor(x, MARGIN, size, size);
        renderer.clearDepth();
        renderer.render(scene, camera);
        x += size;
      }
      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, innerWidth, innerHeight);
      renderer.autoClear = true;
    },
  };
}
