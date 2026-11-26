// Угли жатвы (фишка №2): удары и вращение копят жар; бег греет только до середины; 3 ступени видны на Кайре.
import C from '../data/combat.json';
const E = C.embers;

export type Embers = { v: number; idle: number };
export const newEmbers = (): Embers => ({ v: 0, idle: 0 });
export const stageOf = (e: Embers) => (e.v >= E.stage[2] - 0.01 ? 3 : e.v >= E.stage[1] ? 2 : e.v >= E.stage[0] ? 1 : 0);

export function tickEmbers(e: Embers, dt: number, running: boolean, whirling: boolean) {
  e.idle += dt;
  if (running && e.v < E.runCap) e.v = Math.min(E.runCap, e.v + E.runRate * dt);
  if (whirling) { e.v = Math.min(E.max, e.v + E.whirlRate * dt); e.idle = 0; }
  if (e.idle > E.decayDelay && !running) e.v = Math.max(0, e.v - E.decayRate * dt);
}
export function onHit(e: Embers, mul = 1) { e.v = Math.min(E.max, e.v + E.hit * mul); e.idle = 0; }
// лечение: тратит одну ступень
export function tryHeal(e: Embers) { if (e.v < E.healCost) return false; e.v -= E.healCost; return true; }
// сильная сторона: урон ×2 на третьей ступени
export const damageMul = (e: Embers) => (stageOf(e) >= 3 ? E.strongMul : 1);
