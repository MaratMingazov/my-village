// Soft waves through the ground of the island, from a tile that was placed or clicked. Here is only where they began and how old they are:
// the graphics card lifts everything with one formula, so the ground, the grass, the trees and the water move together. Shadows stay where they are, nobody sees that.
import * as THREE from 'three';

const MANY = 6; // waves at once, a new one takes the place of the oldest
const REACH = 3, DELAY = .055; // how far a wave runs: only to the edges of the next tiles, their middle is 3.5 away, and how many seconds it needs for one unit of the world
const LIFE = 3; // seconds until nothing of it can be seen

// waves: x, z, age in seconds, strength: how deep the ground goes down
export const WAVES = { waves: { value: Array.from({ length: MANY }, () => new THREE.Vector4()) }, waving: { value: 0 } };
export const STILL = { value: 0 }; // instead of waving, for what does not belong to the island

export function startWave(x: number, z: number, strength: number) {
  const list = WAVES.waves.value;
  list.unshift(list.pop()!.set(x, z, 0, strength)); // the youngest is the first one
  WAVES.waving.value = Math.min(MANY, WAVES.waving.value + 1);
}
export function updateWaves(dt: number) {
  const { waves: { value: list }, waving } = WAVES;
  for (let i = 0; i < waving.value; i++) list[i].z += dt;
  while (waving.value && list[waving.value - 1].z > LIFE) waving.value--;
}

const f = (n: number) => n.toFixed(6);
export const WAVE_CODE = `
  uniform vec4 waves[${MANY}]; uniform int waving;
  float waveAt(vec2 p) {
    float y = 0.;
    for (int i = 0; i < waving; i++) {
      float far = length(p - waves[i].xy), t = waves[i].z - far * ${f(DELAY)};
      if (far < ${f(REACH)} && t > 0.) y -= waves[i].w * (1. - far / ${f(REACH)}) * exp(-2.4 * t) * sin(5. * t);
    }
    return y;
  }`;
// the last thing in main(): the view does not change sizes, so its way back into the world is short
export const WAVE_LIFT = `
  if (waving > 0) {
    vec3 inWorld = mvPosition.xyz * mat3(viewMatrix) + cameraPosition;
    gl_Position += projectionMatrix * viewMatrix * vec4(0., waveAt(inWorld.xz), 0., 0.);
  }`;
