// Small things that never stand still: fire, sparks, smoke and flags. Only the graphics card moves them, the parts themselves are written once.
import * as THREE from 'three';

export type Move = 'flame' | 'spark' | 'smoke' | 'flag' | 'halo' | 'shade'; // halo: the light of a fire on the ground when it is dark, shade: the soft shadow under something that stands there

// what happens to a vertex. transformed: in the shape itself, size: of the part in the world, p: where in the movement it begins, 0..1
const VERTEX: Record<Move, string> = {
  flame: `
    float h = position.y, t = time * 1.3 + p * 9.;
    vTone = vec2(h, 0.);
    transformed.y *= .82 + .2 * sin(t * 9.) + .13 * sin(t * 15.7 + 1.);
    transformed.xz *= 1. + .12 * sin(t * 12. + h * 5.);
    transformed.xz += h * h * vec2(.75 * sin(t * 6.1 - h * 3.) + .35 * sin(t * 13.), .6 * sin(t * 7.3 - h * 3. + 2.));`,
  spark: `
    float q = fract(time * .55 + p), turn = floor(time * .55 + p) * 2.4 + p * 20.;
    transformed = transformed * (1. - q) + vec3(sin(turn) * .16 * q + sin(q * 11. + turn) * .03, q * .75, cos(turn) * .16 * q) / size;`,
  smoke: `
    float q = fract(time * .2 + p);
    vTone = vec2(q, 0.);
    transformed = transformed * (.45 + q * 1.1) + vec3(q * q * .3 + sin(q * 6. + p * 6.) * .03, q * .95, q * q * -.12) / size;`,
  flag: `
    float x = position.x, t = time * 4.6 + instanceMatrix[3].x;
    transformed.y *= 1. - x * .82;
    transformed.y -= x * x * (.12 + .1 * sin(time * 1.3));
    transformed.z += x * (.2 * sin(x * 7. - t * 1.6) + .16 * sin(time * .9));`,
  halo: 'vTone = position.xz;',
  shade: 'vTone = position.xz;',
};
const COLOR: Partial<Record<Move, string>> = {
  flame: 'diffuseColor.rgb = mix(mix(vec3(1., .72, .2), vec3(1., .3, .035), smoothstep(.08, .55, vTone.x)), vec3(.78, .09, .02), smoothstep(.5, 1., vTone.x));',
  smoke: 'diffuseColor.a = .3 * smoothstep(0., .15, vTone.x) * (1. - vTone.x);',
  shade: `
    vec2 far = vTone * vTone; far *= far;
    diffuseColor.a = .5 * (1. - smoothstep(.45, 1., sqrt(sqrt(far.x + far.y))));`,
  halo: `
    float near = max(0., 1. - length(vTone));
    diffuseColor.a = near * near * dark * (.62 + .07 * sin(time * 11.) + .05 * sin(time * 17.3 + 1.));`,
};

// before the wind and the snow, which need extra.x for something else
export function paintMove(shader: THREE.WebGLProgramParametersWithUniforms, move: Move) {
  shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vTone;').replace('extra.x * max(', '0. * max(')
    .replace('#include <morphtarget_vertex>', `{
      float p = extra.x;
      vec3 size = max(vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)), 1e-4);
      ${VERTEX[move]}
    }`);
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vTone; uniform float dark;').replace('#include <color_fragment>', `#include <color_fragment>\n${COLOR[move] ?? ''}`);
}

export function materialFor(move: Move): THREE.Material {
  if (move === 'halo') return new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  if (move === 'shade') return new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false });
  if (move === 'smoke') return new THREE.MeshStandardMaterial({ roughness: 1, transparent: true, depthWrite: false });
  if (move === 'flame' || move === 'spark') return new THREE.MeshBasicMaterial();
  return new THREE.MeshStandardMaterial({ roughness: .95, flatShading: true, side: move === 'flag' ? THREE.DoubleSide : THREE.FrontSide });
}
