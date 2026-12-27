// Moving over the island with the arrow keys or WASD: up is always away from the camera.
import * as THREE from 'three';

const WAYS: Record<string, [right: number, ahead: number]> = { // by the place of the key, so any keyboard layout will do
  ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, 1], KeyS: [0, -1], KeyA: [-1, 0], KeyD: [1, 0],
};
const SPEED = .4; // in a second, for every unit between the camera and the ground: from afar one moves faster
const SOFT = 9; // how quickly it starts and stops

export function createWalk(camera: THREE.Camera, target: THREE.Vector3) {
  const down = new Set<string>(), speed = new THREE.Vector2(), goal = new THREE.Vector2(), ahead = new THREE.Vector3(), before = new THREE.Vector3();
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) { down.clear(); return; } // a shortcut of the browser, and macOS does not tell when its key goes up
    if (!WAYS[e.code]) return;
    e.preventDefault();
    down.add(e.code);
  });
  addEventListener('keyup', e => { down.delete(e.code); });
  addEventListener('blur', () => down.clear());

  // far: how far from the middle one can go
  return (dt: number, far: number) => {
    goal.set(0, 0);
    for (const code of down) { goal.x += WAYS[code][0]; goal.y += WAYS[code][1]; }
    goal.clampLength(0, 1);
    speed.lerp(goal, 1 - Math.exp(-dt * SOFT));
    if (speed.lengthSq() < 1e-5) return;
    before.copy(target);
    ahead.subVectors(target, camera.position);
    const step = ahead.length() * SPEED * dt;
    ahead.setY(0).normalize();
    target.x += (ahead.x * speed.y - ahead.z * speed.x) * step;
    target.z += (ahead.z * speed.y + ahead.x * speed.x) * step;
    target.clampLength(0, Math.max(far, before.length()));
    camera.position.add(target).sub(before); // both move together, so the view neither turns nor zooms
  };
}
