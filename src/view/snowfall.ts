// Falling snow. Every flake is one point, and only the graphics card moves it. When it snows is in seasons.ts.
import * as THREE from 'three';
import { rng } from '../game/random';
import { WORLD } from './instances';
import { PHONE } from './quality';

// Two boxes around the point the camera looks at: a small dense one for somebody who is near, a big one for the whole island. The flakes keep their places in the world when the camera moves
const LAYERS = [{ many: 1500, wide: 26, high: 18, size: .075 }, { many: 3800, wide: 84, high: 40, size: .13 }];
const LOW = .3; // which part of a box is below the ground: the island floats, so it snows past it

export function createSnowfall(scene: THREE.Scene) {
  const U = { time: WORLD.time, dark: WORLD.dark, falling: { value: 0 }, center: { value: new THREE.Vector3() }, pixels: { value: 1 } };
  const layers = LAYERS.map(({ many, wide, high, size }, i) => {
    const r = rng(40 + i), geometry = new THREE.BufferGeometry(), count = PHONE ? many / 2 : many, strength = { value: 1 };
    geometry.setAttribute('position', new THREE.BufferAttribute(Float32Array.from({ length: count * 3 }, r), 3));
    geometry.setAttribute('own', new THREE.BufferAttribute(Float32Array.from({ length: count * 2 }, r), 2)); // when it is there, and how it falls
    const points = new THREE.Points(geometry, new THREE.ShaderMaterial({
      uniforms: { ...U, strength }, transparent: true, depthWrite: false,
      vertexShader: `
        attribute vec2 own; uniform float time, falling, pixels, strength; uniform vec3 center; varying float vThere;
        void main() {
          vec3 box = vec3(${wide.toFixed(1)}, ${high.toFixed(1)}, ${wide.toFixed(1)}), p = position * box;
          p.y -= time * (1.1 + own.y * .8);
          p.x += time * .35 + sin(time * (.6 + own.y * .7) + own.x * 40.) * .35;
          p.z += cos(time * (.5 + own.x * .6) + own.y * 40.) * .35;
          vec3 low = center - box * vec3(.5, ${LOW.toFixed(2)}, .5), q = mod(p - low, box) / box, edge = min(q, 1. - q);
          vThere = smoothstep(own.x, own.x + .12, falling * strength * 1.12) * smoothstep(0., .1, min(edge.y, min(edge.x, edge.z)));
          vec4 seen = viewMatrix * vec4(low + q * box, 1.);
          vThere *= smoothstep(3., 9., -seen.z);
          gl_Position = projectionMatrix * seen;
          gl_PointSize = clamp(${size.toFixed(3)} * (.65 + own.y * .7) * projectionMatrix[1][1] * pixels / -seen.z, 2., pixels * .013); // those right in front of the camera would be big blots
        }`,
      fragmentShader: `
        uniform float dark; varying float vThere;
        void main() {
          float soft = 1. - smoothstep(.55, 1., length(gl_PointCoord - .5) * 2.);
          if (vThere * soft < .02) discard;
          gl_FragColor = vec4(mix(vec3(1.), vec3(.66, .74, .93), dark), vThere * soft * .92);
        }`,
    }));
    points.frustumCulled = false;
    points.renderOrder = 2; // over the free places
    points.visible = false;
    scene.add(points);
    return { points, strength };
  });
  // falling: how much, 0..1, focus: what the camera looks at, far: from there, pixels: half the height of the picture
  return { update(falling: number, focus: THREE.Vector3, far: number, pixels: number) {
    U.falling.value = falling;
    U.center.value.copy(focus);
    U.pixels.value = pixels;
    layers[0].strength.value = 1 - THREE.MathUtils.smoothstep(far, 26, 48); // from far away it would be a dense lump
    for (const { points, strength } of layers) points.visible = falling * strength.value > .001;
  } };
}
