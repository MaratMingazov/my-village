// Where a tile may lie: next to its own kind, and never so that the island gets a hole.
import type { Game } from './game';
import { keyOf, neighbour, opposite, SIDES, type Place } from './hex';
import { sidesFit, turned, type Side, type Tile } from './tiles';

type Island = Pick<Game, 'island'>;

// all free places that touch the island
export function freePlaces({ island }: Island): Place[] {
  const free = new Map<string, Place>();
  for (const placed of island.values()) for (const side of SIDES) {
    const place = neighbour(placed, side), key = keyOf(place);
    if (!island.has(key) && !free.has(key)) free.set(key, place);
  }
  return [...free.values()];
}

// The sides of the neighbours that touch a place, null where nobody lies
export const sidesAround = ({ island }: Island, place: Place): (Side | null)[] =>
  SIDES.map(side => island.get(keyOf(neighbour(place, side)))?.tile.sides[opposite(side)] ?? null);

// Would a tile here shut off an empty place from the outside? The island never has holes, so it is enough to look around the place:
// the free neighbours must lie side by side. If there are tiles between them, the new one closes a ring
export function closesHole({ island }: Island, place: Place): boolean {
  const free = SIDES.map(side => !island.has(keyOf(neighbour(place, side))));
  return SIDES.filter(side => free[side] && !free[(side + 1) % 6]).length > 1;
}

export function fits(game: Island, tile: Tile, place: Place): boolean {
  if (game.island.has(keyOf(place)) || closesHole(game, place)) return false;
  const around = sidesAround(game, place);
  return around.some(Boolean) && around.every((other, side) => !other || sidesFit(tile.sides[side], other));
}

export interface Spot extends Place { turns: number[] } // turns: with which turns the tile fits there

// all free places around the island where the tile fits at least one way
export function spotsFor(game: Island, tile: Tile): Spot[] {
  const ways = SIDES.map(turn => turned(tile, turn));
  return freePlaces(game)
    .map(place => ({ ...place, turns: SIDES.filter(turn => fits(game, ways[turn], place)) }))
    .filter(spot => spot.turns.length);
}
