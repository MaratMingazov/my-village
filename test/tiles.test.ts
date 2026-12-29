import * as THREE from 'three';
import { expect, test } from 'vitest';
import { GROWN } from '../src/game/game';
import { covered, has, tileFromStack, tileOf } from '../src/game/tiles';
import { dress } from '../src/view/dress';
import { createSeasons } from '../src/view/seasons';
import { ALONE, landAt } from '../src/view/terrain';
import { createTiles, inStack } from '../src/view/tiles';

test('a forest that is cut and planted again and again leaves nothing behind', () => {
  const world = new THREE.Object3D(), seasons = createSeasons();
  seasons.update(1);
  const tiles = createTiles(world, seasons, 64), forest = tileOf(Array(6).fill('forest')), meadow = covered(forest, 'grass');
  const models = () => world.children.filter(child => child instanceof THREE.InstancedMesh);
  const pass = () => { for (let i = 0; i <= GROWN; i++) tiles.step(); for (let i = 0; i < 200; i++) tiles.update(.05); };
  // parts that can be seen: those with any size
  const visible = () => models().reduce((sum, mesh) => {
    const { count, instanceMatrix: { array } } = mesh as THREE.InstancedMesh;
    return sum + Array.from({ length: count }, (_, i) => array[i * 16 + 15] && Math.hypot(array[i * 16], array[i * 16 + 1], array[i * 16 + 2]) > 1e-4 ? 1 : 0).reduce<number>((a, b) => a + b, 0);
  }, 0);
  const places = () => models().reduce((sum, mesh) => sum + (mesh as THREE.InstancedMesh).count, 0);

  const tile = tiles.add(inStack(forest), 7, 0, true);
  pass();
  const trees = visible();
  tiles.cover(tile, meadow, ALONE);
  pass();
  const grass = visible();
  tiles.cover(tile, forest, ALONE);
  pass();
  expect(visible()).toBe(trees);
  const used = places();
  for (let i = 0; i < 20; i++) {
    tiles.cover(tile, meadow, ALONE);
    pass();
    expect(visible()).toBe(grass);
    tiles.cover(tile, forest, ALONE);
    pass();
    expect(visible()).toBe(trees);
  }
  expect(places()).toBeLessThanOrEqual(used * 1.1);
});

test('cutting and planting in a hurry does not confuse the picture', () => {
  const world = new THREE.Object3D(), seasons = createSeasons();
  seasons.update(1);
  const tiles = createTiles(world, seasons, 64), forest = tileOf(Array(6).fill('forest')), meadow = covered(forest, 'grass');
  const tile = tiles.add(inStack(forest), 7, GROWN, true);
  for (let i = 0; i < 10; i++) { tiles.cover(tile, i % 2 ? forest : meadow, ALONE); tiles.update(.05); }
  for (let i = 0; i <= GROWN; i++) tiles.step();
  for (let i = 0; i < 200; i++) tiles.update(.05);
  expect([...tile.things.keys()].filter(name => name.startsWith('meadow'))).toEqual([]);
  expect([...tile.things.values()].filter(s => s.there && !s.leaves).every(s => Math.abs(s.size - 1) < 1e-6)).toBe(true);
});

test('long grass grows on the meadow, not in the water, and goes when a forest is planted', () => {
  const world = new THREE.Object3D(), seasons = createSeasons();
  seasons.update(1);
  const tiles = createTiles(world, seasons, 64), shore = tileOf(['meadow', 'meadow', 'meadow', 'water', 'water', 'water']), site = inStack(shore);
  const tile = tiles.add(site, 7, GROWN, true), [{ mesh }] = tile.field.parts, blades = mesh.geometry.getAttribute('blade'), many = mesh.geometry.instanceCount;
  expect(many).toBeGreaterThan(300);
  expect(many).toBeLessThan(1100);
  for (let i = 0; i < many; i++) expect(landAt(site, blades.getX(i), blades.getY(i)).shore).toBeGreaterThan(.45);
  tiles.cover(tile, covered(shore, 'forest'), ALONE);
  expect(tile.field.parts.every(part => !part.mesh.visible)).toBe(true);
  tiles.cover(tile, shore, site.around);
  expect(tile.field.parts[0].mesh.geometry.instanceCount).toBe(many);
  expect(tile.field.parts.some(part => part.mesh.visible)).toBe(false); // bare again
  for (let i = 0; i < 40; i++) tiles.step();
  for (let i = 0; i < 200; i++) tiles.update(.05);
  expect(tile.field.parts[0].mesh.visible).toBe(true);
});

