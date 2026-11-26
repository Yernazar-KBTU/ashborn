import { describe, expect, it } from 'vitest';
import params from '../src/data/movement.json';
import r5 from '../src/data/halls/r5.json';
import { newMover, stepMover } from '../src/systems/mover';
import type { Solid } from '../src/systems/hall';

// «Из ямы со способностью выбраться можно только с ней»: перебор последовательностей движений.
const solids = [...(r5.solids as Solid[]), { id: 'g1', kind: 'grate', x: 1880, y: 960, w: 80, h: 40 }];
function canEscape(double: boolean) {
  for (let start = 2000; start <= 2560; start += 40) for (let t1 = 0; t1 <= 0.6; t1 += 0.05) for (let t2 = 0.05; t2 <= 0.7; t2 += 0.05) {
    const m = newMover(start, 960); m.onGround = true; m.canDouble = double; m.airJumps = 1;
    for (let i = 0; i < 480; i++) {
      const t = i / 120;
      const jp = Math.abs(t - t1) < 1 / 240 || Math.abs(t - (t1 + t2)) < 1 / 240;
      stepMover(m, { dir: 1, jumpHeld: true, jumpPressed: jp, dashPressed: false, hookPressed: false, hookHeld: false }, params, solids, [], 3840);
      if (m.onGround && m.x > 2600 && m.y <= 431) return true;
    }
  }
  return false;
}
describe('ворота способности r5', () => {
  it('без двойного прыжка из колодца не выбраться', () => expect(canEscape(false)).toBe(false));
  it('с двойным прыжком выбраться можно', () => expect(canEscape(true)).toBe(true));
});
