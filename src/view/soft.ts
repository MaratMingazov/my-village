// Soft shapes for things that are seen from near: thick canvas with round edges, smooth poles. Their shadows in folds and under the cloth are part of the shape:
// dim: how dark a point is because little light gets there, 0..1, and how far it is from the edge of the cloth
import * as THREE from 'three';

type Point = [x: number, y: number, z: number];
const { sin, cos, abs, min, max, exp, hypot, sqrt, PI } = Math;
const smooth = (q: number) => { const t = min(1, max(0, q)); return t * t * (3 - 2 * t); };

const ROUND = .02, HEM = .05;
// lines of the grid: close together at both edges, so that these can be round
const lines = (many: number) => [0, .1, .4, 1].map(q => q * ROUND).concat(Array.from({ length: many - 1 }, (_, i) => ROUND + (1 - 2 * ROUND) * (i + 1) / many), [1, .4, .1, 0].map(q => 1 - q * ROUND));

// a cloth with two sides that meet in a round edge. at: its middle, dark: how dim its upper and its lower side are
function thick(wide: number, long: number, depth: number, at: (u: number, v: number) => Point, dark: (u: number, v: number, below: boolean) => number): THREE.BufferGeometry {
  const us = lines(wide), vs = lines(long), points: number[] = [], dims: number[] = [], faces: number[] = [], E = .002;
  for (const side of [1, -1]) {
    const first = points.length / 3;
    for (const u of us) for (const v of vs) {
      const [x, y, z] = at(u, v), a = at(min(1, u + E), v), b = at(max(0, u - E), v), c = at(u, min(1, v + E)), d = at(u, max(0, v - E));
      const n = new THREE.Vector3(c[0] - d[0], c[1] - d[1], c[2] - d[2]).cross(new THREE.Vector3(a[0] - b[0], a[1] - b[1], a[2] - b[2])).normalize();
      const edge = min(u, 1 - u, v, 1 - v), round = sqrt(max(0, 1 - (1 - min(1, edge / ROUND)) ** 2)), up = side * depth / 2 * round * (1 + .7 * smooth((HEM - edge) / .012));
      points.push(x + n.x * up, y + n.y * up, z + n.z * up);
      dims.push(dark(u, v, side < 0), edge);
    }
    for (let i = 0; i < us.length - 1; i++) for (let j = 0; j < vs.length - 1; j++) {
      const a = first + i * vs.length + j, b = a + vs.length;
      faces.push(...side > 0 ? [a, a + 1, b, b, a + 1, b + 1] : [a, b, a + 1, b, b + 1, a + 1]);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.setAttribute('dim', new THREE.Float32BufferAttribute(dims, 2));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
}

// Folds of the big sheet: from where it is held to where it is held, how deep and how wide. In u (down) and v (along)
const FOLDS: [u0: number, v0: number, u1: number, v1: number, deep: number, wide: number][] = [[0, .03, 1, .2, .02, .05], [0, .97, .95, .72, .026, .055], [0, .1, .98, .5, .014, .045], [.1, .92, 1, .52, .015, .05], [.45, .3, 1, .03, .016, .045], [.4, .75, 1, .97, .018, .05]];
const foldAt = (u: number, v: number, folds = FOLDS) => folds.reduce((sum, [u0, v0, u1, v1, deep, wide]) => {
  const du = u1 - u0, dv = v1 - v0, q = min(1, max(0, ((u - u0) * du + (v - v0) * dv) / (du * du + dv * dv))), far = hypot(u - u0 - du * q, v - v0 - dv * q);
  return sum + deep * exp(-((far / wide) ** 2)) * (.45 + .55 * sin(PI * q));
}, 0);
const sheetAt = (u: number, v: number): Point => {
  const between = 1 - (2 * v - 1) ** 2, loose = sin(v * PI * 2) ** 2, fold = foldAt(u, v);
  return [u + .06 * u ** 7 * (1 - loose) - fold * .5, 1 - u - .1 * sin(PI * u) * (.6 + .4 * between) - .05 * between * (1 - u) + (.1 * loose + .03) * u ** 6 - fold, v - .5];
};

// A roof that is tied to a rail at four points along each side, its edge hangs down a little
const ROOF_FOLDS: typeof FOLDS = [[0, .04, 1, .3, .018, .05], [0, .96, 1, .7, .02, .05], [.1, .4, 1, .34, .011, .04], [.05, .62, 1, .67, .013, .045], [.5, .1, 1, .02, .014, .04], [.45, .85, 1, .98, .014, .045]];
const roofFold = (u: number, v: number) => foldAt(u, v, ROOF_FOLDS);
const roofAt = (u: number, v: number): Point => {
  const between = 1 - (2 * v - 1) ** 2, loose = sin(v * PI * 3) ** 2, fold = roofFold(u, v);
  return [u - .035 * loose * u ** 5 - fold * .5, 1 - u - .085 * sin(PI * u) - .05 * between * (1 - u * .7) - .05 * smooth((u - .88) / .12) + (.07 * (1 - loose)) * u ** 6 - fold, v - .5];
};

// A tent with walls: its outline from the ground on the left over the ridge to the ground on the right. eave: how high the walls are, of the whole
const LOW = .34, HIGH = .44;
const outline = (q: number, eave = LOW): [number, number] => {
  const s = q < .5 ? -1 : 1, t = abs(q - .5) * 2, wall = smooth((t - .62) / .16), up = t < .7 ? 1 - (1 - eave) * (t / .7) : eave * (1 - (t - .7) / .3);
  return [s * (min(1, t / .7) - .035 * sin(PI * min(1, t / .7)) + .02 * wall * sin(PI * (1 - up / eave))), max(0, up - .03 * exp(-(((t - .7) / .09) ** 2)) - .05 * exp(-((t / .06) ** 2)))];
};
// half of its front, side: -1 or 1, open: how far it is drawn aside at the ground
const half = (side: number, open: number, eave = LOW) => thick(14, 12, .02, (t, s) => {
  const y = 1 - t, edge = y > eave ? (1 - y) / (1 - eave) : 1, from = open * t ** 1.5, a = side > 0 ? 1 - s : s;
  return [side * (from + (edge * .98 - from) * a), y * .97, .05 * sin(a * 9 + side) * t * (1 - a) + .16 * open * t * (1 - a) ** 2];
}, (t, s, below) => below ? .6 : .5 * smooth((.4 - t) / .4) + .3 * smooth((t - .9) / .1) + .16 * (.5 + .5 * sin((side > 0 ? 1 - s : s) * 9 + side + 1.4)) * t);

// the snow on the upper part of a cloth
function snowOn(cloth: (u: number, v: number) => Point): THREE.BufferGeometry {
  const snow = thick(12, 30, .01, (u, v) => {
    const [x, y, z] = cloth(u * (.62 + .05 * sin(v * 15) + .03 * sin(v * 37)), .015 + v * .97), up = .045 * (1 - u ** 5) * min(1, min(v, 1 - v) * 20 + .3);
    return [x + up * .6, y + up, z];
  }, () => 0), dim = snow.getAttribute('dim');
  for (let i = 0; i < dim.count; i++) dim.setY(i, 1); // it has no hem
  return snow;
}

// A log along y with its bark, a bit thinner at the upper end. The bark and the rings are painted, see skins.ts. dim: 0 and how far from the heart, 2 on the bark
const barkAt = (a: number, y: number) => (1 - .06 * y) * (1 + .03 * sin(a * 3 + y * 4) + .022 * sin(a * 7 - y * 6) + .014 * sin(a * 11 + y * 17) + .012 * sin(y * 13));
const log = (() => {
  const AROUND = 28, rows: [y: number, r: number][] = [[-.5, .95], [-.49, 1], ...Array.from({ length: 9 }, (_, i): [number, number] => [-.4 + i * .1, 1]), [.49, 1], [.5, .95]];
  const points: number[] = [], dims: number[] = [], faces: number[] = [];
  const ring = (y: number, r: number, far: number) => { for (let i = 0; i <= AROUND; i++) { const a = i / AROUND * 2 * PI, k = r * barkAt(i % AROUND / AROUND * 2 * PI, y); points.push(cos(a) * k, y, sin(a) * k); dims.push(0, far); } };
  for (const [y, r] of rows) ring(y, r, 2);
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < AROUND; i++) { const a = j * (AROUND + 1) + i, b = a + AROUND + 1; faces.push(a, b, a + 1, a + 1, b, b + 1); }
  for (const end of [-1, 1]) { // the cuts have points of their own, so their edge is sharp
    const heart = points.length / 3;
    points.push(0, end / 2, 0);
    dims.push(0, 0);
    ring(end / 2, .95, 1);
    for (let i = 1; i <= AROUND; i++) faces.push(heart, ...end > 0 ? [heart + i + 1, heart + i] : [heart + i, heart + i + 1]);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.setAttribute('dim', new THREE.Float32BufferAttribute(dims, 2));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  const normal = geometry.getAttribute('normal'); // no seam where the bark closes
  for (let j = 0; j < rows.length; j++) {
    const a = j * (AROUND + 1), b = a + AROUND, n = new THREE.Vector3().fromBufferAttribute(normal, a).add(new THREE.Vector3().fromBufferAttribute(normal, b)).normalize();
    for (const i of [a, b]) normal.setXYZ(i, n.x, n.y, n.z);
  }
  return geometry;
})();
// snow on a log that lies with rx: a quarter, up is -z
const logsnow = (() => {
  const snow = thick(10, 20, .04, (u, v) => {
    const wide = .95 + .16 * sin(v * 17) + .1 * sin(v * 31 + 1), a = -PI / 2 + (u - .5) * 2 * wide, k = 1.03 + .13 * cos((u - .5) * PI) * min(1, min(v, 1 - v) * 12 + .2);
    return [cos(a) * k, (v - .5) * .97, sin(a) * k];
  }, () => 0), dim = snow.getAttribute('dim');
  for (let i = 0; i < dim.count; i++) dim.setY(i, 1);
  return snow;
})();

// snow on something flat, with an uneven edge. It is 1 wide, 1 long and lies on 0
const flatsnow = (() => {
  const snow = thick(20, 32, .008, (u, v) => {
    const x = (u - .5) * (.95 + .05 * sin(v * 19) + .03 * sin(v * 43)), z = (v - .5) * (.96 + .025 * sin(u * 11 + 1)), in1 = sqrt(min(1, min(u, 1 - u) / .12)) * sqrt(min(1, min(v, 1 - v) / .07));
    return [x, in1 * (.85 + .15 * sin(u * 7 + v * 9)), z];
  }, () => 0), dim = snow.getAttribute('dim');
  for (let i = 0; i < dim.count; i++) dim.setY(i, 1);
  return snow;
})();

export const SOFT = {
  flatsnow,
  log, logsnow,
  sheet: thick(26, 44, .026, sheetAt, (u, v, below) => {
    const edge = min(1 - u, v, 1 - v);
    return below ? .25 + .45 * smooth(edge / .25) : min(.6, foldAt(u, v) * 11 + .12 * smooth((.12 - u) / .12) - .1 * smooth((.03 - edge) / .03));
  }),
  sheetsnow: snowOn(sheetAt),
  inner: thick(48, 14, .02, (q, v) => [...outline(1 - q), v - .5] as Point, (q, v, below) => {
    const t = abs(q - .5) * 2; // dark under the sheet and near the ground
    return below ? .65 : .42 * smooth((.92 - t) / .2) + .3 * smooth((t - .93) / .07) + .06 * sin(v * 19 + q * 9);
  }),
  roof: thick(22, 48, .026, roofAt, (u, v, below) => below ? .2 + .45 * smooth(min(1 - u, v, 1 - v) / .2) : min(.6, roofFold(u, v) * 12 + .12 * smooth((.1 - u) / .1))),
  roofsnow: snowOn(roofAt),
  cabin: thick(40, 56, .02, (q, v) => {
    const [x, y] = outline(1 - q, HIGH), t = abs(q - .5) * 2, wall = smooth((t - .7) / .15); // the walls hang in folds
    const sag = .1 * sin(PI * min(1, t / .75)) * min(1, min(v, 1 - v) * 8); // it hangs lower than the roof above it
    return [x + Math.sign(x) * wall * (.022 * sin(v * 41) + .016 * sin(v * 23 + 2)), y - sag, v - .5];
  }, (q, v, below) => {
    const t = abs(q - .5) * 2, fold = .5 - .5 * sin(v * 41) * .6 - .5 * sin(v * 23 + 2) * .4;
    return below ? .55 : .45 * smooth((.88 - t) / .14) + .22 * smooth((t - .93) / .07) + .26 * fold * smooth((t - .7) / .1);
  }),
  doorL: half(-1, .62, HIGH), doorR: half(1, .62, HIGH), wallL: half(-1, 0, HIGH), wallR: half(1, 0, HIGH),
  frontL: half(-1, .16), frontR: half(1, .5), behindL: half(-1, 0), behindR: half(1, 0),
  // a pole along y with round ends, not quite straight
  timber: (() => {
    const rings: [number, number][] = [[0, -.5], [.8, -.5], [.97, -.493], [1, -.48], ...Array.from({ length: 9 }, (_, i): [number, number] => [1 - .012 * i, -.38 + i * .095]), [.88, .48], [.85, .493], [.7, .5], [0, .5]];
    const geometry = new THREE.LatheGeometry(rings.map(([r, y]) => new THREE.Vector2(r, y)), 14), at = geometry.getAttribute('position');
    for (let i = 0; i < at.count; i++) { const y = at.getY(i), a = Math.atan2(at.getZ(i), at.getX(i)), k = 1 + .05 * sin(a * 3 + y * 7) + .04 * sin(y * 23); at.setXYZ(i, at.getX(i) * k + .12 * sin(y * 5), y, at.getZ(i) * k + .1 * cos(y * 6)); }
    geometry.computeVertexNormals();
    return geometry;
  })(),
  ring: new THREE.TorusGeometry(1, .24, 8, 20).rotateX(PI / 2),
};