test('a hut rises piece by piece in a bare yard, and taken down it leaves nothing behind', () => {
  const world = new THREE.Object3D(), seasons = createSeasons();
  seasons.update(1);
  const tiles = createTiles(world, seasons, 64), glade = tileOf(['meadow', 'meadow', 'meadow', 'forest', 'forest', 'forest']);
  const pass = (steps: number) => { for (let i = 0; i < steps; i++) tiles.step(); for (let i = 0; i < 200; i++) tiles.update(.05); };
  const tile = tiles.add(inStack(glade), 7, GROWN, true), names = () => [...tile.things.keys()].sort(), before = names(), { field } = tile, blades = field.parts[0].mesh.geometry, many = blades.instanceCount;
  const pieces = () => [...tile.things].filter(([name]) => name.startsWith('hut')), risen = () => pieces().filter(([, { size }]) => size > .99).length;
  pass(1);
  tiles.cover(tile, glade, ALONE, { kind: 'hut', since: 0 }, true);
  pass(2);
  const begun = risen();
  expect(begun).toBeGreaterThan(0);
  expect(begun).toBeLessThan(pieces().length);
  pass(12);
  expect(risen()).toBe(pieces().length);
  expect([...tile.things].filter(([name, { thing, size }]) => size > 0 && name !== 'soil' && !name.startsWith('hut') && Math.hypot(thing.x, thing.z) < 1)).toEqual([]);
  expect(tile.field).toBe(field); // the grass around it did not begin anew
  const at = blades.getAttribute('blade');
  expect(blades.instanceCount).toBeLessThan(many);
  for (let i = 0; i < blades.instanceCount; i++) expect(Math.hypot(at.getX(i), at.getY(i))).toBeGreaterThan(.9);
  tiles.cover(tile, glade, ALONE, undefined, true);
  pass(GROWN);
  expect(names()).toEqual(before);
  expect(blades.instanceCount).toBe(many);
  // an island that is loaded shows it as far as it was built
  const loaded = tiles.add({ ...inStack(glade), building: { kind: 'hut', since: 0 }, stands: 20 }, 8, GROWN, true);
  expect([...loaded.things].filter(([name]) => name.startsWith('hut')).every(([, { size }]) => size > .99)).toBe(true);
});

test('a river falls over the end of the island until a tile is placed there', () => {
  const world = new THREE.Object3D(), seasons = createSeasons();
  seasons.update(1);
  const tiles = createTiles(world, seasons, 64), river = tileOf(Array(6).fill('meadow'), [0, 3]), sides = () => tile.falls.map(fall => fall.side);
  const tile = tiles.add(inStack(river), 7, 0, false);
  expect(sides()).toEqual([0, 3]);
  expect(tile.falls.every(fall => fall.flow === 0)).toBe(true);
  for (let i = 0; i < 40; i++) tiles.update(.05);
  expect(tile.falls.every(fall => fall.flow === 1)).toBe(true);
  const kept = tile.falls[1];
  tiles.surround(tile, { ...ALONE, next: [0, 4, 4, 4, 4, 4] }); // a neighbour at the side 0
  expect(sides()).toEqual([3]);
  expect(tile.falls[0]).toBe(kept);
  expect(tiles.add(inStack(tileOf(Array(6).fill('mountain'), [2])), 8, 0, true).falls.map(fall => fall.side)).toEqual([-1, 2]); // a spring
  expect(tiles.add(inStack(tileOf(Array(6).fill('water'))), 9, 0, true).falls).toEqual([]); // a lake just ends
  expect(createTiles(world, seasons, 64, 'held').add(inStack(river), 7, 0, true).falls).toEqual([]);
});

test('trees stand only where there is a forest', () => {
  for (let number = 0; number < 300; number++) {
    const tile = tileFromStack(6, number), trees = [...dress(tile, number)].filter(([, thing]) => thing.trunk);
    if (!has(tile, 'forest')) expect(trees).toEqual([]);
    expect(trees.every(([name]) => name.startsWith('forest'))).toBe(true);
  }
});
