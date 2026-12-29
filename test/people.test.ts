import * as THREE from 'three';
import { expect, test } from 'vitest';
import { JOINTS, PEOPLE } from '../src/view/models/people';
import { createPeople, HIGH, poseOf, STRIDE, type Doing } from '../src/view/people';
import { createSeasons } from '../src/view/seasons';

const DOINGS: Doing[] = ['stand', 'walk', 'work'];

test('people move smoothly, whatever they do', () => {
  for (const person of Object.values(PEOPLE)) for (const doing of DOINGS) for (let t = 0, before = poseOf(person, doing, 0); t < 12; t += 1 / 120) {
    const now = poseOf(person, doing, t);
    for (const joint of Object.keys(JOINTS) as (keyof typeof JOINTS)[]) [0, 1, 2].forEach(i => expect(Math.abs((now.turns[joint]?.[i] ?? 0) - (before.turns[joint]?.[i] ?? 0))).toBeLessThan(.3));
    before = now;
  }
});

test('the feet of those who walk do not slip', () => {
  // half a stride later the other leg is in front, so the swing of both is the way that was gone
  const { legL, legR } = poseOf(PEOPLE.farmer, 'walk', .25).turns;
  expect((Math.sin(legL![0]) - Math.sin(legR![0])) * .34 * HIGH).toBeCloseTo(STRIDE / 2);
});

test('a person is as high as it should be, and the load is only seen while it is carried', () => {
  const seasons = createSeasons();
  seasons.update(1);
  for (const person of Object.values(PEOPLE)) {
    const world = new THREE.Object3D(), people = createPeople(world, seasons), someone = people.add(person, 'stand', 0, 0, 0, 0);
    people.update();
    const box = new THREE.Box3();
    const measure = () => { box.makeEmpty(); let many = 0; for (const mesh of world.children as THREE.InstancedMesh[]) for (let i = 0; i < mesh.count; i++) { const m = new THREE.Matrix4(); mesh.getMatrixAt(i, m); if (Math.abs(m.determinant()) < 1e-12) continue; many++; mesh.geometry.computeBoundingBox(); box.union(mesh.geometry.boundingBox!.clone().applyMatrix4(m)); } return many; };
    const standing = measure();
    expect(box.max.y).toBeGreaterThan(HIGH * .9);
    expect(box.max.y).toBeLessThan(HIGH * 1.15);
    expect(box.min.y).toBeGreaterThan(-.05);
    someone.doing = 'work';
    people.update();
    expect(measure() - standing).toBe(person.limbs.load?.length ?? 0);
  }
});
