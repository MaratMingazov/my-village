import { expect, test } from 'vitest';
import { fromWorld, keyOf, neighbour, opposite, SIDES, toWorld, type Place } from '../src/game/hex';
import { covered, groundOf, has, patches, sidesFit, tileFromStack, tileOf, tileToFill, turned, type Ground } from '../src/game/tiles';
import { apply, canBuild, canCut, GROWN, newGame } from '../src/game/game';
import { closesHole, fits, spotsFor } from '../src/game/placing';
import { upcoming } from '../src/game/stack';
import { rng } from '../src/game/random';
import { load, save } from '../src/game/save';

test('a place survives the way to the world and back', () => {
  for (let q = -5; q <= 5; q++) for (let r = -5; r <= 5; r++) {
    const { x, z } = toWorld({ q, r });
    expect(fromWorld(x + .6, z - .6)).toEqual({ q, r });
  }
});

test('side d looks at d * 60 degrees', () => {
  for (const d of SIDES) {
    const { x, z } = toWorld(neighbour({ q: 0, r: 0 }, d));
    expect((Math.round(Math.atan2(z, x) * 180 / Math.PI) + 360) % 360).toBe(d * 60);
  }
});

test('a turn moves every side on, six turns bring the tile back', () => {
  const tile = tileFromStack(1, 5);
  expect(turned(tile, 1).sides[1]).toBe(tile.sides[0]);
  expect(turned(tile, 1).sides[0]).toBe(tile.sides[5]);
  expect(turned(tile, 6)).toEqual(tile);
});

test('the same seed gives the same stack', () => {
  expect(tileFromStack(7, 3)).toEqual(tileFromStack(7, 3));
  expect(tileFromStack(7, 3)).not.toEqual(tileFromStack(8, 3));
});

test('the island begins with seven meadows: one in the middle and six around it', () => {
  const { island } = newGame(3), tiles = [...island.values()];
  expect([...island.keys()].sort()).toEqual(['0,0', ...SIDES.map(side => keyOf(neighbour({ q: 0, r: 0 }, side)))].sort());
  expect(tiles.every(({ tile }) => tile.sides.every(side => !side.river && groundOf(side) === 'meadow'))).toBe(true);
  expect(new Set(tiles.map(({ number }) => number)).size).toBe(7);
  expect(tiles.every(({ born, since }) => born === 0 && since === 0)).toBe(true); // their grass is still to grow
});

test('the rules refuse a taken place, a place away from the island and a broken river', () => {
  // a game whose first tile in hand has a river
  const seed = Array.from({ length: 50 }, (_, n) => n).find(n => upcoming(newGame(n)).sides.some(side => side.river))!;
  const game = newGame(seed), place = (q: number, r: number, turn = 0) => apply(game, { type: 'place', player: 1, q, r, turn });
  expect(place(0, 0)).toBe(false);
  expect(place(5, 5)).toBe(false);
  const river = spotsFor(game, upcoming(game)).find(s => s.turns.length < 6)!;
  expect(place(river.q, river.r, SIDES.find(t => !river.turns.includes(t)))).toBe(false);
  expect(game.island.size).toBe(7);
  expect(game.taken).toBe(0);
});

test('a river may run into a lake, but not into a meadow', () => {
  const side = (ground: Ground, river = false) => tileOf([ground], river ? [0] : []).sides[0];
  const river = side('meadow', true), lake = side('water'), meadow = side('meadow');
  expect(sidesFit(river, lake) && sidesFit(lake, river) && sidesFit(river, river)).toBe(true);
  expect(sidesFit(river, meadow) || sidesFit(meadow, river)).toBe(false);
});

test('every ground lies only next to its own kind', () => {
  const grounds: Ground[] = ['meadow', 'forest', 'mountain', 'water'], side = (ground: Ground, river = false) => tileOf([ground], river ? [0] : []).sides[0];
  for (const a of grounds) for (const b of grounds) expect(sidesFit(side(a), side(b))).toBe(a === b);
  expect(sidesFit(side('meadow', true), side('mountain', true))).toBe(true); // the banks of a river do not matter
});

