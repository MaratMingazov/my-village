import { expect, test } from 'vitest';
import { canBuild } from '../src/game/game';
import { keyOf, neighbour, opposite, SIDES } from '../src/game/hex';
import { load } from '../src/game/save';
import { groundOf, sidesFit } from '../src/game/tiles';
import { ISLANDS } from '../src/islands';

test('the finished islands keep to the rules, and no forest, mountain or lake is cut off at their end', () => {
  for (const [name, text] of Object.entries(ISLANDS)) {
    const game = load(text), { island } = game, tiles = [...island.values()];
    expect(tiles.length, name).toBeGreaterThanOrEqual(50);
    expect(tiles.length, name).toBeLessThanOrEqual(100);
    expect(tiles.filter(({ building }) => building?.kind === 'camp').length, name).toBe(1);
    for (const placed of tiles) {
      for (const side of SIDES) {
        const mine = placed.tile.sides[side], other = island.get(keyOf(neighbour(placed, side)))?.tile.sides[opposite(side)];
        expect(other ? sidesFit(mine, other) : mine.river || groundOf(mine) === 'meadow', `${name} ${keyOf(placed)}`).toBe(true);
      }
      if (placed.building?.kind === 'hut') expect(canBuild(game, { ...placed, building: undefined }), `${name} ${keyOf(placed)}`).toBe(true);
    }
  }
});
