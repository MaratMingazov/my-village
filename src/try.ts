// For trying things out. In the console: village.hour = 20, village.season = 'winter', village.grow(50) places tiles by itself,
// village.skip(30) lets 30 steps pass. Buttons for the time and the seasons are only there at the address with #try.
import { apply, spotsFor, upcoming, type Command, type Game } from './game/game';
import { SEASON_DAYS, SEASONS } from './view/seasons';

export interface Clock { days: number } // since the beginning of summer
const setHour = (clock: Clock, hour: number) => { clock.days = Math.floor(clock.days) + hour / 24; };
const setSeason = (clock: Clock, n: number) => { clock.days = n * SEASON_DAYS + 1 + clock.days % 1; }; // the middle of the season, at the same hour

// buttons for the seasons and the time of day, and others
export function createButtons(clock: Clock, others: Record<string, () => void>) {
  const bar = document.querySelector<HTMLElement>('#try')!;
  const add = (name: string, f: () => void) => { bar.append(Object.assign(document.createElement('button'), { textContent: name, onclick: () => f() })); };
  SEASONS.forEach((name, n) => add(name, () => setSeason(clock, n)));
  for (const [name, hour] of [['dawn', 6], ['noon', 12], ['sunset', 19.3], ['night', 0]] as const) add(name, () => setHour(clock, hour));
  for (const [name, f] of Object.entries(others)) add(name, f);
  bar.hidden = false;
}

// changed: show what has become of the game
export function createTry(game: Game, clock: Clock, changed: () => void) {
  const skip = (steps: number) => { while (steps-- > 0) apply(game, { type: 'step' }); changed(); };
  const village = {
    game, skip,
    apply(command: Command) { const done = apply(game, command); changed(); return done; },
    set hour(h: number) { setHour(clock, h); },
    set season(name: string) { setSeason(clock, SEASONS.indexOf(name)); },
    grow(n: number) {
      while (n-- > 0) {
        const all = spotsFor(game, upcoming(game)), spot = all[Math.floor(Math.random() ** 2 * all.length)];
        apply(game, { type: 'place', player: 1, q: spot.q, r: spot.r, turn: spot.turns[0] });
      }
      changed();
    },
  };
  Object.assign(window, { village });
  if (location.hash === '#try') createButtons(clock, { '+10 steps': () => skip(10) });
}
