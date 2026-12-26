// The state of the game and everything that can change it. Knows nothing about the picture.
import { keyOf, neighbour, opposite, SIDES, type Place } from './hex';
import { covered, FIRST_TILE, has, sidesFit, tileFromStack, turned, type Tile } from './tiles';

// tile: as it lies on the island, turn: how it was turned for that, number: its place in the stack, born: the step it was placed at,
// since: the step its cover was planted at
export interface Placed extends Place { tile: Tile; turn: number; number: number; born: number; since: number; player: number }
export interface Game {
  seed: number;
  step: number; // time goes in steps, everything on the island grows with them
  taken: number; // how many tiles have left the stack
  island: Map<string, Placed>;
}

// Every action is a command: a second player will just send the same ones
export type Command =
  | { type: 'step' } // time goes on
  | { type: 'cut' | 'plant'; player: number; q: number; r: number } // the forest of a whole tile
  | { type: 'place'; player: number; q: number; r: number; turn: number };

export function newGame(seed: number): Game {
  const first: Placed = { q: 0, r: 0, tile: FIRST_TILE, turn: 0, number: -1, born: -1000, since: -1000, player: 0 };
  return { seed, step: 0, taken: 0, island: new Map([[keyOf(first), first]]) };
}

// the tile in hand is upcoming(game, 0), the next ones lie under it
export const upcoming = (game: Game, n = 0): Tile => tileFromStack(game.seed, game.taken + n);

// Would a tile here shut off an empty place from the outside? The island never has holes, so it is enough to look around the place:
// the free neighbours must lie side by side. If there are tiles between them, the new one closes a ring
export function closesHole({ island }: Pick<Game, 'island'>, place: Place): boolean {
  const free = SIDES.map(side => !island.has(keyOf(neighbour(place, side))));
  return SIDES.filter(side => free[side] && !free[(side + 1) % 6]).length > 1;
}

export function fits(game: Game, tile: Tile, place: Place): boolean {
  const { island } = game;
  if (island.has(keyOf(place)) || closesHole(game, place)) return false;
  let touches = false;
  for (const side of SIDES) {
    const other = island.get(keyOf(neighbour(place, side)));
    if (!other) continue;
    if (!sidesFit(tile.sides[side], other.tile.sides[opposite(side)])) return false;
    touches = true;
  }
  return touches;
}

export interface Spot extends Place { turns: number[] } // turns: with which turns the tile fits there

// all free places around the island where the tile fits at least one way
export function spotsFor(game: Game, tile: Tile): Spot[] {
  const ways = SIDES.map(turn => turned(tile, turn)), seen = new Set<string>(), spots: Spot[] = [];
  for (const placed of game.island.values()) for (const side of SIDES) {
    const place = neighbour(placed, side), key = keyOf(place);
    if (seen.has(key) || game.island.has(key)) continue;
    seen.add(key);
    const turns = SIDES.filter(turn => fits(game, ways[turn], place));
    if (turns.length) spots.push({ ...place, turns });
  }
  return spots;
}

export const GROWN = 30; // steps until a forest has grown up and can be cut
export const isGrown = (game: Game, { since }: Placed) => game.step - since >= GROWN;
export const canCut = (game: Game, placed: Placed) => has(placed.tile, 'forest') && isGrown(game, placed);
export const canPlant = ({ tile }: Placed) => has(tile, 'grass');

// Carries out a command. Returns false and changes nothing if the rules do not allow it
export function apply(game: Game, command: Command): boolean {
  if (command.type === 'step') { game.step++; return true; }
  if (command.type !== 'place') {
    const placed = game.island.get(keyOf(command));
    if (!placed || !(command.type === 'cut' ? canCut(game, placed) : canPlant(placed))) return false;
    placed.tile = covered(placed.tile, command.type === 'cut' ? 'grass' : 'forest');
    placed.since = game.step;
    return true;
  }
  const { q, r, player } = command, tile = turned(upcoming(game), command.turn);
  if (!fits(game, tile, { q, r })) return false;
  game.island.set(keyOf(command), { q, r, tile, turn: command.turn, number: game.taken, born: game.step, since: game.step, player });
  game.taken++;
  // a tile that fits nowhere is left out, so the game can never get stuck
  for (let i = 0; i < 100 && !spotsFor(game, upcoming(game)).length; i++) game.taken++;
  return true;
}