test('a river goes on from a forest into a meadow', () => {
  const game = load('island 604896523 34 1 GgGgGg,gggggg,gggggg 0,0,0,-1,-1000,-1000,0,GgfFgg'); // the first tile has its river in a forest on side 3, the one in hand has three in meadows
  expect(spotsFor(game, upcoming(game)).find(({ q, r }) => q === -1 && r === 0)?.turns).toEqual([0, 2, 4]);
});

test('a skipped tile is gone and the next one is in hand', () => {
  const game = newGame(3), next = upcoming(game, 1);
  expect(apply(game, { type: 'skip', player: 1 })).toBe(true);
  expect(upcoming(game)).toEqual(next);
  expect(game.island.size).toBe(7);
});

test('a tile remembers the step it was placed at', () => {
  const game = newGame(3);
  for (let i = 0; i < 5; i++) apply(game, { type: 'step' });
  const [spot] = spotsFor(game, upcoming(game));
  apply(game, { type: 'place', player: 1, q: spot.q, r: spot.r, turn: spot.turns[0] });
  expect(game.island.get(keyOf(spot))!.born).toBe(5);
});

test('a forest is cut when it has grown, becomes a meadow and can be planted again', () => {
  const game = load('island 3 0 0 gggggg,gggggg,gggggg 0,0,0,-1,-1000,-1000,0,GgfFgg 1,0,0,-2,0,0,0,gggggg,hut'), pass = (n: number) => { while (n--) apply(game, { type: 'step' }); }, first = game.island.get('0,0')!;
  const act = (type: 'cut' | 'plant') => apply(game, { type, player: 1, q: 0, r: 0 });
  const rivers = first.tile.sides.map(side => side.river);
  expect(act('cut')).toBe(true);
  expect(has(first.tile, 'forest')).toBe(false);
  expect(act('cut')).toBe(false);
  expect(act('plant')).toBe(true);
  expect(first.tile.sides.map(groundOf)).toEqual(Array(6).fill('forest'));
  expect(act('plant')).toBe(false);
  pass(GROWN - 1);
  expect(canCut(game, first)).toBe(false);
  pass(1);
  expect(act('cut')).toBe(true);
  expect(first.tile.sides.map(side => side.river)).toEqual(rivers);
});

test('trees are cut and planted only around the hut of a lumberjack', () => {
  const game = newGame(3), plant = (q: number, r: number) => apply(game, { type: 'plant', player: 1, q, r }), cut = (q: number, r: number) => apply(game, { type: 'cut', player: 1, q, r }), wood = tileOf(Array(6).fill('forest'));
  for (const key of ['1,-1', '-1,0']) Object.assign(game.island.get(key)!, { tile: wood, since: -GROWN });
  expect(plant(0, 1) || cut(1, -1)).toBe(false); // no hut yet
  expect(apply(game, { type: 'build', kind: 'hut', player: 1, q: 1, r: 0 })).toBe(true);
  expect(plant(0, 1) && cut(1, -1) && plant(1, -1)).toBe(true);
  expect(plant(-1, 1) || cut(-1, 0)).toBe(false); // two tiles away
});

test('nothing is planted on mountains and lakes', () => {
  const game = newGame(3);
  game.island.get('0,1')!.building = { kind: 'hut' };
  game.island.get('1,0')!.tile = tileOf(['mountain', 'water', 'mountain', 'water', 'mountain', 'water']);
  expect(apply(game, { type: 'plant', player: 1, q: 1, r: 0 })).toBe(false);
  expect(apply(game, { type: 'plant', player: 1, q: 9, r: 9 })).toBe(false);
});

