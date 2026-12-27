// A whole island as a short line of text, and back. The tiles themselves are not written: the stack of a seed is always the same.
import { newGame, type Game } from './game';
import { keyOf } from './hex';
import { covered, FIRST_TILE, has, tileFromStack, turned } from './tiles';

const tileOfNumber = (seed: number, number: number, turn: number) => number < 0 ? FIRST_TILE : turned(tileFromStack(seed, number), turn);

// seed, step and taken, then for every tile: place, turn, number, born, since and what covers it now, if that was changed
export function save({ seed, step, taken, island }: Game): string {
  const tiles = [...island.values()].map(({ q, r, turn, number, born, since, player, tile }) => {
    const before = tileOfNumber(seed, number, turn), changed = JSON.stringify(before) !== JSON.stringify(tile);
    return [q, r, turn, number, born, since, player, ...changed ? [has(tile, 'forest') ? 'forest' : 'grass'] : []].join(',');
  });
  return [`island ${seed} ${step} ${taken}`, ...tiles].join(' ');
}

export function load(text: string): Game {
  const [name, seed, step, taken, ...tiles] = text.trim().split(/\s+/), game = newGame(Number(seed));
  if (name !== 'island' || !tiles.length || [seed, step, taken].some(n => !Number.isInteger(Number(n)))) throw new Error('This is not a saved island');
  game.island.clear();
  for (const line of tiles) {
    const parts = line.split(','), [q, r, turn, number, born, since, player] = parts.slice(0, 7).map(Number), tile = tileOfNumber(game.seed, number, turn), cover = parts[7];
    game.island.set(keyOf({ q, r }), { q, r, turn, number, born, since, player, tile: cover === 'grass' || cover === 'forest' ? covered(tile, cover) : tile });
  }
  return Object.assign(game, { step: Number(step), taken: Number(taken) });
}
