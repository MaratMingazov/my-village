// How the water of rivers and lakes looks: flat colors with clear borders and foam, like in a cartoon. A part of the material of the ground (ground.ts): it needs no meshes, no pictures and no second drawing of the world.
import { RIVER, SPRING } from './terrain';

const f = (n: number) => n.toFixed(6);

// w: how far from the middle of the river, below RIVER there is water. wetness: how much of a point is water
export const WATER = `
  float wetness = 0.;
  const vec3 FOAM = vec3(.9, .97, .95);
  vec3 waterColor(float w, float wide) {
    vec3 light = water * vec3(1.35, 1.3, 1.15), deep = water * vec3(.62, .78, .88);
    float depth = smoothstep(${f(RIVER)}, -.03, w) + .22 * (noise(vW * 2.2 + time * .12) - .5);
    vec3 c = mix(mix(light, water, smoothstep(.36, .39, depth)), deep, smoothstep(.74, .77, depth));
    // foam along the shore, and waves of it that roll there
    float t = fract(time * .13 + wide * 2.), wave = w + .07 * (noise(vW * 3.5 - time * .1) - .5);
    float foam = smoothstep(.05, .035, abs(wave - ${f(RIVER - .015)})) + sin(t * 3.14) * .7 * smoothstep(.02, .01, abs(wave - mix(${f(RIVER - .27)}, ${f(RIVER - .07)}, t)));
    return mix(c, FOAM, min(1., foam));
  }
  // The stream on top of the cliff and the foam in the pool, the water between them is in falls.ts. c: the rock and the pool without it, at: along the river and across it
  vec3 waterfall(vec3 c, vec2 at) {
    float down = vHeight * 2.5 + at.x * 1.5, wide = ${f(SPRING.fall)} + .05 * (noise(vec2(vHeight * 3. + at.x * 3., 4.)) - .5);
    float inside = wide - abs(at.y), fall = smoothstep(0., .03, inside) * smoothstep(-1., -.94, at.x) * smoothstep(${f(SPRING.lip + .06)}, ${f(SPRING.lip)}, at.x);
    float far = length((at - vec2(${f(SPRING.land)}, 0.)) * vec2(1., .8)), foam = smoothstep(.34, .1, far + .16 * noise(vP * 9. + time * .9)) * step(-.42, at.x);
    float streaks = noise(vec2(at.y * 24., down + time * 2.6));
    vec3 body = mix(water, water * vec3(1.35, 1.3, 1.15), smoothstep(.36, .4, streaks));
    body = mix(body, FOAM, max(smoothstep(.6, .64, streaks), smoothstep(.05, .035, inside)));
    foam = smoothstep(.45, .55, foam);
    c = mix(c, body, fall);
    c = mix(c, FOAM, wetness * .4 * smoothstep(.55, .9, sin(far * 34. - time * 4.)) * smoothstep(.75, .25, far)); // rings in the pool
    wetness *= 1. - foam;
    return mix(c, FOAM, foam * .85);
  }`;

// the banks go down below the water, but the water itself is flat
export const WATER_NORMAL = 'if (wetness > 0.) normal = normalize(mix(normal, (viewMatrix * vec4(0., 1., 0., 0.)).xyz, wetness));';