test('a hut stands next to a forest on a flat and dry tile with some meadow, one on each', () => {
  const game = newGame(3), first = game.island.get('1,0')!, on = (...grounds: Ground[]) => canBuild(game, { ...first, tile: tileOf(grounds) });
  expect(on('meadow', 'meadow', 'forest', 'forest', 'forest', 'forest')).toBe(true);
  expect(on('forest', 'forest', 'forest', 'forest', 'forest', 'forest')).toBe(false);
  expect(on('meadow', 'meadow', 'meadow', 'meadow', 'meadow', 'water')).toBe(false);
  expect(on('meadow', 'meadow', 'meadow', 'meadow', 'meadow', 'mountain')).toBe(false);
  expect(canBuild(game, { ...first, tile: tileOf(Array(6).fill('meadow'), [0, 3]) })).toBe(false);
  const act = (type: 'plant' | 'takeDown') => apply(game, { type, player: 1, q: 1, r: 0 }), build = (q = 1) => apply(game, { type: 'build', kind: 'hut', player: 1, q, r: 0 });
  apply(game, { type: 'step' });
  expect(act('takeDown')).toBe(false);
  expect(build(9)).toBe(false);
  expect(build()).toBe(false); // no forest near
  const beside = game.island.get('1,-1')!, facing = opposite(SIDES.find(side => keyOf(neighbour(first, side)) === '1,-1')!);
  const wood = (at: number) => tileOf(SIDES.map(side => side === at ? 'forest' : 'meadow'));
  beside.tile = wood(opposite(facing));
  expect(build()).toBe(false); // only at the far side of the next tile
  beside.tile = wood(facing);
  expect(canBuild(game, first)).toBe(true);
  game.island.get('1,-1')!.tile = tileOf(Array(6).fill('forest'));
  expect(build()).toBe(true);
  expect(first.building).toEqual({ kind: 'hut' });
  expect(build()).toBe(false);
  expect(act('plant')).toBe(false);
  expect(load(save(game))).toEqual(game);
  expect(act('takeDown')).toBe(true);
  expect(act('plant')).toBe(false); // nobody is there to do it
  expect(load(save(game))).toEqual(game);
});

test('the camp stands in the middle from the beginning and stays there', () => {
  const game = newGame(3), first = game.island.get('0,0')!, camp = { kind: 'camp' };
  expect(first.building).toEqual(camp);
  expect([...game.island.values()].filter(({ building }) => building).length).toBe(1);
  for (const type of ['takeDown', 'plant'] as const) expect(apply(game, { type, player: 1, q: 0, r: 0 })).toBe(false);
  expect(apply(game, { type: 'build', kind: 'hut', player: 1, q: 0, r: 0 })).toBe(false);
  expect(first.building).toEqual(camp);
  expect(load(save(game))).toEqual(game);
});

// free places that cannot be reached from the outside
function holes(island: Map<string, Place>): number {
  const far = Math.max(...[...island.values()].map(({ q, r }) => Math.max(Math.abs(q), Math.abs(r)))) + 1, start = { q: far, r: far }, seen = new Set([keyOf(start)]), queue: Place[] = [start];
  for (const place of queue) for (const side of SIDES) {
    const next = neighbour(place, side), key = keyOf(next);
    if (Math.max(Math.abs(next.q), Math.abs(next.r)) > far || island.has(key) || seen.has(key)) continue;
    seen.add(key);
    queue.push(next);
  }
  return (2 * far + 1) ** 2 - island.size - seen.size;
}

test('a tile must not close a ring around an empty place', () => {
  const game = load('island 3 0 0 wwwwww,wwwwww,wwwwww 0,0,0,-1,-1000,-1000,0,wwwwww'), lake = tileOf(Array(6).fill('water')), put = (place: Place) => game.island.set(keyOf(place), { ...game.island.get('0,0')!, ...place, tile: lake });
  const middle = { q: 1, r: 0 }, ring = SIDES.map(side => neighbour(middle, side)); // the first tile is ring[3]
  for (const i of [3, 4, 5, 0, 1]) put(ring[i]);
  expect(fits(game, lake, ring[2])).toBe(false);
  expect(spotsFor(game, lake).some(spot => keyOf(spot) === keyOf(ring[2]))).toBe(false);
  expect(fits(game, lake, middle)).toBe(true);
  put(middle); // filled from the inside first
  expect(closesHole(game, ring[2])).toBe(false);
  expect(fits(game, lake, ring[2])).toBe(true);
});

