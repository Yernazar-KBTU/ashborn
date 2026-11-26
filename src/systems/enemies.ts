// Враги: у каждого одна атака — замах (виден заранее) → удар → окно (открыт и не бьёт). Чистая логика.
import C from '../data/combat.json';
import type { Solid } from './hall';

export type EnemyKind = 'crawler' | 'shade' | 'guard';
export type EnemyState = 'idle' | 'chase' | 'windup' | 'strike' | 'window' | 'stun' | 'dead';
export type Enemy = {
  id: string; kind: EnemyKind; x: number; y: number; hx: number; hy: number; vx: number; vy: number;
  face: number; hp: number; st: EnemyState; t: number; hurtT: number; dx: number; dy: number; alive: boolean;
};
const P = C.enemies;

export function newEnemy(id: string, kind: EnemyKind, x: number, y: number): Enemy {
  return { id, kind, x, y, hx: x, hy: y, vx: 0, vy: 0, face: -1, hp: P[kind].hp, st: 'idle', t: 0, hurtT: 0, dx: 0, dy: 0, alive: true };
}

// какая часть атаки опасна для героя (только «удар»)
export const dangerous = (e: Enemy) => e.alive && e.st === 'strike';
export const hitBox = (e: Enemy) => e.kind === 'guard' ? { x: e.x + e.face * 90, y: e.y - 70, w: 170, h: 140 }
  : e.kind === 'shade' ? { x: e.x, y: e.y, w: 90, h: 80 } : { x: e.x + e.face * 30, y: e.y - 40, w: 110, h: 80 };
export const bodyBox = (e: Enemy) => e.kind === 'guard' ? { x: e.x, y: e.y - 80, w: 110, h: 160 }
  : e.kind === 'shade' ? { x: e.x, y: e.y, w: 90, h: 70 } : { x: e.x, y: e.y - 40, w: 100, h: 80 };

function groundAt(solids: Solid[], x: number, y: number) {
  for (const s of solids) if (x > s.x + 10 && x < s.x + s.w - 10 && Math.abs(s.y - y) < 6) return true;
  return false;
}

export function stepEnemy(e: Enemy, dt: number, heroX: number, heroY: number, solids: Solid[]) {
  if (!e.alive) return;
  const p = P[e.kind] as Record<string, number>;
  e.t += dt; e.hurtT -= dt;
  const dx = heroX - e.x, dy = (heroY - 90) - e.y, dist = Math.hypot(dx, e.kind === 'shade' ? dy : 0);
  const go = (s: EnemyState) => { e.st = s; e.t = 0; };
  switch (e.st) {
    case 'stun': if (e.t > C.wave.stun) go('idle'); return;
    case 'idle': case 'chase': {
      if (Math.abs(dx) < p.aggro && Math.abs(dy) < 360) {
        e.st = 'chase'; e.face = Math.sign(dx) || e.face;
        if (dist < p.range) { go('windup'); break; }
        const sp = p.speed * dt;
        if (e.kind === 'shade') { e.x += Math.sign(dx) * sp; e.y += Math.sign(dy) * sp * 0.6; }
        else if (groundAt(solids, e.x + e.face * 40, e.y)) e.x += e.face * sp; // не падает с края
      } else if (e.kind === 'shade') { e.y = e.hy + Math.sin(e.t * 2) * 30; }
      break;
    }
    case 'windup': if (e.t > p.windup) { go('strike'); e.dx = e.face; e.dy = Math.sign(dy); } break;
    case 'strike': {
      if (e.kind === 'crawler' && groundAt(solids, e.x + e.dx * 50, e.y)) e.x += e.dx * p.lunge * dt;
      if (e.kind === 'shade') { e.x += e.dx * p.dive * dt; e.y += Math.max(-1, Math.min(1, e.dy)) * p.dive * 0.5 * dt; }
      if (e.t > p.strike) go('window');
      break;
    }
    case 'window': if (e.t > p.window) go('chase'); break;
  }
}

// попадание: возвращает 'hit' | 'block' (щит стража спереди) | 'kill'
export function hitEnemy(e: Enemy, dmg: number, fromX: number): 'hit' | 'block' | 'kill' {
  if (!e.alive) return 'hit';
  if (e.kind === 'guard' && e.st !== 'window' && Math.sign(fromX - e.x) === e.face) return 'block';
  e.hp -= dmg; e.hurtT = 0.18;
  if (e.hp <= 0) { e.alive = false; e.st = 'dead'; return 'kill'; }
  if (e.st === 'windup' && e.kind !== 'guard') { e.st = 'window'; e.t = 0; } // удар сбивает замах мелких
  return 'hit';
}
export function stunEnemy(e: Enemy) { if (e.alive) { e.st = 'stun'; e.t = 0; } }
