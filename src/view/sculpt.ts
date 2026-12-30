// Models round figures like clay. A form tells how far a point is from its surface (below 0: inside), forms melt into each other, and at the end the surface gets its triangles
import * as THREE from 'three';

export type Form = (x: number, y: number, z: number) => number;
export type Spot = [x: number, y: number, z: number];
const { min, max, abs, hypot, ceil } = Math;

export const ball = ([a, b, c]: Spot, r: number): Form => (x, y, z) => hypot(x - a, y - b, z - c) - r;
export const egg = ([a, b, c]: Spot, [p, q, r]: Spot): Form => (x, y, z) => {
  const u = (x - a) / p, v = (y - b) / q, w = (z - c) / r, far = hypot(u, v, w), steep = hypot(u / p, v / q, w / r);
  return steep < 1e-6 ? -min(p, q, r) : far * (far - 1) / steep;
};
// a limb from a to b, thick at a and at b
export const limb = (a: Spot, b: Spot, ra: number, rb = ra): Form => {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], long = dx * dx + dy * dy + dz * dz;
  return (x, y, z) => {
    const u = x - a[0], v = y - a[1], w = z - a[2], t = min(1, max(0, (u * dx + v * dy + w * dz) / long));
    return hypot(u - dx * t, v - dy * t, w - dz * t) - ra - (rb - ra) * t;
  };
};
// half: half of its sizes, round: of its edges
export const block = ([a, b, c]: Spot, [p, q, r]: Spot, round: number): Form => (x, y, z) => {
  const u = abs(x - a) - p + round, v = abs(y - b) - q + round, w = abs(z - c) - r + round;
  return hypot(max(u, 0), max(v, 0), max(w, 0)) + min(0, max(u, v, w)) - round;
};
// a disc or a pipe piece that stands: half high
export const drum = ([a, b, c]: Spot, r: number, half: number, round: number): Form => (x, y, z) => {
  const u = hypot(x - a, z - c) - r + round, v = abs(y - b) - half + round;
  return hypot(max(u, 0), max(v, 0)) + min(0, max(u, v)) - round;
};

export const melt = (a: number, b: number, k: number) => { const h = max(0, k - abs(a - b)) / k; return min(a, b) - h * h * k / 4; };
export const carve = (a: number, b: number, k: number) => -melt(-a, -b, k); // only what is in both
export const join = (k: number, ...forms: Form[]): Form => (x, y, z) => { let d = forms[0](x, y, z); for (let i = 1; i < forms.length; i++) d = k ? melt(d, forms[i](x, y, z), k) : min(d, forms[i](x, y, z)); return d; };
export const grow = (form: Form, by: number): Form => (x, y, z) => form(x, y, z) - by;
// the same on both sides
export const both = (form: Form): Form => (x, y, z) => form(abs(x), y, z);
export const mirror = (form: Form, side: number): Form => side > 0 ? form : (x, y, z) => form(-x, y, z);
// turned around the point at, first around y, then around x, then around z
export const turned = (form: Form, at: Spot, rx: number, ry = 0, rz = 0): Form => {
  const e = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).elements;
  return (x, y, z) => { const u = x - at[0], v = y - at[1], w = z - at[2]; return form(e[0] * u + e[1] * v + e[2] * w, e[4] * u + e[5] * v + e[6] * w, e[8] * u + e[9] * v + e[10] * w); };
};
// where somebody who looks from the front (from: 1) or from behind (-1) sees the form at x, y
export function seen(form: Form, x: number, y: number, from = 1): number {
  let out = .4 * from, step = -.004 * from;
  while (form(x, y, out) > 0 && abs(out) <= .4001) out += step;
  for (let i = 0; i < 12; i++) { step /= 2; out += form(x, y, out) > 0 ? step : -step; }
  return out;
}

// from, to: the corners of the space where it is. fine: the size of its triangles. mark: something the paint needs to know, see finish.ts
export interface Solid { form: Form; from: Spot; to: Spot; fine: number; mark?: Form }

