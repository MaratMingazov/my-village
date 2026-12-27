// All kinds of tiles side by side, to work on how they look. Only for development: npm run dev, then /gallery.html. Not a part of the game.
import { MOUSE } from 'three';
import { GROWN, type Placed } from './game/game';
import { keyOf, neighbour, SIDES, toWorld, type Place } from './game/hex';
import { HEARTS, tileOf, type Ground, type Tile } from './game/tiles';
import { createButtons, grassButtons, waterButtons } from './try';
import { START_HOUR } from './view/daylight';
import { bloomAt, type Grass } from './view/meadow';
import { KINDS, lookAround } from './view/terrain';
import { createTiles, inStack } from './view/tiles';
import { createWorld } from './view/world';

const GAP = 4.5, ROW = 6.6, WIDE = 9; // between tiles, between rows, tiles in a row
interface Shown { x: number; z: number; tile: Tile; around: ReturnType<typeof inStack>['around']; grass?: Grass; age?: number } // age: always this one
interface Label { x: number; z: number; html: string; title?: boolean }
const shown: Shown[] = [], labels: Label[] = [];
let row = 0, count = 0;

function title(name: string) {
  labels.push({ x: -(WIDE - 1) / 2 * GAP - 2.8, z: row * ROW, html: name, title: true });
}
function section(name: string, tiles: { name: string; tile: Tile; grass?: Grass; age?: number }[]) {
  title(name);
  tiles.forEach(({ name, tile, grass, age }, i) => {
    const x = (i % WIDE - (WIDE - 1) / 2) * GAP, z = (row + Math.floor(i / WIDE)) * ROW;
    shown.push({ ...inStack(tile), x, z, grass, age });
    labels.push({ x, z: z + 2.7, html: `<b>${++count}</b><span> ${name}</span>` });
  });
  row += Math.ceil(tiles.length / WIDE);
}
const all = (ground: Ground) => Array<Ground>(6).fill(ground);
const parts = (list: [Ground, number][]) => ({ name: list.map(([ground, n]) => `${ground} ${n}`).join(' · '), tile: tileOf(list.flatMap(([ground, n]) => Array<Ground>(n).fill(ground))) });

let blooming = 0; // when the third tile is in full bloom
while (bloomAt(blooming, 2) < 1) blooming++;
section('One ground', [
  ...[{ name: 'just placed', age: 0 }, { name: 'grass', age: 40 }, { name: 'in bloom', age: blooming }, { name: 'wheat', age: 40, grass: 'wheat' as const }].map(({ name, ...rest }) => ({ name: `meadow · ${name}`, tile: tileOf(all('meadow')), ...rest })),
  ...KINDS.filter(ground => ground !== 'meadow').map(ground => ({ name: ground, tile: tileOf(all(ground)) })),
]);
section('Two grounds', KINDS.flatMap((a, i) => KINDS.slice(i + 1).flatMap(b => [4, 3, 2].map(n => parts([[a, n], [b, 6 - n]])))));
section('Three grounds', KINDS.flatMap(without => { const [a, b, c] = KINDS.filter(g => g !== without); return [parts([[a, 2], [b, 2], [c, 2]]), parts([[a, 2], [c, 2], [b, 2]])]; }));
section('Rivers', (['meadow', 'forest', 'mountain'] as const).flatMap(ground => Object.entries({ straight: [0, 3], bend: [1, 5], meeting: [1, 3, 5] })
  .map(([name, crossed]) => ({ name: `${name} · ${ground}`, tile: tileOf(all(ground), crossed) }))));
section('Springs', (['mountain', 'forest', 'meadow'] as const).map(front => ({ name: `spring · ${front}`, tile: tileOf(['mountain', front, front, 'mountain', 'mountain', 'mountain'].map((g, i) => i === 0 ? front : g) as Ground[], [1]) })));
section('Hearts, not in the stack', KINDS.flatMap(ground => HEARTS[ground].map(heart => ({ name: `${heart} in ${ground}`, tile: tileOf(all(ground), [], heart) }))));

