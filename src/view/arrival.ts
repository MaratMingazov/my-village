// The first minute of a new island: a balloon comes down in the middle, two people get out, and it flies away again. The camp itself grows like every building, see tiles.ts.
// Everything follows from the age of the camp, so an island that is loaded goes on where it was.
import * as THREE from 'three';
import type { Game } from '../game/game';
import { BALLOON, FIRE, LANDS, LEAVES, READY, TENT } from './models/camp';
import { PEOPLE, type Person } from './models/people';
import { createPeople, STRIDE } from './people';
import type { Seasons } from './seasons';
import { createThings } from './things';
import { startWave } from './waves';

const HIGH = 14, ASIDE = 5; // where the balloon comes from, at first just out of sight
const GONE = LEAVES + 9, FAR = 60; // when nobody can see it any more, and how high it is then
const HOP = .35, WALK = 1.45; // steps to climb out of the basket, and how far somebody walks in a step
const LANDING = .45; // how strong the wave through the island is

type Way = [step: number, x: number, z: number][]; // when somebody sets off, and where to
export const FIRST: { person: Person; seat: number; way: Way }[] = [
  { person: PEOPLE.lumberjack, seat: .12, way: [[LANDS + .4, .45, .42], [4.4, .78, .34], [5.6, .42, .55], [LEAVES, .16, .72], [LEAVES + 1, .44, .16], [READY - .5, .1, .72]] },
  { person: PEOPLE.farmer, seat: -.12, way: [[LANDS + .7, -.45, .42], [4.7, -.7, .5], [6, -.45, .6], [LEAVES, -.25, .9], [LEAVES + 1, -.66, .66], [READY - 1.5, .5, 1.12], [READY - .5, .9, .74]] },
];

export const balloonAt = (step: number) => {
  if (step < LANDS) { const up = (1 - step / LANDS) ** 2; return { x: ASIDE * up, y: HIGH * up, z: -ASIDE * .4 * up }; }
  const q = Math.max(0, (step - LEAVES) / (GONE - LEAVES)) ** 2;
  return { x: -FAR * .3 * q, y: FAR * q, z: -FAR * .3 * q };
};
// where somebody is, how far they have walked since they got out, and where to while they are moving
export function wayAt(way: Way, seat: number, step: number): { x: number; y: number; z: number; walked: number; to: { x: number; z: number } | null } {
  const [[out, x0, z0], ...rest] = way;
  if (step < out + HOP) {
    const q = Math.max(0, (step - out) / HOP), from = balloonAt(step);
    return { x: from.x + seat + (x0 - seat) * q, y: from.y + .07 * (1 - q) + Math.sin(q * Math.PI) * .45, z: from.z + z0 * q, walked: 0, to: q ? { x: x0, z: z0 } : null };
  }
  let x = x0, z = z0, walked = 0;
  for (const [i, [begin, tx, tz]] of rest.entries()) {
    if (step < begin) break;
    const far = Math.hypot(tx - x, tz - z), done = Math.min(far, (Math.min(step, rest[i + 1]?.[0] ?? step) - begin) * WALK), q = far ? done / far : 1;
    walked += done;
    x += (tx - x) * q;
    z += (tz - z) * q;
    if (q < 1) return { x, y: 0, z, walked, to: { x: tx, z: tz } };
  }
  return { x, y: 0, z, walked, to: null };
}

export function createArrival(scene: THREE.Scene, seasons: Seasons) {
  const sky = new THREE.Group(), ground = new THREE.Group();
  scene.add(sky, ground);
  const things = createThings(sky, seasons, { value: 1, waves: true }, 16), people = createPeople(ground, seasons);
  const balloon = things.add({ parts: BALLOON, x: 0, z: 0, rot: 0, size: 1, stands: () => true, grows: [] }, 0, 0, 0, 0, () => .5);
  things.put(balloon, 0, true, true);
  const first = FIRST.map(({ person, ...rest }) => ({ ...rest, someone: people.add(person, 'stand', 0, 0, 0, 0) }));
  let before = 0;
  return {
    repaint() { things.paint(balloon); },
    // step: with its fraction
    update(dt: number, time: number, game: Game, step: number) {
      const camp = game.island.get('0,0')?.building, here = camp?.kind === 'camp', age = here ? step - camp.since : 0;
      ground.visible = here;
      sky.visible = here && age < GONE;
      if (!here) return;
      if (before < LANDS && age >= LANDS && age < LANDS + .5) startWave(0, 0, LANDING);
      before = age;
      if (sky.visible) {
        Object.assign(balloon, balloonAt(age));
        things.draw(balloon);
        things.update(dt);
      }
      for (const { someone, seat, way } of first) {
        const { x, y, z, walked, to } = wayAt(way, seat, age), look = to ?? (age < LANDS ? { x, z: z + 1 } : age < LEAVES + 1 ? { x: 0, z: 0 } : age < READY - .5 ? TENT : FIRE);
        const turn = Math.atan2(look.x - x, look.z - z) - someone.rot;
        Object.assign(someone, { x, y, z, doing: to && walked ? 'walk' : 'stand', t: to && walked ? walked / STRIDE : time, rot: someone.rot + Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 9) });
      }
      people.update();
    },
  };
}