test('rivers: no lake on the same tile, one end only in the mountains, three meet at equal angles', () => {
  const tiles = Array.from({ length: 3000 }, (_, n) => tileFromStack(5, n)), many = [0, 0, 0, 0];
  for (const tile of tiles) {
    const ends = SIDES.filter(i => tile.sides[i].river);
    many[ends.length]++;
    if (!ends.length) continue;
    expect(patches(tile).some(patch => patch.relief === 'water')).toBe(false);
    if (ends.length === 1) expect(tile.sides.filter(side => side.relief === 'mountain').length).toBeGreaterThanOrEqual(3);
    if (ends.length === 2) expect([2, 3, 4]).toContain(ends[1] - ends[0]);
    if (ends.length === 3) expect([ends[1] - ends[0], ends[2] - ends[1]]).toEqual([2, 2]);
  }
  expect(many.every(n => n > 40)).toBe(true);
});

test('random games go on with a few skips and never break the rules', () => {
  let skipped = 0;
  for (let seed = 0; seed < 20; seed++) {
    const game = newGame(seed), r = rng(seed);
    for (let n = 0; n < 150; n++) {
      let spots = spotsFor(game, upcoming(game));
      for (; !spots.length; spots = spotsFor(game, upcoming(game))) { apply(game, { type: 'skip', player: 1 }); skipped++; }
      const spot = spots[Math.floor(r() * spots.length)];
      expect(apply(game, { type: 'place', player: 1, q: spot.q, r: spot.r, turn: spot.turns[0] })).toBe(true);
    }
    expect(holes(game.island)).toBe(0);
    for (const placed of game.island.values()) for (const side of SIDES) {
      const other = game.island.get(keyOf(neighbour(placed, side)));
      if (other) expect(sidesFit(placed.tile.sides[side], other.tile.sides[opposite(side)])).toBe(true);
    }
  }
  expect(skipped).toBeLessThan(20 * 150 * .1);
}, 20_000); // it plays 20 long games, that takes a while on a busy computer

test('no tile of the stack has a heart for now', () => {
  expect(Array.from({ length: 2000 }, (_, n) => tileFromStack(3, n)).every(tile => tile.heart === null)).toBe(true);
});

test('a heart stays in its place when the tile turns, and is cut and planted with the rest', () => {
  const glade = tileOf(Array(6).fill('forest'), [], 'meadow'), islet = tileOf(Array(6).fill('water'), [], 'forest');
  expect(turned(glade, 2).heart).toBe(glade.heart);
  expect(patches(covered(glade, 'forest')).map(groundOf)).toEqual(Array(7).fill('forest'));
  expect(groundOf(covered(islet, 'grass').heart!)).toBe('meadow');
  expect(has(covered(islet, 'grass'), 'forest')).toBe(false);
});

test('an island turns into text and back', () => {
  const game = newGame(11), r = rng(4);
  while (game.island.size <= 60) {
    const spots = spotsFor(game, upcoming(game)), spot = spots[Math.floor(r() * spots.length)];
    if (!spot) { apply(game, { type: 'skip', player: 1 }); continue; }
    apply(game, { type: 'place', player: 1, q: spot.q, r: spot.r, turn: spot.turns[Math.floor(r() * spot.turns.length)] });
    apply(game, { type: 'step' });
  }
  for (const { q, r } of game.island.values()) apply(game, { type: 'build', kind: 'hut', player: 1, q, r }); // wherever there is room
  const cut = [...game.island.values()].filter(placed => !placed.building && canCut(game, placed)).slice(0, 4);
  expect(cut.length).toBe(4);
  for (const { q, r } of cut) apply(game, { type: 'cut', player: 1, q, r });
  expect(apply(game, { type: 'plant', player: 1, q: cut[0].q, r: cut[0].r })).toBe(true);
  expect(load(save(game))).toEqual(game);
  expect(() => load('hello')).toThrow();
  expect(() => load('island 604896523 34 1 0,0,0,-1,-1000,-1000,0')).toThrow(); // from before the tiles were written
});

