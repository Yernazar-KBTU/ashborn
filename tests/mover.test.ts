import { describe, expect, it } from 'vitest';
import params from '../src/data/movement.json';
import { trialDash, trialJump } from '../src/systems/mover';

describe('mover', () => {
  it('пробный прыжок даёт заданную высоту (±3%)', () => {
    const r = trialJump(params, false);
    expect(Math.abs(r.height - params.jumpHeight) / params.jumpHeight).toBeLessThan(0.03);
  });
  it('рывок проходит заданную дальность (±3%)', () => {
    const r = trialDash(params);
    expect(Math.abs(r.distance - params.dashDistance) / params.dashDistance).toBeLessThan(0.03);
  });
});
