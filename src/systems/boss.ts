// Страж Затмения Морн: 2 фазы; у каждой атаки замах → удар → окно; ранить можно только подожжённого.
import C from '../data/combat.json';
const B = C.boss;

export type BossAttack = 'sweep' | 'slam' | 'orbs';
export type BossState = 'intro' | 'idle' | 'walk' | 'windup' | 'strike' | 'window' | 'phase' | 'dead';
export type Boss = {
  x: number; y: number; face: number; hp: number; st: BossState; t: number; atk: BossAttack; phase: 1 | 2;
  burn: number; gap: number; hurtT: number; vy: number; jumpX: number; orbs: { x: number; y: number; vx: number; vy: number; life: number }[]; seq: number;
};
export const newBoss = (x: number, y: number): Boss => ({ x, y, face: -1, hp: B.hp, st: 'intro', t: 0, atk: 'sweep', phase: 1, burn: 0, gap: 1.2,
  hurtT: 0, vy: 0, jumpX: x, orbs: [], seq: 0 });

const TIM: Record<BossAttack, { windup: number; strike: number; window: number }> = {
  sweep: { windup: 1.1, strike: 0.35, window: 1.4 },
  slam: { windup: 1.0, strike: 0.7, window: 1.5 },
  orbs: { windup: 0.9, strike: 0.6, window: 1.1 },
};

export function stepBoss(b: Boss, dt: number, hx: number, arenaW: number) {
  b.t += dt; b.hurtT -= dt; b.burn = Math.max(0, b.burn - dt);
  for (const o of b.orbs) { o.x += o.vx * dt; o.y += o.vy * dt; o.life -= dt; }
  b.orbs = b.orbs.filter((o) => o.life > 0);
  const k = b.phase === 2 ? 0.8 : 1;
  const go = (s: BossState) => { b.st = s; b.t = 0; };
  switch (b.st) {
    case 'intro': if (b.t > 1.2) go('idle'); break;
    case 'idle': case 'walk': {
      b.face = hx < b.x ? -1 : 1;
      const d = Math.abs(hx - b.x);
      if (b.t > b.gap * k) {
        const pool: BossAttack[] = b.phase === 2 ? ['sweep', 'slam', 'orbs'] : ['sweep', 'slam'];
        b.atk = d > 520 ? (b.phase === 2 ? 'orbs' : 'slam') : pool[b.seq++ % pool.length];
        b.jumpX = Math.max(200, Math.min(arenaW - 200, hx));
        go('windup');
      } else if (d > 260) { b.st = 'walk'; b.x += b.face * 140 * dt; } else b.st = 'idle';
      break;
    }
    case 'windup': if (b.t > TIM[b.atk].windup * k) {
      go('strike');
      if (b.atk === 'orbs') for (let i = 0; i < (b.phase === 2 ? 5 : 3); i++) {
        const a = -0.5 + i * 0.25; b.orbs.push({ x: b.x + b.face * 60, y: b.y - 230, vx: b.face * 420 * Math.cos(a), vy: 420 * Math.sin(a) + 120, life: 3 });
      }
    } break;
    case 'strike':
      if (b.atk === 'slam') { const u = b.t / TIM.slam.strike; b.x += (b.jumpX - b.x) * Math.min(1, dt * 6); b.y = 820 - Math.sin(Math.min(1, u) * Math.PI) * 360; }
      if (b.atk === 'sweep') b.x += b.face * 260 * dt;
      if (b.t > TIM[b.atk].strike * k) { b.y = 820; go('window'); }
      break;
    case 'window': if (b.t > TIM[b.atk].window * k) { go('idle'); b.gap = b.phase === 2 ? B.gapP2 : B.gapP1; } break;
    case 'phase': if (b.t > 2.0) { b.phase = 2; go('idle'); } break;
  }
  b.x = Math.max(160, Math.min(arenaW - 160, b.x));
}

// какие удары опасны прямо сейчас: зона клинка, ударная волна, сферы
export function bossHazards(b: Boss) {
  const z: { x: number; y: number; w: number; h: number }[] = [];
  if (b.st === 'strike' && b.atk === 'sweep') z.push({ x: b.x + b.face * 200, y: b.y - 110, w: 380, h: 200 });
  if (b.st === 'strike' && b.atk === 'slam' && b.t > TIM.slam.strike * 0.7) z.push({ x: b.x, y: b.y - 40, w: 900, h: 80 }); // волна по полу — перепрыгнуть
  for (const o of b.orbs) z.push({ x: o.x, y: o.y, w: 60, h: 60 });
  return z;
}

// попадание по боссу: огонь серпа поджигает (если жар ≥ ступени), урон проходит только по горящему
export function hitBoss(b: Boss, dmg: number, stage: number, fire: boolean): 'ignite' | 'hit' | 'immune' | 'kill' | 'skip' {
  if (b.st === 'dead' || b.st === 'intro' || b.st === 'phase') return 'immune';
  if (b.hurtT > 0) return 'skip'; // короткая неуязвимость после попадания
  if (b.burn <= 0) {
    if (stage >= B.igniteStage || fire) { b.burn = B.burnTime; return 'ignite'; }
    return 'immune';
  }
  b.hp -= dmg; b.hurtT = B.hitCooldown;
  if (b.hp <= 0) { b.st = 'dead'; b.t = 0; return 'kill'; }
  if (b.phase === 1 && b.hp <= B.hp * B.phase2) { b.st = 'phase'; b.t = 0; b.burn = 0; b.orbs = []; }
  return 'hit';
}