test('a third of the stack are tiles with a single ground, and every ground is among them', () => {
  const tiles = Array.from({ length: 4000 }, (_, n) => tileFromStack(8, n)), many: Partial<Record<Ground, number>> = {};
  for (const { sides } of tiles) if (sides.every(side => !side.river && groundOf(side) === groundOf(sides[0]))) many[groundOf(sides[0])] = (many[groundOf(sides[0])] ?? 0) + 1;
  const share = (ground: Ground) => (many[ground] ?? 0) / tiles.length;
  expect(share('meadow') + share('forest') + share('mountain') + share('water')).toBeCloseTo(.35, 1);
  for (const ground of ['meadow', 'forest', 'mountain', 'water'] as const) expect(share(ground)).toBeGreaterThan(.04);
});

test('a tile made for a gap always fits there and keeps to the rules about rivers', () => {
  const r = rng(9);
  for (let n = 0; n < 5000; n++) {
    const around = SIDES.map(side => r() < .7 ? tileFromStack(n, side).sides[side] : null), { sides } = tileToFill(around, r), ends = SIDES.filter(i => sides[i].river);
    for (const i of SIDES) if (around[i]) expect(sidesFit(sides[i], around[i])).toBe(true);
    expect([0, 2, 3]).toContain(ends.length);
    if (ends.length) expect(sides.some(side => side.relief === 'water')).toBe(false);
    if (ends.length === 2) expect([2, 3, 4]).toContain(ends[1] - ends[0]);
    if (ends.length === 3) expect([ends[1] - ends[0], ends[2] - ends[1]]).toEqual([2, 2]);
  }
});

test('the stack soon brings a tile for a deep gap', () => {
  // five tiles around the place 0,-1, with a side of every ground
  const around = ['mmmmmm', 'gggggg', 'wwwwww', 'ffffff', 'gggggg'].map((tile, i) => { const { q, r } = neighbour({ q: 0, r: -1 }, (i + 1) % 6); return `${q},${r},0,${i},0,0,1,${tile}`; });
  let skips = 0;
  for (let seed = 0; seed < 40; seed++) {
    const game = load(`island ${seed} 0 5 wwwwww,wwwwww,wwwwww ${around.join(' ')}`), gap = { q: 0, r: -1 };
    while (!SIDES.some(turn => fits(game, turned(upcoming(game), turn), gap)) && skips < 4000) { apply(game, { type: 'skip', player: 1 }); skips++; }
  }
  expect(skips / 40).toBeLessThan(7);
});

test('a tile comes into the stack only if it has a place on the island', () => {
  let skipped = 0;
  for (let seed = 0; seed < 60; seed++) {
    const game = newGame(seed), r = rng(seed);
    expect(game.next.every(tile => spotsFor(game, tile).length > 0)).toBe(true);
    for (let n = 0; n < 60; n++) {
      const spots = spotsFor(game, upcoming(game)), spot = spots[Math.floor(r() * spots.length)];
      if (!spot) skipped++;
      apply(game, spot ? { type: 'place', player: 1, q: spot.q, r: spot.r, turn: spot.turns[0] } : { type: 'skip', player: 1 });
      expect(spotsFor(game, game.next[2]).length).toBeGreaterThan(0);
    }
  }
  expect(skipped).toBeLessThan(10); // its place was taken before it was in hand
});

test('the tiles that can be seen in the stack never change', () => {
  const game = newGame(5), r = rng(5);
  for (let n = 0; n < 80; n++) {
    const [, second, third] = game.next, spots = spotsFor(game, upcoming(game)), spot = spots[Math.floor(r() * spots.length)];
    apply(game, spot ? { type: 'place', player: 1, q: spot.q, r: spot.r, turn: spot.turns[0] } : { type: 'skip', player: 1 });
    expect(game.next.slice(0, 2)).toEqual([second, third]);
  }
});
