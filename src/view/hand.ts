// The tile in hand: the places where it fits and the tile itself, hovering over one of them.
import * as THREE from 'three';
import type { Spot } from '../game/game';
import { SIZE, toWorld } from '../game/hex';
import type { Tile } from '../game/tiles';
import type { Seasons } from './seasons';
import { createTiles } from './tiles';

const MANY = 2000; // places shown at once
const O = new THREE.Object3D();

export function createHand(scene: THREE.Scene, seasons: Seasons) {
  const hexagon = new THREE.RingGeometry(SIZE * .7, SIZE * .86, 6, 1, Math.PI / 6).rotateX(-Math.PI / 2);
  const middle = new THREE.CircleGeometry(SIZE * .7, 6, Math.PI / 6).rotateX(-Math.PI / 2);
  // now: fits as it is turned, later: fits after a turn. A rim and a fainter middle
  const [now, later] = [.6, .15].map(opacity => [{ geometry: hexagon, opacity }, { geometry: middle, opacity: opacity * .4 }].map(({ geometry, opacity }) => {
    const material = new THREE.MeshBasicMaterial({ color: '#fff8e4', transparent: true, opacity, depthWrite: false });
    const mesh = new THREE.InstancedMesh(geometry, material, MANY);
    mesh.frustumCulled = false;
    scene.add(mesh);
    return { mesh, opacity, material };
  }));

  const ghost = new THREE.Group(), goal = new THREE.Vector3(), tiles = createTiles(ghost, seasons, 128);
  ghost.visible = false;
  scene.add(ghost);
  let angle = 0;

  return {
    repaint: () => tiles.repaint(),
    // a different tile is in hand
    take(tile: Tile, number: number) {
      tiles.clear();
      tiles.add(tile, 0, number, 0, 0, true);
      ghost.visible = false;
    },
    showSpots(spots: Spot[], turn: number) {
      for (const { mesh } of [...now, ...later]) mesh.count = 0;
      for (const spot of spots) {
        const { x, z } = toWorld(spot);
        O.position.set(x, -.06, z);
        O.updateMatrix();
        for (const { mesh } of spot.turns.includes(turn) ? now : later) if (mesh.count < MANY) mesh.setMatrixAt(mesh.count++, O.matrix);
      }
      for (const { mesh } of [...now, ...later]) mesh.instanceMatrix.needsUpdate = true;
    },
    // over: the place it hovers over, turn: counted on past 6, so it always turns the short way
    update(dt: number, time: number, over: Spot | null, turn: number, night: number) {
      for (const { material, opacity } of [...now, ...later]) material.opacity = opacity * (1 - night * .55);
      const f = 1 - Math.exp(-dt * 14);
      angle += (-turn * Math.PI / 3 - angle) * f;
      ghost.rotation.y = angle;
      if (!over) { ghost.visible = false; return; }
      const good = over.turns.includes((turn % 6 + 6) % 6), { x, z } = toWorld(over);
      goal.set(x, good ? .3 : .8, z);
      if (ghost.visible) ghost.position.lerp(goal, f); else ghost.position.copy(goal);
      ghost.visible = true;
      tiles.fade.value = good ? 1 : .5;
      tiles.update(dt, time);
    },
  };
}
