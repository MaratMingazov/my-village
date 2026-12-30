// Ties everything together: the game, what the player does, the clock and the picture.
import { apply, canBuild, canCut, canPlant, canTakeDown, isTended, newGame, type Command } from './game/game';
import { spotsFor, type Spot } from './game/placing';
import { upcoming } from './game/stack';
import { keyOf, type Place } from './game/hex';
import { has, randomSeed } from './game/tiles';
import { createTry } from './try';
import { DAY_LENGTH, START_HOUR } from './view/daylight';
import { createMenu, type Action } from './view/menu';
import { createScene } from './view/scene';

const STEP = 2.4; // seconds in a step
const ME = 1; // the player at this computer
const $ = <T extends HTMLElement>(q: string) => document.querySelector<T>(q)!;

const game = newGame(randomSeed()), clock = { days: START_HOUR / 24 }; // days: since the beginning of summer
const menu = createMenu($('#menu'));
let turn = 0, spots: Spot[] = []; // turn grows past 6, so the tile turns the short way
let chosen: Spot | null = null; // the free place picked by touch, waiting for ✓
let bare = false; // the stack is hidden: one only looks at the island and what stands there, no tile is in hand
let selected: Place | null = null; // the tile of the island with the menu over it
const facing = () => (turn % 6 + 6) % 6;
const spotAt = (place: Place | null) => place && spots.find(s => s.q === place.q && s.r === place.r) || null;

const scene = createScene((place, touch) => {
  const spot = spotAt(place);
  if (game.island.has(keyOf(place))) scene.touch(place);
  select(selected && keyOf(selected) === keyOf(place) ? null : place);
  if (!touch) { if (spot) put(spot); }
  else if (spot && spot === chosen) rotate(1);
  else choose(spot);
});

/* ───────── The tile in hand ───────── */
function choose(spot: Spot | null) {
  chosen = spot;
  $('#hand').hidden = !spot;
  $<HTMLButtonElement>('#place').disabled = !spot?.turns.includes(facing());
}
function rotate(by: number) {
  if (bare) return;
  turn += by;
  scene.showSpots(spots, facing());
  choose(chosen);
}
function put({ q, r }: Place) { if (apply(game, { type: 'place', player: ME, q, r, turn: facing() })) show(); }

/* ───────── The tiles of the island ───────── */
function select(place: Place | null) {
  const placed = place && game.island.get(keyOf(place)), actions: Action[] = [];
  const order = (command: Command) => () => { if (apply(game, command)) { select(null); show(); findSpots(); } }; // there may be other ground now, so other tiles fit next to it
  if (placed && has(placed.tile, 'forest') && isTended(game, placed)) actions.push({ name: canCut(game, placed) ? '🪓 Cut the trees' : '🌱 Still growing', does: canCut(game, placed) ? order({ type: 'cut', player: ME, q: placed.q, r: placed.r }) : null });
  if (placed && canPlant(game, placed)) actions.push({ name: '🌳 Plant trees', does: order({ type: 'plant', player: ME, q: placed.q, r: placed.r }) });
  if (placed && canBuild(game, placed)) actions.push({ name: "🛖 Build a lumberjack's hut", does: order({ type: 'build', kind: 'hut', player: ME, q: placed.q, r: placed.r }) });
  if (placed && canTakeDown(placed)) actions.push({ name: '🧹 Take it down', does: order({ type: 'takeDown', player: ME, q: placed.q, r: placed.r }) });
  selected = actions.length ? place : null;
  scene.mark(selected);
  menu.show(actions);
}

/* ───────── Showing what has changed ───────── */
function findSpots() {
  spots = bare ? [] : spotsFor(game, upcoming(game));
  scene.showSpots(spots, facing());
  $('#skip').classList.toggle('needed', !bare && !spots.length);
  choose(null);
}
function hideStack(hide: boolean) {
  bare = hide;
  document.body.classList.toggle('bare', bare);
  $('#stack').textContent = bare ? 'Show tiles' : 'Hide tiles';
  findSpots();
}
let taken = -1;
function show(instant = false) {
  scene.sync(game, instant);
  if (selected) select(selected); // the trees may have grown up
  if (taken === game.taken) return;
  taken = game.taken;
  scene.take(game.next.map((tile, n) => ({ tile, number: game.taken + n })));
  findSpots();
}

addEventListener('keydown', e => {
  if (e.code === 'Escape') select(null);
  if (e.code === 'KeyT' && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey) hideStack(!bare);
  if (e.code !== 'Space') return;
  e.preventDefault();
  if (!e.repeat) rotate(e.shiftKey ? -1 : 1);
});
$('#turn').onclick = () => rotate(1);
$('#place').onclick = () => { if (chosen) put(chosen); };
$('#skip').onclick = () => { if (apply(game, { type: 'skip', player: ME })) show(); };
$('#stack').onclick = () => hideStack(!bare);

/* ───────── Clock ───────── */
let last = 0, sinceStep = 0;
show(true);
createTry(game, clock, () => { taken = -1; show(); }, scene); // another island may have been loaded
scene.onFrame(ms => {
  const time = ms / 1000, dt = Math.max(0, Math.min(.05, time - last));
  last = time;
  clock.days += dt / DAY_LENGTH;
  sinceStep += dt;
  if (sinceStep > STEP) { sinceStep -= STEP; apply(game, { type: 'step' }); show(); }
  const night = scene.draw({ dt, time, days: clock.days, game, over: chosen ?? spotAt(scene.hovered()), turn, bare });
  if (selected) { const { x, y } = scene.onScreen(selected); menu.move(x, y); }
  document.body.classList.toggle('dark', night > .2);
});
