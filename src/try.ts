// For trying things out. In the console: village.hour = 20, village.season = 'winter', village.grow(50) places tiles by itself,
// village.skip(30) lets 30 steps pass. Buttons for the time and the seasons are only there at the address with #try.
import { apply, spotsFor, upcoming, type Game } from './game/game';
import { SEASON_DAYS, SEASONS } from './view/seasons';

// clock.days: since the beginning of summer, changed: show what has become of the game
export function createTry(game: Game, clock: { days: number }, changed: () => void) {
  const setHour = (hour: number) => { clock.days = Math.floor(clock.days) + hour / 24; };
  const setSeason = (n: number) => { clock.days = n * SEASON_DAYS + 1 + clock.days % 1; }; // the middle of the season, at the same hour
  const skip = (steps: number) => { while (steps-- > 0) apply(game, { type: 'step' }); changed(); };
  const village = {
    game, skip, apply: (command: Parameters<typeof apply>[1]) => { const done = apply(game, command); changed(); return done; },
    set hour(h: number) { setHour(h); },
    set season(name: string) { setSeason(SEASONS.indexOf(name)); },
    grow(n: number) {
      while (n-- > 0) {
        const all = spotsFor(game, upcoming(game)), spot = all[Math.floor(Math.random() ** 2 * all.length)];
        apply(game, { type: 'place', player: 1, q: spot.q, r: spot.r, turn: spot.turns[0] });
      }
      changed();
    },
  };
  Object.assign(window, { village });
  if (location.hash !== '#try') return;
  const bar = document.querySelector<HTMLElement>('#try')!;
  const add = (name: string, f: () => void) => { bar.append(Object.assign(document.createElement('button'), { textContent: name, onclick: () => f() })); };
  SEASONS.forEach((name, n) => add(name, () => setSeason(n)));
  for (const [name, hour] of [['dawn', 6], ['noon', 12], ['sunset', 19.3], ['night', 0]] as const) add(name, () => setHour(hour));
  add('+10 steps', () => skip(10));
  bar.hidden = false;
}
