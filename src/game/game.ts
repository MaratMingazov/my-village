// The state of the game and everything that can change it. Knows nothing about the picture.
import { keyOf, neighbour, opposite, SIDES, type Place } from './hex';
import { fits } from './placing';
import { draw, fillStack, upcoming } from './stack';
import { covered, FIRST_TILE, groundOf, has, patches, turned, type Cover, type Tile } from './tiles';

// What people have built in the middle of a tile, one on each. It is there at once
// camp: stands in the middle of the island from the beginning, it is always there, hut: of a lumberjack
export interface Building { kind: 'camp' | 'hut' }
// tile: as it lies on the island, turn: how it was turned for that, number: its place in the stack, born: the step it was placed at,
// since: the step its cover was planted at
export interface Placed extends Place { building?: Building; tile: Tile; turn: number; number: number; born: number; since: number; player: number }
export interface Game {
  seed: number;
  step: number; // time goes in steps, everything on the island grows with them
  taken: number; // how many tiles have left the stack
  next: Tile[]; // the tile in hand and those under it that can be seen: they are settled, the rest of the stack is not
  island: Map<string, Placed>;
}

// Every action is a command: a second player will just send the same ones
export type Command =
  | { type: 'step' } // time goes on
  | { type: 'skip'; player: number } // puts the tile in hand away, for good
  | { type: 'cut' | 'plant'; player: number; q: number; r: number } // the forest of a whole tile
  | { type: 'build'; player: number; q: number; r: number; kind: 'hut' }
  | { type: 'takeDown'; player: number; q: number; r: number } // a building
  | { type: 'place'; player: number; q: number; r: number; turn: number };

export function newGame(seed: number): Game {
  const middle: Place = { q: 0, r: 0 }, places = [middle, ...SIDES.map(side => neighbour(middle, side))];
  const first = places.map((place, i): Placed => ({ ...place, tile: FIRST_TILE, turn: 0, number: -1 - i, born: 0, since: 0, player: 0 })); // the stack counts from 0
  first[0].building = { kind: 'camp' };
  const game: Game = { seed, step: 0, taken: 0, next: [], island: new Map(first.map(placed => [keyOf(placed), placed])) };
  fillStack(game);
  return game;
}

/* ───────── The forest ───────── */
export const GROWN = 30; // steps until a forest has grown up and can be cut
export const isGrown = (game: Game, { since }: Placed) => game.step - since >= GROWN;
// the tile itself and those next to it
const around = ({ island }: Game, placed: Placed) => [placed, ...SIDES.flatMap(side => island.get(keyOf(neighbour(placed, side))) ?? [])];
// Lumberjacks look after the forest around their huts, nobody cuts or plants anything anywhere else
export const isTended = (game: Game, placed: Placed) => around(game, placed).some(({ building }) => building?.kind === 'hut');
export const canCut = (game: Game, placed: Placed) => has(placed.tile, 'forest') && isGrown(game, placed) && isTended(game, placed);
export const canPlant = (game: Game, placed: Placed) => !placed.building && has(placed.tile, 'grass') && isTended(game, placed);
// The middle of the tile must be flat and dry, and some of it a meadow: a forest has to be cut first
const hasRoom = ({ tile, building }: Placed) => !building && has(tile, 'grass') && !tile.sides.some(side => side.river) && patches(tile).every(({ relief }) => relief === 'plain');
// Is there a forest on this tile, or one that touches its edge. A forest at the far side of the next tile is not enough
const touchesForest = ({ island }: Game, placed: Placed) => has(placed.tile, 'forest') || SIDES.some(side => {
  const edge = island.get(keyOf(neighbour(placed, side)))?.tile.sides[opposite(side)];
  return !!edge && !edge.river && groundOf(edge) === 'forest';
});
// and a lumberjack lives right at the trees
export const canBuild = (game: Game, placed: Placed) => hasRoom(placed) && touchesForest(game, placed);
export const canTakeDown = ({ building }: Placed) => !!building && building.kind !== 'camp';

// another cover on the whole tile, it begins to grow now
function changeCover(game: Game, placed: Placed, cover: Cover) {
  placed.tile = covered(placed.tile, cover);
  placed.since = game.step;
}

/* ───────── The commands ───────── */
// Carries out a command. Returns false and changes nothing if the rules do not allow it
export function apply(game: Game, command: Command): boolean {
  switch (command.type) {
    case 'step':
      game.step++;
      return true;
    case 'skip':
      draw(game);
      return true;
    case 'cut': {
      const placed = game.island.get(keyOf(command));
      if (!placed || !canCut(game, placed)) return false;
      changeCover(game, placed, 'grass');
      return true;
    }
    case 'plant': {
      const placed = game.island.get(keyOf(command));
      if (!placed || !canPlant(game, placed)) return false;
      changeCover(game, placed, 'forest');
      return true;
    }
    case 'build': {
      const placed = game.island.get(keyOf(command));
      if (!placed || !canBuild(game, placed)) return false;
      placed.building = { kind: command.kind };
      return true;
    }
    case 'takeDown': {
      const placed = game.island.get(keyOf(command));
      if (!placed || !canTakeDown(placed)) return false;
      delete placed.building;
      return true;
    }
    case 'place': {
      const { q, r, turn, player } = command, tile = turned(upcoming(game), turn);
      if (!fits(game, tile, { q, r })) return false;
      game.island.set(keyOf(command), { q, r, tile, turn, number: game.taken, born: game.step, since: game.step, player });
      draw(game);
      return true;
    }
    default: {
      const forgotten: never = command; // a new command without a case here does not compile
      throw new Error(`Unknown command ${JSON.stringify(forgotten)}`);
    }
  }
}
