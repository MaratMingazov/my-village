import { expect, test } from 'vitest';
import { bloomAt, grassAt } from '../src/view/meadow';

test('a new meadow is bare, then the grass comes and stays', () => {
  expect(grassAt(0)).toBe(0);
  expect(grassAt(8)).toBe(0);
  expect(grassAt(35)).toBe(1);
  expect(grassAt(5000)).toBe(1);
});

test('flowers come later than the grass, wither and come again', () => {
  const ages = Array.from({ length: 2000 }, (_, age) => age);
  let now = 0;
  for (let number = 0; number < 50; number++) {
    const high = ages.map(age => bloomAt(age, number));
    expect(high.slice(0, 60).every(h => h === 0)).toBe(true);
    expect(high.filter((h, age) => h > 0 && !high[age - 1]).length).toBeGreaterThan(2); // how many times it began to bloom
    expect(Math.max(...ages.slice(1).map(age => Math.abs(high[age] - high[age - 1])))).toBeLessThan(.2); // never at once
    now += high.slice(500).filter(h => h > .5).length / 1500 / 50;
  }
  expect(now).toBeGreaterThan(.15); // how many of the meadows bloom at the same time
  expect(now).toBeLessThan(.4);
});
