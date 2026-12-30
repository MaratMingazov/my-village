// A farmer as in doc/farmer2.jpg, modelled round with view/sculpt.ts. One unit high, looks along +z, every limb is measured from its joint, as in people.ts
import type * as THREE from 'three';
import { ball, block, both, carve, drum, egg, grow, join, limb, melt, mirror, sculpt, seen, turned, type Form, type Solid, type Spot } from '../sculpt';
import type { Joint, Person } from './people';
import { P, type Part } from './parts';

const { sin, abs, min, max, hypot, atan2, PI } = Math;
const smooth = (q: number) => { const t = min(1, max(0, q)); return t * t * (3 - 2 * t); };
const HIP = .34, NECK = .385, SHOULDER: Spot = [.15, .315, -.005], HAND: Spot = [.016, -.345, .04];

/* ───────── Body ───────── */
const trunk = join(.07, egg([0, .255, -.008], [.132, .12, .092]), egg([0, .125, .012], [.134, .135, .11]), egg([0, .03, .002], [.124, .07, .097]), both(limb([.062, .01, .002], [.062, -.03, .002], .062, .058)), both(limb([.03, .325, -.012], [.115, .315, -.01], .05, .046)));
const creased = (form: Form, deep: number): Form => (x, y, z) => form(x, y, z) + deep * (sin(y * 62 + abs(x) * 30 + sin(z * 25) * 1.5) * .6 + sin(y * 31 - abs(x) * 55 + 1) * .4);
const near = (form: Form, outer: number, where: Form): Form => (x, y, z) => { const d = form(x, y, z); return carve(max(d - outer, -.014 - d), where(x, y, z), .008); }; // a layer on it, only at where. It goes deep inside, thin things would get holes
// how far below the upper edge of the overalls a point is: high in front, lower at the sides
const bib: Form = (x, y, z) => { const wide = z > 0 ? .078 : .06, high = z > 0 ? .262 : .235; return y - (.125 + (high - .125) * (1 - smooth((abs(x) - wide) / .05))); };
const shirt: Form = (x, y, z) => { const d = creased(trunk, .0022)(x, y, z), open = max(abs(x) - (y - .3) * .5, .3 - y, -z); return carve(carve(d, .07 - y, .01), -open, .006); };
const overalls: Form = (x, y, z) => carve(creased(grow(trunk, .007), .0014)(x, y, z), bib(x, y, z), .008);
const strap: Form = (x, y, z) => max(abs(abs(x) - .068 - .1 * max(0, y - .26)) - .0165, (z > 0 ? .232 : .2) - y);
const chest = (x: number, y: number, up: number): Spot => [x, y, seen(trunk, x, y) + up];
const flat = (x: number, y: number, p: number, q: number, r: number): Form => (a, b, c) => c < 0 ? .1 : hypot(max(0, abs(a - x) - p + r), max(0, abs(b - y) - q + r)) - r;
const pocket = flat(0, .2, .046, .034, .012);
const BELT = .092, buckle = seen(trunk, 0, BELT) + .017;
const pouchAt: Spot = [.122, .052, .066], pouch = turned(join(0, block([0, 0, 0], [.03, .042, .017], .01), block([0, .021, .003], [.033, .024, .019], .009)), pouchAt, .04, .95);
const neck = join(.03, limb([0, .33, -.008], [0, .42, 0], .047, .043), egg([0, .3, .035], [.05, .06, .05]));
const collar = join(.004, both(turned(block([0, 0, 0], [.031, .019, .0085], .008), [.037, .357, .058], -.75, .5, -.62)), (x, y, z) => { const d = hypot(x, z + .006) - .053; return max(abs(d) - .0085, abs(y - .366 - z * -.25) - .017, z - .035); });
const CLASP = chest(.069, .27, .017)[2];
const button = (at: Spot, r: number): Form => turned(drum([0, 0, 0], r, .004, .003), at, PI / 2 - .12);