// Seven tiles together, to see how they flow into each other. at: which ground is at a point, river: sides of some tiles that a river crosses
function group(name: string, column: number, at: (x: number, z: number) => Ground, river: Record<string, number[]> = {}) {
  const X = (column - 1.5) * 11.5, Z = row * ROW + 2.6, center: Place = { q: 0, r: 0 };
  const island = new Map([center, ...SIDES.map(side => neighbour(center, side))].map((place, number): [string, Placed] => {
    const { x, z } = toWorld(place), crossed = river[keyOf(place)];
    const tile = tileOf(SIDES.map(i => at(x + Math.cos(i * Math.PI / 3) * 1.3, z + Math.sin(i * Math.PI / 3) * 1.3)).map(ground => crossed && ground === 'water' ? 'meadow' : ground), crossed);
    return [keyOf(place), { ...place, tile, turn: 0, number, born: 0, since: 0, player: 0 }];
  }));
  for (const placed of island.values()) { const { x, z } = toWorld(placed); shown.push({ x: X + x, z: Z + z, tile: placed.tile, around: lookAround({ island }, placed, placed.tile, 0) }); }
  labels.push({ x: X, z: Z + 6, html: `<b>${String.fromCharCode(65 + column)}</b> ${name}` });
}
title('Together');
group('forest', 0, (x, z) => Math.hypot(x, z) < 3.6 ? 'forest' : 'meadow');
group('mountains', 1, (x, z) => Math.abs(z + x * .4) < 1.9 ? 'mountain' : z > 0 ? 'meadow' : 'forest');
group('a river runs into a lake', 2, (x, z) => Math.hypot(x - 1, z) < 3 ? 'water' : z < 0 ? 'forest' : 'meadow', { '-1,0': [3, 0] });
group('everything', 3, (x, z) => x < -1.2 ? 'forest' : z < -.6 ? 'mountain' : x > 2 ? 'water' : 'meadow', { '-1,1': [2, 0], '0,1': [3, 1] });
const depth = row * ROW + 8;

/* ───────── The picture ───────── */
const world = createWorld(), tiles = createTiles(world.scene, world.seasons, 1024), clock = { days: START_HOUR / 24 + .1 };
world.onSeason(tiles.repaint);
Object.assign(world.controls, { mouseButtons: { LEFT: MOUSE.PAN, MIDDLE: MOUSE.DOLLY, RIGHT: MOUSE.ROTATE }, zoomToCursor: true, minDistance: 8 });
world.controls.target.set(0, 0, depth * .45);
world.camera.position.set(0, depth * 1.75, depth * 1.6);
// gallery.html#12 looks at the tile number 12 from near
function lookAtNumber() {
  const site = shown[Number(location.hash.slice(1)) - 1];
  if (!site) return;
  world.controls.target.set(site.x, 0, site.z);
  world.camera.position.set(site.x, 13, site.z + 13);
}
lookAtNumber();
addEventListener('hashchange', lookAtNumber);

let look = 0, age = GROWN; // look: which of the many looks of every tile, age: in steps
function build() {
  tiles.clear();
  shown.forEach((site, i) => tiles.add({ ...site, rot: 0 }, 1000 * look + i, site.age ?? age, true));
}
build();
createButtons(clock, {
  'just placed': () => { age = 0; build(); },
  '+10 steps': () => { age += 10; for (let i = 0; i < 10; i++) tiles.step(); },
  'grown': () => { age = GROWN; build(); },
  '🎲 another look': () => { look++; build(); },
  ...grassButtons,
  ...waterButtons(),
});

const box = document.querySelector('#labels')!, elements = labels.map(({ html, title }) => {
  const element = Object.assign(document.createElement('div'), { innerHTML: html, className: title ? 'title' : '' });
  box.append(element);
  return element;
});
let last = 0;
// the clock stands still here, only the buttons change it
world.onFrame(ms => {
  const time = ms / 1000, dt = Math.max(0, Math.min(.05, time - last));
  last = time;
  tiles.update(dt);
  const night = world.draw(time, clock.days, depth);
  const wide = world.onScreen(GAP, 0, world.controls.target.z).x - world.onScreen(0, 0, world.controls.target.z).x; // pixels between two tiles
  box.classList.toggle('far', Math.abs(wide) < 170);
  labels.forEach(({ x, z, title }, i) => {
    const at = world.onScreen(x, 0, z);
    elements[i].style.transform = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px)${title ? ' translate(-100%, -50%)' : ' translateX(-50%)'}`;
  });
  document.body.classList.toggle('dark', night > .2);
});
