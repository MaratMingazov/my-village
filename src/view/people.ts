// Draws people and moves them. What they look like is in models/people.ts.
import * as THREE from 'three';
import { createParts, type Pool } from './instances';
import { JOINTS, LEG, type Joint, type Person } from './models/people';
import type { Seasons } from './seasons';

export const HIGH = .66; // how high a person is in the world. The smallest grown trees are .85, long grass is about .4
const STEP = .6; // how far the legs swing
export const STRIDE = 4 * LEG * HIGH * Math.sin(STEP); // the way of two steps, so the feet do not slip

export type Doing = 'stand' | 'walk' | 'work';
type Turn = [x: number, y?: number, z?: number];
export interface Pose { turns: Partial<Record<Joint, Turn>>; up: number } // turns: of the joints, around x, y and z, up: of the whole body

const { sin, cos, abs, min, PI } = Math;
const ease = (q: number) => { const t = Math.min(1, Math.max(0, q)); return t * t * (3 - 2 * t); };
// one blow: slowly back, fast forward, then a rest. 0: drawn back, 1: it hits
const blow = (t: number, period: number) => { const q = (t / period % 1 + 1) % 1; return q < .5 ? 1 - ease(q / .5) : q < .62 ? ((q - .5) / .12) ** 2 : 1; };

// t: in seconds, while walking: in strides
export function poseOf({ work, limbs, long, rest = .5 }: Person, doing: Doing, t: number): Pose {
  if (doing === 'walk' || work === 'carry' && doing === 'work') {
    const s = sin(t * 2 * PI), loaded = doing === 'work', shoulders = !!limbs.tool; // the tool lies on the shoulder
    return { up: .025 * abs(cos(t * 2 * PI)) - .02, turns: {
      legL: [STEP * s], legR: [-STEP * s], body: [.06, .1 * s], head: [0, -.1 * s], armL: [-.6 * s, 0, -.08],
      armR: loaded ? [-2.7, 0, -.1] : shoulders ? [-.95 + .08 * s, 0, .12] : [.6 * s, 0, .08], tool: [rest],
    } };
  }
  if (doing === 'work') {
    if (work === 'chop') { // from the side into a trunk
      const hit = blow(t, 1.7), body = -1.05 + 1.5 * hit;
      return { up: -.01, turns: { legL: [-.2, 0, -.12], legR: [.2, 0, .12], body: [.1, body], head: [0, -body * .7 + .3], armR: [-1.35, 0, -.28], armL: [-1.35, 0, .5], tool: [PI] } };
    }
    const hit = blow(t, work === 'hoe' ? 1.9 : 1.1), high = work === 'hoe' ? 2.5 : 2.2;
    return { up: -.01, turns: {
      legL: [-.15], legR: [.2], body: [(work === 'hoe' ? .3 : .12) * hit], head: [.2], tool: [PI],
      armR: [-high + (high - 1.05) * hit, 0, work === 'hoe' ? -.3 : 0], armL: work === 'hoe' ? [-high + (high - 1.05) * hit + .15, 0, .45] : [-.8, 0, .1],
    } };
  }
  const lean = Math.acos(min(1, .3 / long)); // a long tool leans more
  const breath = sin(t * 1.6); // stands and looks around, the end of the tool on the ground
  return { up: 0, turns: { body: [.01 * breath], head: [.03 * breath, .55 * sin(t * .5) * abs(sin(t * .23))], armL: [.03 * breath, 0, -.12], armR: limbs.tool ? [-.25, 0, .22] : [-.03 * breath, 0, .12], tool: [PI + .25 - lean] } };
}

interface Limb { joint: Joint; matrix: THREE.Matrix4; pieces: { pool: Pool; slot: number; matrix: THREE.Matrix4 }[] }
export interface Someone { person: Person; doing: Doing; x: number; y: number; z: number; rot: number; t: number; limbs: Limb[] } // rot: 0 looks along +z

const O = new THREE.Object3D(), M = new THREE.Matrix4(), ROOT = new THREE.Matrix4(), HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0), color = new THREE.Color();
const ORDER: Joint[] = ['legL', 'legR', 'body', 'head', 'armL', 'armR', 'load', 'tool']; // those that others hang on come first

export function createPeople(parent: THREE.Object3D, seasons: Seasons) {
  const parts = createParts(parent, { value: 1, waves: true }, 64), all: Someone[] = [];
  return {
    add(person: Person, doing: Doing, x: number, y: number, z: number, rot: number): Someone {
      const limbs = ORDER.filter(joint => person.limbs[joint]).map((joint): Limb => ({ joint, matrix: new THREE.Matrix4(), pieces: person.limbs[joint]!.map(part => {
        O.position.set(part.x, part.y, part.z);
        O.rotation.set(part.rx ?? 0, part.r ?? 0, part.tilt ?? 0);
        O.scale.set(part.sx, part.sy, part.sz);
        O.updateMatrix();
        const pool = parts.poolFor(part), slot = pool.add();
        seasons.part(color, part);
        pool.write('extra', slot, [0, 0]);
        pool.write('color', slot, [color.r, color.g, color.b]);
        return { pool, slot, matrix: O.matrix.clone() };
      }) }));
      const someone: Someone = { person, doing, x, y, z, rot, t: 0, limbs };
      all.push(someone);
      return someone;
    },
    // draws everybody as they are now
    update() {
      for (const { person, doing, x, y, z, rot, t, limbs } of all) {
        const { turns, up } = poseOf(person, doing, t);
        ROOT.makeRotationY(rot).scale(O.scale.setScalar(HIGH)).setPosition(x, y + up * HIGH, z);
        for (const limb of limbs) {
          const { on } = JOINTS[limb.joint], at = person.joints?.[limb.joint] ?? JOINTS[limb.joint].at, [rx, ry = 0, rz = 0] = turns[limb.joint] ?? [0];
          O.position.set(...at);
          O.rotation.set(rx, ry, rz, 'YXZ');
          O.scale.setScalar(1);
          O.updateMatrix();
          limb.matrix.multiplyMatrices(on ? limbs.find(other => other.joint === on)!.matrix : ROOT, O.matrix);
          const hidden = limb.joint === 'load' && doing !== 'work';
          for (const { pool, slot, matrix } of limb.pieces) pool.write('matrix', slot, hidden ? HIDDEN.elements : M.multiplyMatrices(limb.matrix, matrix).elements);
        }
      }
      parts.flush();
    },
  };
}