/* ───────── Head ───────── */
const LID = .108, EYE: Spot = [.0325, LID, .0665];
const skull = join(.045, egg([0, .108, -.006], [.082, .092, .085]), egg([0, .048, .016], [.067, .05, .064]), both(ball([.042, .073, .046], .031)));
const nose = join(.014, limb([0, .118, .077], [0, .084, .093], .009, .013), ball([0, .078, .1], .0195), both(ball([.0165, .073, .09], .0115)));
const ears = both((x, y, z) => carve(egg([.087, .09, -.008], [.015, .027, .019])(x, y, z), -egg([.1, .092, .002], [.009, .017, .01])(x, y, z), .008));
const face: Form = (x, y, z) => {
  let d = melt(skull(x, y, z), nose(x, y, z), .016);
  d = carve(d, -both(egg([.0335, LID, .087], [.0205, .0155, .018]))(x, y, z), .014); // where the eyes lie
  return min(melt(d, egg([0, .034, .074], [.021, .0075, .011])(x, y, z), .01), melt(d, ears(x, y, z), .012));
};
const lids = both((x, y, z) => carve(ball(EYE, .0202)(x, y, z), min(LID + .0118 - y - (x - .03) * .15, y - LID + .0125), .003));
const eyes = both(ball(EYE, .0172));
const looks = (r: number, out: number): Form => both(ball([EYE[0] - .0015, EYE[1] + .0008, EYE[2] + out], r));
const onFace = (x: number, y: number, up: number): Spot => [x, y, seen(skull, x, y) + up];
const brows = both(join(.008, limb(onFace(.013, .1465, .004), onFace(.034, .1495, .005), .005, .0068), limb(onFace(.034, .1495, .005), onFace(.057, .139, .003), .0068, .003)));
const moustache = both(join(.012, limb([.004, .0605, .092], [.026, .0545, .09], .0105, .0135), limb([.026, .0545, .09], [.05, .049, .074], .0125, .0075), limb([.05, .049, .074], [.061, .056, .066], .0065, .0025)));
const HAT: Spot = [0, .172, -.01], TILT = -.21;
const hair: Form = (x, y, z) => {
  const wave = .0035 * sin(x * 90 + y * 20) + .0025 * sin(z * 110 + y * 45), d = grow(skull, .011)(x, y, z) + wave;
  const lock = join(.01, limb([-.03, .172, .066], [.014, .163, .078], .012, .006), limb([.012, .174, .068], [.045, .162, .068], .012, .005), limb([-.045, .172, .055], [-.06, .153, .056], .012, .006))(x, y, z);
  const side = z - .012 - .5 * max(0, y - .12) + 1.2 * max(0, .085 - y); // down to the ears
  return carve(melt(carve(carve(d, side, .008), .035 - y - .3 * z, .012), lock, .01), y - .173 - .2 * z, .004);
};
// the hat has a space of its own: its middle is where the brim begins
const crown: Form = join(.012, drum([0, .04, 0], .083, .05, .032), egg([0, .075, 0], [.068, .028, .068]));
const brim: Form = (x, y, z) => {
  const r = hypot(x, z), a = atan2(z, x), droop = -.55 * max(0, r - .08) ** 1.6 * 2 + .006 * sin(a * 3 + .6) * (r / .16) ** 2 + .003 * sin(a * 7) * (r / .16) ** 3, edge = .168 + .0022 * sin(a * 38) + .0016 * sin(a * 61);
  return carve(abs(y - droop) - .0078, r - edge, .006);
};
const hat: Form = (x, y, z) => melt(brim(x, y, z), crown(x, y, z), .012), band: Form = (x, y, z) => max(crown(x, y, z) - .0035, abs(y - .017) - .0085);

