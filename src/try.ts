// For trying things out. In the console: village.hour = 20, village.season = 'winter', village.grow(50) places tiles by itself,
// village.skip(30) lets 30 steps pass, village.save() gives the island as text and village.load(text) shows it again. Buttons for the time and the seasons are only there at the address with #try.
import { apply, spotsFor, upcoming, type Command, type Game } from './game/game';
import type { Place } from './game/hex';
import { load, save } from './game/save';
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

// The number of every tile over it, to talk about them. 0 is the first tile, then in the order of the stack. The tile in hand already has the one it will keep
function createNumbers(game: Game, { onScreen, handOnScreen }: Picture) {
  const box = Object.assign(document.createElement('div'), { id: 'numbers' }), shown = new Map<string, HTMLElement>();
  document.querySelector('#hand')!.before(box); // under the buttons
  const hand = box.appendChild(document.createElement('div'));
  const put = (element: HTMLElement, x: number, y: number) => { element.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`; };
  const follow = () => {
    requestAnimationFrame(follow);
    if (box.hidden) return;
    for (const [key, placed] of game.island) {
      let element = shown.get(key);
      if (!element) {
        shown.set(key, element = Object.assign(document.createElement('div'), { textContent: String(placed.number + 1) }));
        box.append(element);
      }
      const { x, y } = onScreen(placed, .4), away = x < -30 || y < -30 || x > innerWidth + 30 || y > innerHeight + 30;
      element.hidden = away;
      if (!away) put(element, x, y);
    }
    const { x, y } = handOnScreen(), number = String(game.taken + 1);
    if (hand.textContent !== number) hand.textContent = number;
    if (box.lastChild !== hand) box.append(hand); // over the others
    put(hand, x, y);
  };
  follow();
  return box;
}

// the island as text, to send it to somebody who should see the same
async function copyIsland(game: Game) {
  const text = save(game);
  try { await navigator.clipboard.writeText(text); alert('The island is copied, now paste it into the chat'); } catch { prompt('Copy this:', text); }
}

interface Picture { regrow: () => void; onScreen: (place: Place, high?: number) => { x: number; y: number }; handOnScreen: () => { x: number; y: number } }
// changed: show what has become of the game
export function createTry(game: Game, clock: Clock, changed: () => void, picture: Picture) {
  const skip = (steps: number) => { while (steps-- > 0) apply(game, { type: 'step' }); changed(); };
  const village = {
    game, skip,
    apply(command: Command) { const done = apply(game, command); changed(); return done; },
    save: () => save(game),
    // only on a page that was just opened: tiles never go away
    load(text: string) {
      if (game.island.size > 1) throw new Error('Reload the page first');
      Object.assign(game, load(text));
      changed();
    },
    set hour(h: number) { setHour(clock, h); },
    set season(name: string) { setSeason(clock, SEASONS.indexOf(name)); },
    grow(n: number) {
      while (n-- > 0) {
        const all = spotsFor(game, upcoming(game)), spot = all[Math.floor(Math.random() ** 2 * all.length)];
        if (!spot) { apply(game, { type: 'skip', player: 1 }); n++; continue; }
        apply(game, { type: 'place', player: 1, q: spot.q, r: spot.r, turn: spot.turns[0] });
      }
      changed();
    },
  };
  Object.assign(window, { village });
  if (location.hash !== '#try') return;
  const numbers = createNumbers(game, picture);
  createButtons(clock, { '# numbers': () => { numbers.hidden = !numbers.hidden; }, '📋 copy island': () => { void copyIsland(game); }, '+10 steps': () => skip(10), '+50 tiles': () => village.grow(50), ...grassButtons(picture.regrow), ...waterButtons() });
  createMeter(game);
}