// around: everything that takes light away from it
export function sculpt({ form, from: low, to: high, fine: h, mark }: Solid, around: Form): THREE.BufferGeometry {
  const from = low.map(q => q - 2 * h), to = high.map(q => q + 2 * h); // what touches the wall of the space would stay open
  const B = 4, [nx, ny, nz] = [0, 1, 2].map(i => ceil((to[i] - from[i]) / h / B) * B + 1), field = new Float32Array(nx * ny * nz), at = (i: number, j: number, k: number) => (k * ny + j) * nx + i;
  // far from the surface one look is enough for a whole block
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const middle = form(from[0] + (i + 1.5) * h, from[1] + (j + 1.5) * h, from[2] + (k + 1.5) * h), far = abs(middle) > h * 6;
    for (let c = k; c < min(nz, k + B); c++) for (let b = j; b < min(ny, j + B); b++) for (let a = i; a < min(nx, i + B); a++) field[at(a, b, c)] = far ? middle : form(from[0] + a * h, from[1] + b * h, from[2] + c * h);
  }
  const point = new Int32Array(nx * ny * nz).fill(-1), points: number[] = [], normals: number[] = [], dims: number[] = [], faces: number[] = [], E = h * .3;
  const steep = (x: number, y: number, z: number): Spot => {
    const a = form(x + E, y, z) - form(x - E, y, z), b = form(x, y + E, z) - form(x, y - E, z), c = form(x, y, z + E) - form(x, y, z - E), long = hypot(a, b, c) || 1;
    return [a / long, b / long, c / long];
  };
  // one point in every cell that the surface goes through
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let x = 0, y = 0, z = 0, many = 0;
    for (let axis = 0; axis < 3; axis++) for (let n = 0; n < 4; n++) {
      const p = n & 1, q = n >> 1, a = axis === 0 ? 0 : p, b = axis === 1 ? 0 : axis === 0 ? p : q, c = axis === 2 ? 0 : q;
      const one = field[at(i + a, j + b, k + c)], two = field[at(i + a + +(axis === 0), j + b + +(axis === 1), k + c + +(axis === 2))];
      if (one < 0 === two < 0) continue;
      const t = one / (one - two);
      x += a + (axis === 0 ? t : 0); y += b + (axis === 1 ? t : 0); z += c + (axis === 2 ? t : 0); many++;
    }
    if (!many) continue;
    x = from[0] + (i + x / many) * h; y = from[1] + (j + y / many) * h; z = from[2] + (k + z / many) * h;
    let n = steep(x, y, z);
    for (let again = 0; again < 2; again++) { const d = min(h / 2, max(-h / 2, form(x, y, z))); x -= n[0] * d; y -= n[1] * d; z -= n[2] * d; n = steep(x, y, z); }
    point[at(i, j, k)] = points.length / 3;
    points.push(x, y, z);
    normals.push(...n);
    let dark = 0;
    for (const [far, much] of [[.01, .4], [.025, .35], [.06, .25]]) dark += much * min(1, max(0, 1 - around(x + n[0] * far, y + n[1] * far, z + n[2] * far) / far));
    dims.push(dark, mark ? mark(x, y, z) : 1);
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const inside = field[at(i, j, k)] < 0;
    for (let axis = 0; axis < 3; axis++) {
      if (inside === field[at(i + +(axis === 0), j + +(axis === 1), k + +(axis === 2))] < 0) continue;
      const [a, b, c, d] = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([p, q]) => point[axis === 0 ? at(i, j - p, k - q) : axis === 1 ? at(i - q, j, k - p) : at(i - p, j - q, k)]);
      faces.push(...inside ? [a, b, c, a, c, d] : [a, c, b, a, d, c]);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('dim', new THREE.Float32BufferAttribute(dims, 2));
  geometry.setIndex(faces);
  return geometry;
}