/* ───────── Arms and legs, side: -1 for the left one ───────── */
const sleeve: Form = (x, y, z) => join(.03, ball([0, -.012, 0], .054), limb([.004, -.03, 0], [.015, -.145, .004], .057, .05))(x, y, z) + .0022 * sin(y * 95 + x * 40 + sin(z * 40)) + .0015 * sin(y * 47 - z * 60);
const cuff = turned((x, y, z) => { const r = hypot(x, z); return hypot(max(0, abs(r - .049) - .004), max(0, abs(y + .003 * sin(atan2(z, x) * 3)) - .013)) - .0055; }, [.0155, -.155, .005], -.03, 0, .1);
const forearm = join(.022, limb([.015, -.14, .004], [.017, -.2, .012], .037, .0375), limb([.017, -.2, .012], [.017, -.292, .032], .0355, .0245));
const knuckle = (i: number): Form => { const z = .018 + i * .0148, y = -.352 + abs(i - 1.3) * .003; return join(.004, limb([.022, y, z], [.017, y - .021, z + .002], .0092), limb([.017, y - .021, z + .002], [.001, y - .026, z + .003], .0088, .0078)); };
const hand = join(.012, block([.02, -.33, .04], [.0135, .027, .029], .013), join(0, knuckle(0), knuckle(1), knuckle(2), knuckle(3)), join(.006, limb([.014, -.315, .062], [.001, -.338, .075], .0115, .0095), limb([.001, -.338, .075], [-.006, -.355, .07], .0095, .0078)));
const skin: Form = (x, y, z) => melt(forearm(x, y, z), hand(x, y, z), .02);
const trouser: Form = (x, y, z) => {
  const low = smooth((-.12 - y) / .1), a = atan2(z, x);
  return join(.03, limb([0, -.005, .002], [0, -.15, .004], .074, .066), limb([0, -.15, .004], [0, -.25, -.002], .066, .06))(x, y, z) + low * (.0032 * sin(y * 105 + 1.4 * sin(a * 2)) + .0015 * sin(y * 60 - a * 3)) + .0014 * sin(y * 50 + a * 2);
};
const turnup: Form = (x, y, z) => { const r = hypot(x, z + .002); return hypot(max(0, abs(r - .06) - .005), max(0, abs(y + .252 + .003 * sin(atan2(z, x) * 3 + 1)) - .0165)) - .006; };
const FLOOR = -.34;
const boot: Form = (x, y, z) => carve(join(.03, limb([0, -.25, -.006], [0, -.295, -.006], .042, .041), egg([0, -.312, -.012], [.043, .036, .048]), egg([0, -.313, .05], [.044, .032, .05]), limb([0, -.285, .01], [0, -.303, .05], .032, .026))(x, y, z), FLOOR + .012 - y, .004);
const sole: Form = (x, y, z) => { const half = .043 + .005 * smooth((z - .01) / .05), q = abs(z - .018) - (.087 - half), r = hypot(x, max(0, q)) - half; return hypot(max(0, r + .004), max(0, abs(y - FLOOR - .0085) - .003)) - .006 + (z > -.02 && z < .005 && y < FLOOR + .005 ? .002 : 0); };
const laces = join(0, ...[0, 1, 2].flatMap(i => { const y = -.268 - i * .012, z = .036 + i * .012; return [limb([-.02, y, z - .004], [.02, y - .005, z + .002], .0032), limb([.02, y, z - .004], [-.02, y - .005, z + .002], .0032)]; }), limb([0, -.264, .038], [.024, -.27, .046], .003), limb([0, -.264, .038], [-.022, -.274, .048], .003));
const outward = (form: Form, side: number) => turned(mirror(form, side), [0, 0, 0], 0, side * .2);

