// Patterns that the graphics card paints on the parts of buildings: roof tiles, boards and stones. They cost no parts at all, and fade away where they are too small to see.
import type { WebGLProgramParametersWithUniforms } from 'three';

export type Skin = 'tiles' | 'planks' | 'boards' | 'stone'; // planks lie, boards stand

// at: where on the surface, in pieces of the pattern. Each sets tone: how bright this point is, and calm: how bright it is from far away
const PATTERNS: Record<Skin, string> = {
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
    .replace('#include <common>', '#include <common>\nvarying vec3 vPlace, vFace; varying float vHigh;')
    .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      vPlace = position * vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
      if (instanceMatrix[0].y > 0.) vPlace.x = -vPlace.x; // on a roof x always leads down
      vHigh = (instanceMatrix * vec4(position, 1.)).y;
      vFace = normal;`);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>
      varying vec3 vPlace, vFace; varying float vHigh;
      float dice(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float nearness(vec2 at) { vec2 wide = fwidth(at); return 1. - smoothstep(.25, .7, max(wide.x, wide.y)); } // 0: a piece is smaller than about two pixels`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      { float along = abs(vFace.x) > .5 ? vPlace.z : vPlace.x; ${PATTERNS[skin]} }`);
}
