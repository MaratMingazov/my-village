import { expect, test } from 'vitest';
import { startWave, updateWaves, WAVES } from '../src/view/waves';

test('waves end by themselves, and a new one takes the place of the oldest', () => {
  const { waves: { value: list }, waving } = WAVES;
  startWave(1, 2, .3, 11);
  updateWaves(1);
  startWave(5, 6, .1, 3);
  expect(list.slice(0, 2).map(wave => wave.toArray())).toEqual([[5, 6, 0, .1], [1, 2, 1, .3]]);
  expect(WAVES.reaches.value.slice(0, 2)).toEqual([3, 11]); // each keeps its own
  updateWaves(2.5);
  expect(waving.value).toBe(1); // the first one is over
  for (let i = 0; i < 20; i++) startWave(i, 0, .3, 11);
  expect(waving.value).toBe(list.length);
  expect(list[0].x).toBe(19);
  updateWaves(4);
  expect(waving.value).toBe(0);
});
