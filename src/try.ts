// For trying things out. In the console: village.hour = 20, village.season = 'winter', village.grow(50) places tiles by itself,
// village.skip(30) lets 30 steps pass. Buttons for the time and the seasons are only there at the address with #try.
import { apply, spotsFor, upcoming, type Command, type Game } from './game/game';
import { trial, type Grass } from './view/meadow';
import { trialWater, WATERS } from './view/water';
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

// buttons for the kinds of grass that are compared. regrow: show the kind that was chosen
export function grassButtons(regrow: () => void) {
  const all = (grass: Grass | null) => () => { trial.grass = grass; regrow(); };
  return { '🌾 mixed': all(null), 'no grass': all('none'), 'C grass': all('carpet'), 'F flowers': all('flowers'), 'W wheat': all('wheat'), 'golden waves': () => { trial.gold.value = 1 - trial.gold.value; } };
}

// buttons for the kinds of water that are compared
export const waterButtons = () => Object.fromEntries(WATERS.map((name, n) => [`💧${n + 1} ${name}`, () => { trialWater.value = n; }]));

// frames in a second and the size of the island, in the corner
function createMeter(game: Game) {
  const meter = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'meter' }));
  let frames = 0, since = performance.now();
  const count = (now: number) => {
    frames++;
    if (now - since > 1000) { meter.textContent = `${Math.round(frames * 1000 / (now - since))} fps · ${game.island.size} tiles`; frames = 0; since = now; }
    requestAnimationFrame(count);
  };
  requestAnimationFrame(count);
}

// changed: show what has become of the game
export function createTry(game: Game, clock: Clock, changed: () => void, regrow: () => void) {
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
  if (location.hash !== '#try') return;
  createButtons(clock, { '+10 steps': () => skip(10), '+50 tiles': () => village.grow(50), ...grassButtons(regrow), ...waterButtons() });
  createMeter(game);
}
