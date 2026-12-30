// Patterns that the graphics card paints on the parts of buildings: roof tiles, boards and stones. They cost no parts at all, and fade away where they are too small to see.
import type { WebGLProgramParametersWithUniforms } from 'three';
import { FINE, hasRelief, RELIEF } from './finish';

export type Skin = keyof typeof PLAIN | keyof typeof FINE;
export const isSoft = (skin: Skin): skin is keyof typeof FINE => skin in FINE;

// at: where on the surface, in pieces of the pattern. Each sets tone: how bright this point is, and calm: how bright it is from far away. planks lie, boards stand
const PLAIN = {
  tiles: `
    vec2 at = vec2(vPlace.z / .085, vPlace.x / .1);
    if (abs(vFace.y) > .5) {
      float row = floor(at.y), near = nearness(at);
      at.x += mod(row, 2.) * .5 + dice(vec2(row, 3.)) * .2;
      vec2 in1 = fract(at);
      float tone = (1. - .3 * pow(abs(in1.x - .5) * 2., 4.)) * mix(.62, 1.04, smoothstep(0., .3, in1.y)) * (.84 + .3 * dice(floor(at)));
      diffuseColor.rgb *= mix(.9, tone, near);
    }`,
  planks: `
    vec2 at = vec2(along / .7, vHigh / .078);
    float near = nearness(at), row = floor(at.y);
    at.x += dice(vec2(row, 7.));
    vec2 in1 = fract(at);
    float tone = (.86 + .22 * dice(floor(at))) * mix(.62, 1., smoothstep(0., .2, in1.y)) * mix(.75, 1., smoothstep(0., .015, in1.x));
    diffuseColor.rgb *= mix(.92, tone, near);`,
  boards: `
    vec2 at = vec2(along / .085, 0.);
    float near = nearness(at), tone = (.88 + .18 * dice(vec2(floor(at.x), 5.))) * mix(.68, 1., smoothstep(0., .16, fract(at.x)));
    diffuseColor.rgb *= mix(.93, tone, near);`,
  // only some of the joints can be seen, so the wall stays calm
  stone: `
    vec2 at = vec2(along / .15, vHigh / .08);
    float near = nearness(at), row = floor(at.y);
    at.x += mod(row, 2.) * .5 + dice(vec2(row, 1.)) * .25;
    vec2 in1 = fract(at);
    float joint = 1. - min(smoothstep(0., .07, in1.x), smoothstep(0., .13, in1.y));
    float tone = (.93 + .1 * dice(floor(at))) * (1. - joint * .24 * step(.25, dice(floor(at) + 9.)));
    diffuseColor.rgb *= mix(.97, tone, near);`,
};

export function paintSkin(shader: WebGLProgramParametersWithUniforms, skin: Skin) {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vPlace, vFace; varying float vHigh; attribute vec2 dim; varying vec2 vDim; flat varying float vSeed; flat varying vec3 vSize;')
    .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      vPlace = position * vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
      if (instanceMatrix[0].y > 0.) vPlace.x = -vPlace.x; // on a roof x always leads down
      vHigh = (instanceMatrix * vec4(position, 1.)).y;
      vFace = normal;
      vSize = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
      vSeed = fract(sin(dot(instanceMatrix[3].xyz, vec3(12.9898, 78.233, 37.719))) * 4375.85); // every part looks a bit different
      vDim = dim;`);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>
      varying vec3 vPlace, vFace; varying float vHigh; varying vec2 vDim; flat varying float vSeed; flat varying vec3 vSize;
      float bump = 0.;
      float dice(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float cloudy(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        return mix(mix(dice(i), dice(i + vec2(1., 0.)), f.x), mix(dice(i + vec2(0., 1.)), dice(i + 1.), f.x), f.y);
      }
      float around(vec2 p, float many) { // the same, but it closes after so many pieces
        vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        float a = mod(i.x, many), b = mod(i.x + 1., many);
        return mix(mix(dice(vec2(a, i.y)), dice(vec2(b, i.y)), f.x), mix(dice(vec2(a, i.y + 1.)), dice(vec2(b, i.y + 1.)), f.x), f.y);
      }
      float furrow(vec2 p, float many) { // the ground is split into plates, 0 is between them
        vec2 i = floor(p), f = fract(p); float first = 9., second = 9.;
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
          vec2 to = vec2(float(x), float(y)), cell = vec2(mod(i.x + to.x, many), i.y + to.y), way = to + vec2(dice(cell), dice(cell + 31.)) - f;
          float far = length(way);
          if (far < first) { second = first; first = far; } else second = min(second, far);
        }
        return second - first;
      }
      float nearness(vec2 at) { vec2 wide = fwidth(at); return 1. - smoothstep(.25, .7, max(wide.x, wide.y)); } // 0: a piece is smaller than about two pixels`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      { float along = abs(vFace.x) > .5 ? vPlace.z : vPlace.x; ${isSoft(skin) ? FINE[skin] : PLAIN[skin]} }`);
  if (hasRelief(skin)) shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>${RELIEF}`);
}
