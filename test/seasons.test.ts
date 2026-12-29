import { expect, test } from 'vitest';
import { createSeasons, SEASON_DAYS, snowfall } from '../src/view/seasons';

test('the ground only turns white while it snows, and it snows in no other season', () => {
  const seasons = createSeasons();
  let before = 0, falls = 0;
  for (let day = 0; day < SEASON_DAYS * 8; day += .005) {
    seasons.update(day);
    const falling = snowfall(day);
    if (seasons.snow > before) expect(falling).toBeGreaterThan(.9);
    if (seasons.snow === 0 && falling > 0) falls++;
    if (day % 12 < 5.5 || day % 12 > 9) expect(falling).toBe(0);
    before = seasons.snow;
  }
  expect(falls).toBeGreaterThan(0); // the first flakes come before the white ground
});
