// The colors of the ground and the water as they are now, shared by everything that is drawn with them.
import * as THREE from 'three';
import type { Seasons } from './seasons';

// summer colors, the other seasons are in seasons.ts
const COLORS = { meadow: '#8db453', forest: '#5f8f45', rock: '#a59b8d', water: '#5fb0c0', sand: '#cbb98a' };
export const PAINT = Object.fromEntries(Object.keys(COLORS).map(name => [name, { value: new THREE.Color() }])) as Record<keyof typeof COLORS, { value: THREE.Color }>;
export function paintGround(seasons: Seasons) { for (const [name, summer] of Object.entries(COLORS)) seasons.tile(PAINT[name as keyof typeof COLORS].value, summer); }
