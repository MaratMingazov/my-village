// Ties everything together: the game, the tile in hand, the clock and the picture.
import { apply, newGame, spotsFor, upcoming, type Spot } from './game/game';
import type { Place } from './game/hex';
import { randomSeed } from './game/tiles';
import { DAY_LENGTH, START_HOUR } from './view/daylight';
import { createScene, SHOWN } from './view/scene';
import { SEASON_DAYS, SEASONS } from './view/seasons';

const STEP = 2.4; // seconds in a step
const ME = 1; // the player at this computer
const $ = <T extends HTMLElement>(q: string) => document.querySelector<T>(q)!;

const game = newGame(randomSeed());
let turn = 0, spots: Spot[] = []; // turn grows past 6, so the tile turns the short way
let chosen: Spot | null = null; // the place picked by touch, waiting for ✓
const facing = () => (turn % 6 + 6) % 6;
const spotAt = (place: Place | null) => place && spots.find(s => s.q === place.q && s.r === place.r) || null;

const scene = createScene((place, touch) => {
  const spot = spotAt(place);
  if (!touch) { if (spot) put(spot); }
  else if (spot && spot === chosen) rotate(1);
  else choose(spot);
});

function takeNext() {
  spots = spotsFor(game, upcoming(game));
  scene.take(Array.from({ length: SHOWN }, (_, n) => ({ tile: upcoming(game, n), number: game.taken + n })));
  scene.showSpots(spots, facing());
  choose(null);
}
function choose(spot: Spot | null) {
  chosen = spot;
  $('#hand').hidden = !spot;
  $<HTMLButtonElement>('#place').disabled = !spot?.turns.includes(facing());
}
function rotate(by: number) {
  turn += by;
  scene.showSpots(spots, facing());
  choose(chosen);
}
function pass(steps: number) {
  while (steps-- > 0) apply(game, { type: 'step' });
  scene.sync(game);
}
function put({ q, r }: Place) {
  if (!apply(game, { type: 'place', player: ME, q, r, turn: facing() })) return;
  scene.sync(game);
  takeNext();
}

addEventListener('keydown', e => {
  if (e.code !== 'Space') return;
  e.preventDefault();
  if (!e.repeat) rotate(e.shiftKey ? -1 : 1);
});
$('#turn').onclick = () => rotate(1);
$('#place').onclick = () => { if (chosen) put(chosen); };

/* ───────── Clock ───────── */
let days = START_HOUR / 24, last = 0, sinceStep = 0; // days: since the beginning of summer
scene.sync(game, true);
takeNext();
scene.onFrame(ms => {
  const time = ms / 1000, dt = Math.max(0, Math.min(.05, time - last));
  last = time;
  days += dt / DAY_LENGTH;
  sinceStep += dt;
  if (sinceStep > STEP) { sinceStep -= STEP; pass(1); }
  const night = scene.draw({ dt, time, days, game, over: chosen ?? spotAt(scene.hovered()), turn });
  document.body.classList.toggle('dark', night > .2);
});

/* ───────── Trying things out ───────── */
const setHour = (hour: number) => { days = Math.floor(days) + hour / 24; };
const setSeason = (n: number) => { days = n * SEASON_DAYS + 1 + days % 1; }; // the middle of the season, at the same hour
// in the console: village.hour = 20, village.season = 'winter', village.grow(50) places tiles by itself, village.skip(30) lets 30 steps pass
const village = {
  game,
  skip: pass,
  set hour(h: number) { setHour(h); },
  set season(name: string) { setSeason(SEASONS.indexOf(name)); },
  grow(n: number) {
    while (n-- > 0) {
      const all = spotsFor(game, upcoming(game)), spot = all[Math.floor(Math.random() ** 2 * all.length)];
      apply(game, { type: 'place', player: ME, q: spot.q, r: spot.r, turn: spot.turns[0] });
    }
    scene.sync(game);
    takeNext();
  },
};
Object.assign(window, { village });

// buttons for the time and the seasons: only at the address with #try
if (location.hash === '#try') {
  const add = (name: string, f: () => void) => { $('#try').append(Object.assign(document.createElement('button'), { textContent: name, onclick: () => f() })); };
  SEASONS.forEach((name, n) => add(name, () => setSeason(n)));
  for (const [name, hour] of [['dawn', 6], ['noon', 12], ['sunset', 19.3], ['night', 0]] as const) add(name, () => setHour(hour));
  $('#try').hidden = false;
}
