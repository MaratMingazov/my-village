// A whole island as a line of text, and back. Every tile is written as it is, so old islands survive changes of the stack.
import { newGame, type Game } from './game';
import { SEEN } from './stack';
import { keyOf } from './hex';
import { groundOf, tileOf, type Ground, type Tile } from './tiles';

// a letter for every side, a big one where a river crosses it, a seventh one for the heart
const LETTERS: Record<string, Ground> = { g: 'meadow', f: 'forest', m: 'mountain', w: 'water' };
const letterOf = (ground: Ground) => Object.keys(LETTERS).find(letter => LETTERS[letter] === ground)!;
const write = ({ sides, heart }: Tile) => [...sides.map(side => side.river ? letterOf(groundOf(side)).toUpperCase() : letterOf(groundOf(side))), ...heart ? [letterOf(groundOf(heart))] : []].join('');
function read(text: string | undefined): Tile {
  if (!text || !/^[gfmw]{6}[gfmw]?$/i.test(text)) throw new Error('This is not a saved island, or a very old one');
  const letters = [...text], grounds = letters.map(letter => LETTERS[letter.toLowerCase()]);
  return tileOf(grounds.slice(0, 6), letters.flatMap((letter, i) => letter < 'a' ? [i] : []), grounds[6] ?? null);
}

// seed, step, taken and the next tiles, then for every tile of the island: place, turn, number, born, since, player, what it is and the building on it
export function save({ seed, step, taken, next, island }: Game): string {
  return [`island ${seed} ${step} ${taken} ${next.map(write).join(',')}`, ...[...island.values()].map(({ q, r, turn, number, born, since, player, tile, building }) => [q, r, turn, number, born, since, player, write(tile), ...building ? [`${building.kind}/${building.since}`] : []].join(','))].join(' ');
}

export function load(text: string): Game {
  const [name, seed, step, taken, next = '', ...tiles] = text.trim().split(/\s+/), game = newGame(Number(seed));
  if (name !== 'island' || !tiles.length || [seed, step, taken].some(n => !Number.isInteger(Number(n)))) throw new Error('This is not a saved island');
  game.next = next.split(',').map(read);
  if (game.next.length !== SEEN) throw new Error('This is not a saved island, or a very old one');
  game.island.clear();
  for (const line of tiles) {
    const parts = line.split(','), [q, r, turn, number, born, since, player] = parts.slice(0, 7).map(Number);
    game.island.set(keyOf({ q, r }), { q, r, turn, number, born, since, player, tile: read(parts[7]) });
    const [kind, begun] = parts[8]?.split('/') ?? [];
    if (kind === 'hut' || kind === 'camp') game.island.get(keyOf({ q, r }))!.building = { kind, since: Number(begun) };
  }
  return Object.assign(game, { step: Number(step), taken: Number(taken) });
}
