// How the water of rivers and lakes looks. A part of the material of the ground (ground.ts): it needs no meshes, no pictures and no second drawing of the world.
import { RIVER, SPRING } from './terrain';

/* ───────── The kinds, for now all of them are in the game to be compared ───────── */
export const WATERS = ['as before', 'clear', 'mirror', 'cartoon', 'clear + mirror'] as const;
export const trialWater = { value: 2 }; // number in WATERS. The mirror is chosen for now

const f = (n: number) => n.toFixed(6);

// w: how far from the middle of the river, below RIVER there is water. Sets wetness and ripple for WATER_LIGHT
export const WATER = `
  uniform int waterKind;
  float wetness = 0.; vec2 ripple = vec2(0.);
  const vec3 FOAM = vec3(.9, .97, .95);
  vec3 waterColor(float w, float rough, float wide, float pixel) {
    float edge = abs(w - ${f(RIVER - .03)} + .02 * sin(time * .9 + wide * 20.)), depth = smoothstep(${f(RIVER)}, -.03, w);
    vec3 deep = water * vec3(.3, .55, .72), light = water * vec3(1.35, 1.3, 1.15);
    if (waterKind == 0) {
      vec3 c = mix(water * .8, water * 1.08, smoothstep(0., ${f(RIVER)}, w));
      c = mix(c, FOAM, .5 * smoothstep(.055, .02, edge));
      return c + .16 * smoothstep(.7, .85, noise(vW * vec2(2.2, 5.) + vec2(time * .16, time * .1))) * smoothstep(.35, .2, w);
    }
    if (waterKind == 3) { // flat colors with clear borders, foam that rolls to the shore
      float at = depth + .22 * (noise(vW * 2.2 + time * .12) - .5), t = fract(time * .13 + wide * 2.), wave = w + .07 * (noise(vW * 3.5 - time * .1) - .5);
      vec3 c = mix(light, water, smoothstep(.36, .39, at));
      c = mix(c, water * vec3(.62, .78, .88), smoothstep(.74, .77, at));
      float foam = smoothstep(.05, .035, abs(wave - ${f(RIVER - .015)})) + sin(t * 3.14) * .7 * smoothstep(.02, .01, abs(wave - mix(${f(RIVER - .27)}, ${f(RIVER - .07)}, t)));
      return mix(c, FOAM, min(1., foam));
    }
    vec3 c = mix(water, deep, depth);
    if (waterKind != 2) { // the sand of the bottom is seen near the shore, a net of light swims over it
      c = mix(sand * vec3(.72, .82, .78) * (.85 + .3 * rough), light, smoothstep(.0, .55, depth));
      c = mix(c, deep, smoothstep(.45, 1., depth) * .85);
      float net = abs(noise(vW * 3.4 + vec2(time * .22, time * .13)) - noise(vW * 3.9 + vec2(9. - time * .17, time * .2)));
      c += vec3(.8, 1., .9) * .2 * smoothstep(.09, .0, net) * (1. - .65 * depth) * (1. - smoothstep(.05, .2, pixel));
    }
    if (waterKind != 1) {
      vec2 a = vW * 2.6 + vec2(time * .3, time * .19), b = vW * 6.5 - vec2(time * .33, time * -.41);
      ripple = vec2(noise(a), noise(a + 23.)) + .6 * vec2(noise(b), noise(b + 41.)) - .8;
      ripple *= 1. - .7 * smoothstep(.05, .25, pixel); // from far away they would only flicker
    }
    return mix(c, FOAM, .45 * smoothstep(.05, .015, edge));
  }
  // The stream on top of the cliff and the foam in the pool, the water between them is in falls.ts. c: the rock and the pool without it, at: along the river and across it
  vec3 waterfall(vec3 c, vec2 at) {
    float down = vHeight * 2.5 + at.x * 1.5, wide = ${f(SPRING.fall)} + .05 * (noise(vec2(vHeight * 3. + at.x * 3., 4.)) - .5);
    float inside = wide - abs(at.y), fall = smoothstep(0., .03, inside) * smoothstep(-1., -.94, at.x) * smoothstep(${f(SPRING.lip + .06)}, ${f(SPRING.lip)}, at.x);
    float far = length((at - vec2(${f(SPRING.land)}, 0.)) * vec2(1., .8)), foam = smoothstep(.34, .1, far + .16 * noise(vP * 9. + time * .9)) * step(-.42, at.x);
    float streaks = noise(vec2(at.y * 24., down + time * 2.6));
    vec3 light = water * vec3(1.35, 1.3, 1.15), body = mix(mix(water, FOAM, .3), FOAM, smoothstep(.2, .65, streaks));
    if (waterKind == 3) { // flat stripes and foam with a clear border
      body = mix(water, light, smoothstep(.36, .4, streaks));
      body = mix(body, FOAM, max(smoothstep(.6, .64, streaks), smoothstep(.05, .035, inside)));
      foam = smoothstep(.45, .55, foam);
    } else if (waterKind > 0) {
      float fine = noise(vec2(at.y * 46. + 7., down * 1.7 + time * 4.2));
      body = mix(waterKind == 2 ? water : light, FOAM, .75 * smoothstep(.3, .8, streaks * .6 + fine * .4));
      if (waterKind != 2) fall *= mix(.6, 1., smoothstep(.02, .12, inside + .12 * (streaks - .5))); // the rock is seen through its thin sides
      if (waterKind != 1) body += .5 * smoothstep(.8, .92, noise(vec2(at.y * 30. + 3., down * 4. + time * 6.))); // drops that catch the light
    }
    c = mix(c, body, fall);
    if (waterKind > 0) c = mix(c, FOAM, wetness * .4 * smoothstep(.55, .9, sin(far * 34. - time * 4.)) * smoothstep(.75, .25, far)); // rings in the pool
    wetness *= 1. - foam;
    return mix(c, FOAM, foam * .85);
  }`;

// the banks go down below the water, but the water itself is flat
export const WATER_NORMAL = 'if (waterKind > 0 && wetness > 0.) normal = normalize(mix(normal, (viewMatrix * vec4(0., 1., 0., 0.)).xyz, wetness));';

// the sky in the water, more of it where one looks along the water, and the sun on the ripples
export const WATER_LIGHT = `
  #if NUM_DIR_LIGHTS > 0 && NUM_HEMI_LIGHTS > 0
    if ((waterKind == 2 || waterKind == 4) && wetness > 0.) {
      vec3 eye = normalize(vViewPosition), up = normalize((viewMatrix * vec4(ripple.x * .5, 1., ripple.y * .5, 0.)).xyz);
      vec3 sky = hemisphereLights[0].skyColor * .55;
      #ifdef USE_FOG
        sky = mix(sky, fogColor, .5); // above and at the horizon. The stack has a scene of its own, without fog
      #endif
      float low = 1. - max(0., dot(up, eye));
      outgoingLight = mix(outgoingLight, sky, wetness * min(.75, .05 + 1.5 * low * low * low));
      vec3 steep = normalize((viewMatrix * vec4(ripple.x * 1.1, 1., ripple.y * 1.1, 0.)).xyz);
      outgoingLight += directionalLights[0].color * wetness * .3 * smoothstep(.99, .999, dot(steep, normalize(directionalLights[0].direction + eye)));
    }
  #endif`;
