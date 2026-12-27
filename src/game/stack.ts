// The stack of tiles: what comes next, and how it helps to fill the gaps of the island.
import type { Game } from './game';
import { SIDES, type Place } from './hex';
import { closesHole, fits, freePlaces, sidesAround } from './placing';
import { seedOf } from './random';
import { tileFromStack, tileToFill, turned, type Tile } from './tiles';

export const SEEN = 3; // tiles of the stack that can be seen
const HELP = [0, 0, 0, .15, .45, .7, .7]; // how often the next tile is made for a gap, by the number of tiles around it

const ATTEMPTS = 100; // far more than it takes, it only keeps the game from searching forever

// the tile in hand is upcoming(game, 0), the next ones lie under it
export const upcoming = (game: Game, n = 0): Tile => game.next[n];

const canFill = (game: Game, tile: Tile, place: Place) => SIDES.some(turn => fits(game, turned(tile, turn), place));

// The tile with this number, one that has a place on the island now. Until it is in hand that place may be taken, so there is still a skip
function tileWithPlace(game: Game, number: number): Tile {
  const places = freePlaces(game);
  let tile = tileFromStack(game.seed, number);
  for (let attempt = 1; attempt < ATTEMPTS && !places.some(place => canFill(game, tile, place)); attempt++) tile = tileFromStack(game.seed, number, attempt);
  return tile;
}

// the tiles that can be seen when the game begins
export function fillStack(game: Game) {
  while (game.next.length < SEEN) game.next.push(tileWithPlace(game, game.taken + game.next.length));
}

// The tile in hand is gone, the others move up. The new one is often made for the deepest gap of the island that none of the others can fill
export function draw(game: Game) {
  game.taken++;
  game.next.shift();
  const number = game.taken + game.next.length, r = seedOf(game.seed, number, 2);
  const gaps = freePlaces(game)
    .map(place => { const sides = sidesAround(game, place); return { place, sides, deep: sides.filter(Boolean).length }; })
    .filter(({ place, deep }) => HELP[deep] && !closesHole(game, place) && !game.next.some(tile => canFill(game, tile, place)));
  const deepest = Math.max(0, ...gaps.map(gap => gap.deep)), choice = gaps.filter(gap => gap.deep === deepest);
  game.next.push(r() < HELP[deepest] ? turned(tileToFill(choice[Math.floor(r() * choice.length)].sides, r), Math.floor(r() * 6)) : tileWithPlace(game, number));
}
