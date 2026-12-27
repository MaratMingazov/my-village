// The stack of tiles: what comes next, and how it helps to fill the gaps of the island.
import type { Game } from './game';
import { SIDES, type Place } from './hex';
import { closesHole, fits, freePlaces, sidesAround } from './placing';
import { seedOf } from './random';
import { tileFromStack, tileToFill, turned, type Tile } from './tiles';

export const SEEN = 3; // tiles of the stack that can be seen
const HELP = [0, 0, 0, .15, .45, .7, .7]; // how often the next tile is made for a gap, by the number of tiles around it

// the tiles that can be seen when the game begins
export const firstTiles = (seed: number): Tile[] => Array.from({ length: SEEN }, (_, n) => tileFromStack(seed, n));
// the tile in hand is upcoming(game, 0), the next ones lie under it
export const upcoming = (game: Game, n = 0): Tile => game.next[n];

// The tile in hand is gone, the others move up. The new one is often made for the deepest gap of the island that none of the others can fill
export function draw(game: Game) {
  game.taken++;
  game.next.shift();
  const number = game.taken + game.next.length, r = seedOf(game.seed, number, 2);
  const canFill = (tile: Tile, place: Place) => SIDES.some(turn => fits(game, turned(tile, turn), place));
  const gaps = freePlaces(game)
    .map(place => { const sides = sidesAround(game, place); return { place, sides, deep: sides.filter(Boolean).length }; })
    .filter(({ place, deep }) => HELP[deep] && !closesHole(game, place) && !game.next.some(tile => canFill(tile, place)));
  const deepest = Math.max(0, ...gaps.map(gap => gap.deep)), choice = gaps.filter(gap => gap.deep === deepest);
  game.next.push(r() < HELP[deepest] ? turned(tileToFill(choice[Math.floor(r() * choice.length)].sides, r), Math.floor(r() * 6)) : tileFromStack(game.seed, number));
}