/* ───────── What is made of what ───────── */
interface Piece extends Solid { c: string; skin: Part['skin']; at?: Spot; rx?: number }
type Pieces = Record<string, Piece>;
const COTTON = '#d9bd85', DENIM = '#475a74', LEATHER = '#7a4227', BRASS = '#c98f3e', SKIN = '#eeae84', HAIR = '#3d2a20', STRAW = '#dda94f', BOOT = '#8a4c2c';
const TRUNK = { from: [-.18, -.11, -.14] as Spot, to: [.18, .4, .15] as Spot }, HEAD = { from: [-.11, -.01, -.11] as Spot, to: [.11, .21, .13] as Spot };
const body = {
  shirt: { form: shirt, ...TRUNK, fine: .014, c: COTTON, skin: 'linen' },
  collar: { form: collar, from: [-.09, .32, -.08], to: [.09, .41, .11], fine: .0062, c: COTTON, skin: 'linen' },
  neck: { form: neck, from: [-.08, .24, -.07], to: [.08, .44, .1], fine: .0148, c: SKIN, skin: 'flesh', mark: () => .15 },
  overalls: { form: overalls, ...TRUNK, fine: .0124, c: DENIM, skin: 'denim', mark: (x, y, z) => min(-bib(x, y, z), y > .11 ? 1 : abs(x) + .004) },
  pocket: { form: near(trunk, .0125, pocket), from: [-.06, .15, .04], to: [.06, .25, .15], fine: .007, c: DENIM, skin: 'denim', mark: (x, y) => min(-pocket(x, y, 1), abs(y - .216) + .006, abs(x) + .007) },
  straps: { form: near(trunk, .0145, strap), from: [-.13, .18, -.14], to: [.13, .4, .13], fine: .0085, c: '#35455c', skin: 'denim', mark: (x, y, z) => -strap(x, y, z) },
  belt: { form: near(trunk, .0175, (_, y) => abs(y - BELT) - .0155), from: [-.18, .06, -.14], to: [.18, .125, .16], fine: .0085, c: LEATHER, skin: 'leather', mark: (_, y) => .0155 - abs(y - BELT) },
  loops: { form: near(trunk, .0225, (x, y) => max(abs(abs(x) - .058) - .0065, abs(y - BELT) - .022)), from: [-.08, .06, -.14], to: [.08, .125, .16], fine: .0099, c: DENIM, skin: 'denim' },
  buckle: { form: join(0, (x, y, z) => { const q = max(abs(x) - .0215, abs(y - BELT) - .0175); return hypot(max(0, abs(q) - .002), max(0, abs(z - buckle) - .0015)) - .0032; }, limb([-.02, BELT, buckle + .003], [.012, BELT, buckle + .003], .0028)), from: [-.035, .06, buckle - .015], to: [.035, .125, buckle + .015], fine: .0049, c: BRASS, skin: 'brass' },
  pouch: { form: pouch, from: [.06, -.01, .01], to: [.18, .11, .125], fine: .0083, c: '#8a4a2b', skin: 'leather' },
  brass: { form: join(0, ...[-1, 1].flatMap(s => [button(chest(s * .067, .246, .017), .0115), (x: number, y: number, z: number) => { const q = max(abs(x - s * .069) - .015, abs(y - .27) - .007); return hypot(max(0, abs(q) - .001), max(0, abs(z - CLASP) - .001)) - .0024; }]), turned(ball([0, 0, .023], .0062), pouchAt, .04, .95)), from: [-.1, .03, .05], to: [.17, .29, .14], fine: .0056, c: BRASS, skin: 'brass' },
  buttons: { form: join(0, button(chest(0, .29, .003), .006), button(chest(0, .272, .004), .006)), from: [-.012, .26, .06], to: [.012, .305, .125], fine: .0042, c: '#a8743c', skin: 'brass' },
} satisfies Pieces;
const blush: Form = (x, y, z) => min(1, .15 + smooth(1 - ball([0, .076, .1], 0)(x, y, z) / .034) * .75 + smooth(1 - hypot(abs(x) - .046, y - .076, z - .066) / .032) * .55 + smooth((abs(x) - .08) / .015) * .5);
const head = {
  face: { form: face, ...HEAD, fine: .0066, c: SKIN, skin: 'flesh', mark: blush },
  lids: { form: lids, from: [-.056, .085, .04], to: [.056, .13, .09], fine: .0036, c: SKIN, skin: 'flesh', mark: () => .45 },
  eyes: { form: eyes, from: [-.056, .085, .04], to: [.056, .13, .09], fine: .0042, c: '#f4efe6', skin: 'gloss' },
  iris: { form: looks(.0098, .0088), from: [-.05, .094, .06], to: [.05, .122, .092], fine: .0026, c: '#6b4326', skin: 'gloss' },
  pupil: { form: looks(.0056, .0137), from: [-.045, .098, .066], to: [.045, .118, .092], fine: .002, c: '#17110f', skin: 'gloss' },
  hair: { form: hair, ...HEAD, fine: .0099, c: HAIR, skin: 'hair' },
  brows: { form: brows, from: [-.07, .12, .04], to: [.07, .155, .11], fine: .0049, c: HAIR, skin: 'hair', mark: () => 0 },
  moustache: { form: moustache, from: [-.07, .035, .05], to: [.07, .08, .115], fine: .0049, c: HAIR, skin: 'hair', mark: () => 0 },
  hat: { form: hat, from: [-.18, -.045, -.18], to: [.18, .115, .18], fine: .0088, c: STRAW, skin: 'straw', mark: (_, y) => y > .01 ? 1 : 0, at: HAT, rx: TILT },
  band: { form: band, from: [-.095, 0, -.095], to: [.095, .035, .095], fine: .0075, c: '#8a5a30', skin: 'leather', at: HAT, rx: TILT },
} satisfies Pieces;
const arm = (side: number) => ({
  sleeve: { form: mirror(sleeve, side), from: [-.08, -.21, -.075], to: [.08, .07, .075], fine: .0124, c: COTTON, skin: 'linen' },
  cuff: { form: mirror(cuff, side), from: [-.085, -.19, -.07], to: [.085, -.12, .08], fine: .0091, c: '#cfb27a', skin: 'linen' },
  skin: { form: mirror(skin, side), from: [-.065, -.4, -.045], to: [.065, -.09, .1], fine: .0079, c: SKIN, skin: 'flesh', mark: (_, y) => .15 + .3 * smooth((-.34 - y) / .03) },
} satisfies Pieces);
const leg = (side: number) => ({
  trouser: { form: mirror(trouser, side), from: [-.085, -.33, -.085], to: [.085, .075, .085], fine: .0124, c: DENIM, skin: 'denim', mark: (x, _, z) => x * side > 0 ? abs(z) + .003 : 1 },
  turnup: { form: mirror(turnup, side), from: [-.08, -.285, -.08], to: [.08, -.22, .08], fine: .0078, c: '#8d8674', skin: 'linen' },
  boot: { form: outward(boot, side), from: [-.08, -.345, -.085], to: [.08, -.2, .115], fine: .0099, c: BOOT, skin: 'leather', mark: (_, y) => y - FLOOR - .014 },
  sole: { form: outward(sole, side), from: [-.085, -.345, -.095], to: [.085, -.31, .125], fine: .0072, c: '#5a3220', skin: 'leather' },
  laces: { form: outward(laces, side), from: [-.045, -.31, .01], to: [.045, -.25, .085], fine: .0049, c: '#4a2a1b', skin: 'leather' },
} satisfies Pieces);
const LIMBS = { body, head, armL: arm(-1), armR: arm(1), legL: leg(-1), legR: leg(1) } satisfies Partial<Record<Joint, Pieces>>;

