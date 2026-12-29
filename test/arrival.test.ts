import { expect, test } from 'vitest';
import { balloonAt, FIRST, wayAt } from '../src/view/arrival';
import { FIRE, LANDS, LEAVES, READY } from '../src/view/models/camp';

test('the balloon comes down, stands while people unload, and flies away', () => {
  expect(balloonAt(0).y).toBeGreaterThan(10);
  for (let step = LANDS; step <= LEAVES; step += .1) expect(balloonAt(step).y).toBe(0);
  expect(balloonAt(LEAVES + 9).y).toBeGreaterThan(50);
});

test('the first people ride in the basket, get out and end at the fire without a jump', () => {
  for (const { way, seat } of FIRST) {
    let last = wayAt(way, seat, 0);
    expect(Math.abs(last.y - balloonAt(0).y)).toBeLessThan(.1);
    for (let step = .01; step < READY + 3; step += .01) {
      const now = wayAt(way, seat, step);
      expect(Math.hypot(now.x - last.x, now.y - last.y, now.z - last.z)).toBeLessThan(.2);
      expect(now.walked).toBeGreaterThanOrEqual(last.walked);
      if (step > LEAVES) expect(Math.hypot(now.x - FIRE.x, now.z - FIRE.z)).toBeGreaterThan(.2);
      last = now;
    }
    expect(last.to).toBe(null);
    expect(Math.hypot(last.x - FIRE.x, last.z - FIRE.z)).toBeLessThan(.5);
  }
});
