// Finer patterns than those in skins.ts, for things that are seen from near and have the round shapes of soft.ts. They use what skins.ts prepares: vPlace, vSize, vSeed, cloudy and so on
export const FINE = {
  // heavy canvas
  felt: `
    float cloud = cloudy(vPlace.xz * 4. + vPlace.y * 3.) * .6 + cloudy(vPlace.zy * 11. + 3.) * .4, dark = clamp(vDim.x + .22 * smoothstep(.16, .0, vHigh), 0., 1.);
    diffuseColor.rgb *= .9 + .2 * cloud;
    diffuseColor.rgb *= 1. - .2 * smoothstep(.007, .002, abs(vDim.y - .05)); // the seam of the hem
    diffuseColor.rgb *= mix(vec3(1.), vec3(.42, .36, .3), dark);`,
  timber: `
    float turn = atan(vPlace.z, vPlace.x), grain = cloudy(vec2(turn * 2.5, vPlace.y * 5.)) * .6 + cloudy(vec2(turn * 6., vPlace.y * 16.)) * .4;
    diffuseColor.rgb = mix(diffuseColor.rgb * (.8 + .4 * grain), vec3(.5, .3, .19), smoothstep(.75, .95, abs(vFace.y)) * .7);
    diffuseColor.rgb *= mix(vec3(.5, .45, .42), vec3(1.), smoothstep(0., .16, vHigh));`,
  iron: 'diffuseColor.rgb *= (.85 + .3 * cloudy(vPlace.xy * 14. + vPlace.z * 9.)) * mix(.6, 1., smoothstep(0., .2, vHigh));',
  // furrows along the log, or the rings of the cut. bump: how high this point is
  bark: `
    float turn = atan(vPlace.z, vPlace.x) / 6.28319 + .5, far = vDim.y;
    if (far > 1.5) {
      vec2 at = vec2(turn, vPlace.y + vSeed * 9.);
      vec2 bent = vec2(around(vec2(at.x * 9., at.y * 22.), 9.) - .5, around(vec2(at.x * 11., at.y * 15. + 5.), 11.) - .5);
      float big = furrow(vec2(at.x * 13. + bent.x * 1.1, at.y * 8. + bent.y * .8), 13.), small = around(vec2(at.x * 34. + bent.x * 2., at.y * 26.), 34.), rough = around(vec2(at.x * 70., at.y * 90.), 70.);
      float near = nearness(vec2(length(vPlace.xz) * turn, vPlace.y) * 60.), plate = smoothstep(.03, .4, big) * (.6 + .4 * smoothstep(.2, .6, small));
      bump = (plate * .011 + rough * .0025) * near;
      vec3 lit = diffuseColor.rgb * mix(vec3(1.12, 1.02, .95), vec3(1.2, 1.22, 1.24), around(vec2(at.x * 5., at.y * 4. + 7.), 5.));
      diffuseColor.rgb = mix(diffuseColor.rgb * .28, lit, mix(.62, plate, max(near, .35))) * (.85 + .3 * rough);
    } else {
      float wobble = far * (1. + .1 * (around(vec2(turn * 5., vSeed * 9.), 5.) - .5) * far), near = nearness(vec2(far * 15., 0.));
      float ring = .5 + .5 * sin(wobble * 75. + 3. * cloudy(vec2(wobble * 7., vSeed * 5.))), crack = smoothstep(.03, .0, abs(fract(turn + vSeed) - .5) * far * 3.) * smoothstep(.75, .3, far) * smoothstep(.02, .1, far);
      vec3 wood = mix(vec3(.95, .56, .2), vec3(1., .74, .4), smoothstep(.12, .32, wobble));
      wood *= 1. - .2 * ring * near;
      wood *= 1. - .5 * crack;
      wood *= .94 + .12 * cloudy(vPlace.xz * 60. + vSeed * 9.);
      wood = mix(wood, vec3(.42, .17, .075), smoothstep(.8, .9, wobble));
      diffuseColor.rgb = mix(wood, diffuseColor.rgb * .5, smoothstep(.93, .97, wobble));
    }
    diffuseColor.rgb *= mix(vec3(.5, .45, .42), vec3(1.), smoothstep(0., .09, vHigh));`,
  // A sawn board along z. It is cut out of a log: the rings around the heart of that log are the grain on every side of it
  sawn: `
    vec3 edge = vSize * .5 - abs(vPlace);
    float cut = step(.5, abs(vFace.z)), top = step(.5, abs(vFace.y)), l = vPlace.z + vSeed * 17., rim = cut > .5 ? min(edge.x, edge.y) : min(edge.z, top > .5 ? edge.x : edge.y);
    vec2 heart = vec2((fract(vSeed * 7.) - .5) * .09, -.012 - .06 * fract(vSeed * 13.)) + .016 * vec2(cloudy(vec2(l * 3., 1.)), cloudy(vec2(l * 2.3, 5.)));
    float part = floor(l / .24), knot = 9.; // a knot in some places, the grain flows around it
    if (dice(vec2(part, 3.)) > .55) knot = length(vec2(vPlace.x - (dice(vec2(part, 8.)) - .5) * vSize.x * .7, ((fract(l / .24) - .3 - .4 * dice(vec2(part, 5.))) * .24) * .6)) + (1. - top) * 9.;
    float deep = length(vPlace.xy - heart) + .012 * exp(-knot * knot / .00012) + .0012 * cloudy(vec2(vPlace.x * 90., l * 14.)), near = nearness(vec2(deep * 150., 0.)) * nearness(vec2(length(vPlace) * 110.)), sharp = nearness(vec2(length(vPlace) * 110.));
    float ring = fract(deep * 150.), grain = smoothstep(0., .75, ring) * smoothstep(1., .85, ring), hair = cloudy(vec2((vPlace.x + vPlace.y) * 420., l * 9.));
    diffuseColor.rgb *= mix(vec3(.86, .8, .72), vec3(1.12, 1.1, 1.06), fract(vSeed * 29.)) * (.92 + .16 * cloudy(vec2(vPlace.x * 20., l * 5.)));
    diffuseColor.rgb *= mix(vec3(1.), vec3(.8, .64, .46), mix(.35, grain, near) * .6);
    diffuseColor.rgb *= 1. - .12 * hair * nearness(vec2((vPlace.x + vPlace.y) * 420., l * 9.)) * (1. - cut);
    diffuseColor.rgb *= mix(vec3(.36, .2, .12), vec3(1.), smoothstep(.0035, .0075, knot));
    diffuseColor.rgb *= mix(vec3(.55, .42, .32), vec3(1.), max(smoothstep(0., .005, rim), .55 * (1. - sharp))) * mix(1., .93, cut);
    diffuseColor.rgb *= mix(vec3(.5, .45, .42), vec3(1.), smoothstep(0., .1, vHigh));
    bump = .004 * smoothstep(0., .006, rim) * sharp - .0005 * grain * near;`,

  // What people wear. They move, so nothing here may depend on where in the world they are. at: a point of the model. vDim: how dark it is there, and a mark that every shape sets for itself
  // the mark of cloth and leather: how far it is to the edge, there is a seam next to it
  linen: `
    vec3 at = vPlace / vSize; at.x = abs(at.x);
    vec2 weave = vec2(at.x + at.z, at.y) * 420.;
    diffuseColor.rgb *= .93 + .14 * cloudy(at.xy * 22. + at.z * 17.);
    diffuseColor.rgb *= 1. - .1 * (.5 + .5 * sin(weave.x * 3.) * sin(weave.y * 3.)) * nearness(weave * 5.);
    diffuseColor.rgb *= mix(vec3(1.), vec3(.46, .34, .26), vDim.x);`,
  denim: `
    vec3 at = vPlace / vSize; at.x = abs(at.x);
    float twill = (at.x + at.z + at.y * 1.4) * 330., thread = (at.x + at.z + at.y) * 150.;
    diffuseColor.rgb *= .86 + .3 * cloudy(at.xy * 16. + at.z * 13.);
    diffuseColor.rgb *= 1. + .16 * sin(twill * 3.) * nearness(vec2(twill * 5.));
    diffuseColor.rgb *= 1. - .35 * smoothstep(.0045, .001, vDim.y);
    float seam = smoothstep(.0016, .0008, abs(vDim.y - .0075)) * mix(.5, smoothstep(.2, .35, abs(fract(thread) - .5) * 2.), nearness(vec2(thread)));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.56, .38, .2), seam * .75);
    diffuseColor.rgb *= mix(vec3(1.), vec3(.34, .32, .38), vDim.x);`,
  leather: `
    vec3 at = vPlace / vSize; at.x = abs(at.x);
    diffuseColor.rgb *= .78 + .3 * cloudy(at.xy * 30. + at.z * 25.) + .16 * cloudy(at.xz * 130. + at.y * 90.);
    diffuseColor.rgb *= 1. + .25 * smoothstep(.004, .001, vDim.y);
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.9, 1.7, 1.5), smoothstep(.0014, .0006, abs(vDim.y - .0055)) * .4);
    diffuseColor.rgb *= mix(vec3(1.), vec3(.36, .26, .24), vDim.x);`,
  // the mark: how red it is
  flesh: `
    vec3 at = vPlace / vSize;
    diffuseColor.rgb *= mix(vec3(1.04, 1.03, 1.), vec3(1.05, .8, .7), clamp(vDim.y, 0., 1.)) * (.96 + .08 * cloudy(vec2(abs(at.x), at.y) * 60. + at.z * 40.));
    diffuseColor.rgb *= mix(vec3(1.), vec3(.7, .4, .3), vDim.x * .85);`,
  // the mark: 1 it grows down, 0 it grows to the sides
  hair: `
    vec3 at = vPlace / vSize; at.x = abs(at.x);
    vec2 lock = vDim.y > .5 ? vec2((at.x + at.z) * 130. + 3. * cloudy(at.xy * 30.), at.y * 14.) : vec2((at.y + at.x * .35) * 260., at.x * 24.);
    float strand = cloudy(lock) * .6 + cloudy(lock * vec2(2.7, 1.) + 9.) * .4;
    diffuseColor.rgb *= .6 + .95 * strand;
    diffuseColor.rgb *= mix(1., .4, vDim.x);
    bump = .003 * strand * nearness(lock);`,
  // plaited in rings. The mark: 0 the brim, 1 the crown
  straw: `
    vec3 at = vPlace / vSize;
    float turn = atan(at.z, at.x) / 6.28319 + .5, far = length(at.xz), row = (vDim.y > .5 && far > .055 ? at.y : far) / .0085, line = floor(row), along1 = turn * 90. + mod(line, 2.) * .5;
    float near = nearness(vec2(row, along1)), knot = sin(fract(row) * 3.14159) * (.55 + .45 * abs(sin((along1 + fract(row) * .6) * 3.14159)));
    diffuseColor.rgb *= mix(.92, .62 + .5 * knot, near) * (.88 + .24 * around(vec2(turn * 40., line), 40.));
    diffuseColor.rgb *= mix(vec3(1.), vec3(.5, .32, .2), vDim.x);
    bump = .0028 * knot * near;`,
  brass: 'diffuseColor.rgb *= (.8 + .45 * smoothstep(-.4, .9, vFace.y + vFace.z * .6)) * mix(vec3(1.), vec3(.45, .3, .2), vDim.x * .8);',
  gloss: 'diffuseColor.rgb *= mix(vec3(1.), vec3(.6, .45, .42), smoothstep(.2, .9, vDim.x));',
};

// these also set bump, and the light falls into their furrows
export const hasRelief = (skin: string) => ['bark', 'sawn', 'hair', 'straw'].includes(skin);
// how rough a surface is, if it is not .9
export const SHINE: Partial<Record<string, number>> = { leather: .55, brass: .32, flesh: .62, gloss: .15 };
export const RELIEF = `
      { // light falls into the furrows
        vec3 alongX = dFdx(-vViewPosition), alongY = dFdy(-vViewPosition), a = cross(alongY, normal), b = cross(normal, alongX);
        float size = dot(alongX, a);
        normal = normalize(abs(size) * normal - sign(size) * (dFdx(bump) * a + dFdy(bump) * b));
      }`;
