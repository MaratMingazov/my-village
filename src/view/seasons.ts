// Seasons of the year: what color the ground and the plants have now and how much snow lies. Follows the days, never affects the game.
// Models are made in their summer colors. Parts with a kind (kind: 'grass' and so on) change it with the season,
// parts with snow: 1 are only there in winter, parts with snow: -1 only in the rest of the year.
import * as THREE from 'three';

export const SEASON_DAYS = 3; // days in a season. A day is like a month, so a year has twelve
const CHANGE = .5; // days that one season takes to turn into the next one, in the night between them
const STEPS = 40; // the change goes in so many steps, because each of them recolors everything
export const SEASONS = ['summer', 'autumn', 'winter', 'spring'];

// When it snows, in days since the beginning of summer: from, to, how long it takes to begin and to end, how much. The first snow begins in the afternoon before
// the ground turns white and lasts through the night, later there are only short ones
const SNOWS = [[5.58, 6.36, .12, 1], [7.42, 7.68, .05, .7], [8.36, 8.56, .05, .5]];
export function snowfall(days: number) {
  const day = days % (SEASON_DAYS * SEASONS.length);
  return SNOWS.reduce((most, [from, to, change, much]) => Math.max(most, much * THREE.MathUtils.smoothstep(Math.min(day - from, to - day), 0, change)), 0);
}

type Colors = Record<string, string[]>;
// summer: [autumn, winter, spring]
const TILES: Colors = {
  // empty ground
  '#b3c46c': ['#bdab62', '#dbe6f1', '#a9cc6c'], '#bcca75': ['#c6b46b', '#e2ebf4', '#b3d377'], '#adbf67': ['#b4a25b', '#d3dfec', '#a2c766'], '#c0cb79': ['#cbba72', '#e8eff6', '#b9d87f'],
  // grass, bush, tree
  '#93b757': ['#a39a48', '#a9bba9', '#8bc04f'], '#7fa84f': ['#978d45', '#9aae9b', '#78b04c'], '#6b9a4c': ['#897e40', '#8aa08c', '#68a24b'],
  // meadow and forest floor
  '#8db453': ['#988f47', '#dbe6f1', '#86bb4b'], '#5f8f45': ['#7d7339', '#c3d1de', '#5c9743'],
  // wheat, water
  '#dcc06a': ['#e8b548', '#e0d3ab', '#c3c766'], '#5fb0c0': ['#5aa3b4', '#8cc0da', '#62b7c6'],
  // the rim
  '#9db262': ['#ab9b55', '#d3dfeb', '#98bd60'], '#a6b968': ['#b4a45d', '#dce5ef', '#a2c567'], '#93a95d': ['#a19150', '#cad7e5', '#8eb45a'],
};
const PARTS: Record<string, Colors> = {
  grass: { '#7fb04c': ['#b09a48', '#a39f6c', '#78bf4a'], '#92bd55': ['#c0a850', '#b3ae7c', '#90cb57'], '#6fa14a': ['#a18c44', '#959262', '#6aae49'], '#7f9a4a': ['#a08a49', '#a39a72', '#80a84c'],
    '#86ab4f': ['#b99a47', '#aba676', '#84ba50'], '#76a04e': ['#a88a42', '#9c986a', '#74b04e'], '#98b558': ['#c6a750', '#b8b284', '#98c65b'],
    '#1f4a22': ['#2f3a1c', '#6f8479', '#1c5222'], '#7fb548': ['#9c9440', '#c3cfc0', '#79c244'] },
  bush: { '#86ab4f': ['#c98f45', '#cdd8dc', '#8abb54'], '#76a04e': ['#b8733f', '#bfccd1', '#7ab150'], '#98b558': ['#d3a54c', '#d9e2e6', '#f0b4c4'] },
  leaves: { '#5f8f4e': ['#c9683f', '#b9c6cc', '#6faa53'], '#6f9d50': ['#e2a044', '#c6d1d6', '#f1b3c3'], '#4f8053': ['#a95a3c', '#afbdc4', '#62a05a'], '#7ba656': ['#e8bd55', '#d0dade', '#f7d3db'],
    '#e2a044': ['#dd8f3c', '#c6d1d6', '#f3b9c6'], '#d98245': ['#cf6a3a', '#b9c6cc', '#eea4b6'], '#e8b957': ['#e6b24d', '#d0dade', '#f7d0d8'], '#cf6f4a': ['#bd5238', '#afbdc4', '#e893a9'] },
  wheat: { '#e2b64f': ['#dd9f38', '#cdc4a8', '#a9c25a'], '#d9a941': ['#d29332', '#c3b999', '#9db954'], '#ecc766': ['#e8b04a', '#d8d0b8', '#b7cc66'], '#cfae58': ['#c69748', '#c8b888', '#8fb552'] },
  water: { '#62b4c4': ['#5ca7b8', '#93c8e2', '#66bccb'] },
};
const palette = (colors: Colors) => new Map(Object.entries(colors).map(([summer, others]) => [summer, [summer, ...others].map(c => new THREE.Color(c))]));
const tiles = palette(TILES), parts = Object.fromEntries(Object.entries(PARTS).map(([kind, colors]) => [kind, palette(colors)]));
const SNOWY = new THREE.Color('#d3dfec'), WINTER = SEASONS.indexOf('winter');

export function createSeasons() {
  let from = 0, to = 0, mixed = 0, step = -1;
  const mix = (out: THREE.Color, colors: THREE.Color[]) => out.lerpColors(colors[from], colors[to], mixed);
  const seasons = {
    snow: 0, // how much of it lies, 0..1
    // days: since the beginning of summer. Returns true if the colors have changed
    update(days: number) {
      const at = days / SEASON_DAYS, half = CHANGE / SEASON_DAYS / 2, border = Math.round(at);
      const q = THREE.MathUtils.smoothstep(at, border - half, border + half), next = Math.round(q * STEPS) + border * (STEPS + 1);
      if (next === step) return false;
      step = next;
      mixed = Math.round(q * STEPS) / STEPS;
      to = border % 4;
      from = (border + 3) % 4;
      seasons.snow = (from === WINTER ? 1 - mixed : 0) + (to === WINTER ? mixed : 0);
      return true;
    },
    // the color of a tile. Ground without its own winter color, like a yard, is covered with a thin layer of snow
    tile(out: THREE.Color, summer: string) {
      const colors = tiles.get(summer);
      return colors ? mix(out, colors) : out.set(summer).lerp(SNOWY, seasons.snow * .55);
    },
    // the color of a part of a model
    part(out: THREE.Color, { c, kind = '' }: { c: string; kind?: string }) {
      const colors = parts[kind]?.get(c);
      return colors ? mix(out, colors) : out.set(c);
    },
  };
  return seasons;
}
export type Seasons = ReturnType<typeof createSeasons>;