type Names = { [L in keyof typeof LIMBS]: `farmer ${L} ${keyof (typeof LIMBS)[L] & string}` }[keyof typeof LIMBS];
// the shapes are made when somebody needs them for the first time
export const FARMER = {} as Record<Names, () => THREE.BufferGeometry>;
const SMALL = ['pocket', 'straps', 'loops', 'buckle', 'brass', 'buttons', 'iris', 'pupil', 'lids', 'brows', 'laces']; // they take no light away from the others
const limbs: Person['limbs'] = { tool: [
  P('timber', 0, .21, 0, .0125, .62, .0125, '#a77a4c', { skin: 'timber' }), P('rbox', 0, .5, .05, .1, .014, .12, '#7d868d', { rx: .3, skin: 'iron' }), P('timber', 0, .5, .004, .019, .04, .019, '#6d757c', { skin: 'iron' }),
] };
for (const [joint, pieces] of Object.entries(LIMBS) as [Joint, Pieces][]) {
  const all = Object.entries(pieces).filter(([name]) => !SMALL.includes(name)).map(([, piece]) => piece), shades = join(0, ...all.map(({ form, at, rx }) => at ? turned(form, at, rx ?? 0) : form));
  limbs[joint] = Object.entries(pieces).map(([name, piece]) => {
    const key = `farmer ${joint} ${name}` as Names, own = piece.at ? join(0, ...all.filter(({ at }) => at === piece.at).map(({ form }) => form)) : shades;
    let made: THREE.BufferGeometry | undefined;
    FARMER[key] = () => made ??= sculpt(piece, own);
    return P(key, ...(piece.at ?? [0, 0, 0] as Spot), 1, 1, 1, piece.c, { skin: piece.skin, rx: piece.rx });
  });
}
export const farmer: Person = {
  work: 'hoe', long: .5, rest: .2, limbs,
  joints: { body: [0, HIP, 0], legL: [-.066, HIP, 0], legR: [.066, HIP, 0], head: [0, NECK, 0], armL: [-SHOULDER[0], SHOULDER[1], SHOULDER[2]], armR: SHOULDER, tool: HAND },
};
