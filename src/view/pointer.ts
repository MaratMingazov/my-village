// Mouse and touch: which place is under the pointer, and clicks that are not drags.
import * as THREE from 'three';
import { fromWorld, type Place } from '../game/hex';

const DRAG = 5, TOUCH_DRAG = 10; // pixels; a longer move turns the camera instead of clicking

export function createPointer(canvas: HTMLCanvasElement, camera: THREE.Camera, onClick: (place: Place, touch: boolean) => void) {
  const ray = new THREE.Raycaster(), at = new THREE.Vector2(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0)), hit = new THREE.Vector3();
  type Point = { x: number; y: number };
  let over: Point | null = null, press: Point | null = null, turning = false;

  // the ground is flat, so one crossing with a plane is enough, whatever the size of the island
  function pick({ x, y }: Point): Place | null {
    ray.setFromCamera(at.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), camera);
    return ray.ray.intersectPlane(ground, hit) && fromWorld(hit.x, hit.z);
  }
  const point = (e: PointerEvent) => ({ x: e.clientX, y: e.clientY });

  canvas.addEventListener('pointerdown', e => {
    press = e.isPrimary && e.button === 0 ? point(e) : null;
    turning = !press;
  });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') over = point(e);
    if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > (e.pointerType === 'mouse' ? DRAG : TOUCH_DRAG)) { press = null; turning = true; }
  });
  canvas.addEventListener('pointerup', e => {
    const place = press && pick(point(e));
    press = null;
    turning = false;
    if (place) onClick(place, e.pointerType !== 'mouse');
  });
  canvas.addEventListener('pointercancel', () => { press = null; turning = false; });
  canvas.addEventListener('pointerleave', () => { over = null; });

  return { hovered: () => over && !turning ? pick(over) : null }; // asked every frame: the camera moves under a resting mouse
}
