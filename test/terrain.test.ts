import { expect, test } from 'vitest';
import type { Placed } from '../src/game/game';
import { INNER, keyOf, neighbour, SIDES, SIZE, toWorld, type Place } from '../src/game/hex';
import { HEARTS, riversFit, tileOf, type Ground, type Tile } from '../src/game/tiles';
import { ALONE, KINDS, landAt, lookAround, RIVER, type Site } from '../src/view/terrain';
import { inStack } from '../src/view/tiles';

const whole = (ground: Ground, heart: Ground | null = null) => tileOf(Array(6).fill(ground), [], heart);
const way = (side: number) => [Math.cos(side * Math.PI / 3), Math.sin(side * Math.PI / 3)];
// points along a side of the tile
const along = (side: number, out = INNER) => { const [x, z] = way(side); return Array.from({ length: 9 }, (_, i) => (i / 8 - .5) * SIZE).map(t => [x * out - z * t, z * out + x * t]); };

test('a mountain comes down to the ground where the island ends', () => {
  for (let place = 0; place < 40; place++) {
    const site: Site = { ...inStack(whole('mountain')), x: place * 7, around: ALONE };
    for (const side of SIDES) for (const [x, z] of along(side)) expect(landAt(site, x, z).height).toBeLessThan(.01);
  }
});

test('there is no step between two tiles', () => {
  const tiles: Tile[] = [...KINDS.flatMap(ground => [null, ...HEARTS[ground]].map(heart => whole(ground, heart))), tileOf(['mountain', 'mountain', 'water', 'water', 'forest', 'forest'])];
  tiles.push(...[[1], [3], [0, 2, 4], [1, 3, 5], [0, 3], [1, 5]].map(crossed => tileOf(Array(6).fill('mountain'), crossed)));
  const center: Place = { q: 0, r: 0 };
  for (const a of tiles) for (const b of tiles) for (const more of [0, 1, 3]) if (riversFit(a.sides[0], b.sides[3])) { // more: how many other neighbours there are
    const places = [center, ...SIDES.slice(0, more + 1).map(side => neighbour(center, side))];
    const island = new Map(places.map((place, number): [string, Placed] => [keyOf(place), { ...place, tile: [a, b, a, b, a][number], turn: 0, number, born: 0, since: 0, player: 0 }]));
    const site = (place: Place): Site => { const { tile } = island.get(keyOf(place))!; return { ...toWorld(place), rot: 0, tile, around: lookAround({ island }, place, tile, 0) }; };
    const one = site(places[0]), other = site(places[1]);
    for (const [x, z] of along(0)) expect(Math.abs(landAt(one, x, z).height - landAt(other, x + one.x - other.x, z + one.z - other.z).height)).toBeLessThan(.05);
  }
});

test('a lake goes to the very end of the island', () => {
  const lake = tileOf(['water', 'water', 'water', 'meadow', 'meadow', 'meadow']), [x, z] = way(1); // the middle of the side 1
  for (let place = 0; place < 40; place++) expect(landAt({ ...inStack(lake), x: place * 7 }, x * INNER, z * INNER).shore).toBeLessThan(RIVER);
});

test('each bank of a river looks like the side next to it, not like the side the river crosses', () => {
  const tile = tileOf(['forest', 'forest', 'forest', 'mountain', 'mountain', 'mountain'], [0, 2]); // the river goes around the side 1
  const bank = (angle: number) => { const [x, z] = [Math.cos(angle * Math.PI / 180) * 1.7, Math.sin(angle * Math.PI / 180) * 1.7]; return KINDS[landAt(inStack(tile), x, z).share.slice(0, 4).reduce((best, share, i, all) => share > all[best] ? i : best, 0)]; };
  expect([90, 60, 30].map(bank)).toEqual(['forest', 'forest', 'forest']);
  expect([145, 180, 240, 335].map(bank)).toEqual(['mountain', 'mountain', 'mountain', 'mountain']);
});
