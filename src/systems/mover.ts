// Движение Кайра (шаг 6): своя кинематика, фиксированный шаг 1/120 с, без инерции и распрыжки.
// Прощение: койот-время, буфер прыжка, буфер рывка, подсадка на уступ. Чистая логика без Phaser.
import type { Solid } from './hall';

export type MoveParams = {
  runSpeed: number; jumpHeight: number; timeToApex: number; fallGravityMul: number; jumpCutMul: number; maxFall: number;
  coyote: number; jumpBuffer: number; dashDistance: number; dashTime: number; dashCooldown: number; dashBuffer: number;
  ledgeAssist: number; chainLength: number; chainPullSpeed: number; swingGravity: number; swingDamping: number;
};
export type MoveInput = { dir: number; jumpHeld: boolean; jumpPressed: boolean; dashPressed: boolean; hookPressed: boolean; hookHeld: boolean };
export type Ring = { x: number; y: number };
export type Mover = {
  x: number; y: number; vx: number; vy: number; w: number; h: number; face: number;
  onGround: boolean; coyoteT: number; jumpBufT: number; dashBufT: number; dashT: number; dashCd: number; airDash: boolean;
  jumping: boolean; hook?: { ring: Ring; len: number }; events: string[];
  canDouble: boolean; airJumps: number;
};

export const STEP = 1 / 120;
export const gravityOf = (p: MoveParams) => (2 * p.jumpHeight) / (p.timeToApex * p.timeToApex);
export const jumpVOf = (p: MoveParams) => (2 * p.jumpHeight) / p.timeToApex;

export function newMover(x: number, y: number): Mover {
  return { x, y, vx: 0, vy: 0, w: 56, h: 150, face: 1, onGround: false, coyoteT: 0, jumpBufT: 0, dashBufT: 0, dashT: 0, dashCd: 0,
    airDash: true, jumping: false, events: [], canDouble: false, airJumps: 0 };
}

function overlapX(m: Mover, s: Solid) { return m.x + m.w / 2 > s.x && m.x - m.w / 2 < s.x + s.w; }

export function stepMover(m: Mover, inp: MoveInput, p: MoveParams, solids: Solid[], rings: Ring[], worldW: number, dt = STEP) {
  m.events.length = 0;
  const g = gravityOf(p);
  if (inp.jumpPressed) m.jumpBufT = p.jumpBuffer;
  if (inp.dashPressed) m.dashBufT = p.dashBuffer;
  m.jumpBufT -= dt; m.dashBufT -= dt; m.dashCd -= dt; m.coyoteT -= dt;
  if (inp.dir) m.face = Math.sign(inp.dir);

  // цепь-крюк: зацеп за ближайшее кольцо в пределах длины цепи
  if (inp.hookPressed && !m.hook) {
    let best: Ring | undefined, bd = p.chainLength;
    for (const r of rings) { const d = Math.hypot(r.x - m.x, r.y - (m.y - m.h * 0.6)); if (d < bd && r.y < m.y) { bd = d; best = r; } }
    if (best) { m.hook = { ring: best, len: bd }; m.dashT = 0; m.events.push('hook'); }
  }
  if (m.hook && (!inp.hookHeld || m.jumpBufT > 0)) {
    if (m.jumpBufT > 0) { m.vy = Math.min(m.vy, -jumpVOf(p) * 0.75); m.jumpBufT = 0; m.events.push('hookjump'); }
    m.hook = undefined; m.airDash = true;
  }

  if (m.hook) {
    // раскачка: маятник на цепи; «к кольцу» (вверх) — подтягивание
    const r = m.hook.ring, cy = m.y - m.h * 0.6;
    m.vy += p.swingGravity * dt; m.vx += inp.dir * p.swingGravity * 0.35 * dt;
    m.vx *= p.swingDamping; m.vy *= p.swingDamping;
    let nx = m.x + m.vx * dt, ny = cy + m.vy * dt;
    if (inp.hookHeld && m.hook.len > 220) m.hook.len = Math.max(220, m.hook.len - p.chainPullSpeed * dt * 0.5); // подтягивание до 220 px — дальше раскачка
    const dx = nx - r.x, dy = ny - r.y, d = Math.hypot(dx, dy) || 1;
    if (d > m.hook.len) { nx = r.x + (dx / d) * m.hook.len; ny = r.y + (dy / d) * m.hook.len; }
    m.vx = (nx - m.x) / dt; m.vy = (ny - cy) / dt;
    m.x = nx; m.y = ny + m.h * 0.6; m.onGround = false;
    collide(m, solids, worldW, 0, p);
    return;
  }

  // рывок
  if (m.dashBufT > 0 && m.dashCd <= 0 && m.dashT <= 0 && (m.onGround || m.airDash)) {
    m.dashT = p.dashTime - 1e-6; m.dashCd = p.dashCooldown; m.dashBufT = 0; if (!m.onGround) m.airDash = false; m.events.push('dash');
  }
  if (m.dashT > 0) {
    m.dashT -= dt; m.vx = m.face * (p.dashDistance / p.dashTime); m.vy = 0;
  } else {
    m.vx = inp.dir * p.runSpeed;
    if (m.jumpBufT > 0 && (m.onGround || m.coyoteT > 0)) {
      m.vy = -jumpVOf(p); m.jumping = true; m.onGround = false; m.coyoteT = 0; m.jumpBufT = 0; m.events.push('jump');
    }
    else if (m.jumpBufT > 0 && m.canDouble && m.airJumps > 0) {
      // двойной прыжок крыльями (способность из колодца r5)
      m.vy = -jumpVOf(p) * 0.92; m.jumping = true; m.airJumps--; m.jumpBufT = 0; m.events.push('jump2');
    }
    if (m.jumping && !inp.jumpHeld && m.vy < 0) { m.vy *= p.jumpCutMul; m.jumping = false; } // переменная высота
    m.vy += g * (m.vy > 0 ? p.fallGravityMul : 1) * dt;
    m.vy = Math.min(m.vy, p.maxFall);
  }
  collide(m, solids, worldW, dt, p);
}

function collide(m: Mover, solids: Solid[], worldW: number, dt: number, p: MoveParams) {
  const wasGround = m.onGround;
  // X
  m.x += m.vx * dt;
  for (const s of solids) {
    if (s.oneWay || !overlapX(m, s)) continue;
    if (m.y <= s.y + 0.5 || m.y - m.h >= s.y + s.h) continue;
    // подсадка: если до верха препятствия меньше ledgeAssist — шагаем вверх, а не упираемся
    if (m.y - s.y <= p.ledgeAssist && m.vy >= -1) { m.y = s.y; continue; }
    if (m.vx > 0) m.x = s.x - m.w / 2; else if (m.vx < 0) m.x = s.x + s.w + m.w / 2;
  }
  m.x = Math.max(m.w / 2, Math.min(worldW - m.w / 2, m.x));
  // Y
  const prev = m.y;
  m.y += m.vy * dt;
  m.onGround = false;
  for (const s of solids) {
    if (!overlapX(m, s)) continue;
    if (m.vy >= 0 && prev <= s.y + 0.5 && m.y >= s.y) { m.y = s.y; m.vy = 0; m.onGround = true; continue; }
    if (!s.oneWay && m.vy < 0 && m.y - m.h < s.y + s.h && prev - m.h >= s.y + s.h - 0.5) {
      // угол: голова задела край — сдвигаем вбок до 14 px вместо удара
      const l = s.x - (m.x + m.w / 2), r = s.x + s.w - (m.x - m.w / 2);
      if (l > -14 && l < 0) { m.x = s.x - m.w / 2; continue; }
      if (r < 14 && r > 0) { m.x = s.x + s.w + m.w / 2; continue; }
      m.y = s.y + s.h + m.h; m.vy = 0;
    }
  }
  if (m.onGround) { m.airDash = true; m.jumping = false; m.airJumps = 1; if (!wasGround) m.events.push('land'); }
  else if (wasGround && m.vy >= 0) m.coyoteT = p.coyote;
}

// «Что получается»: пробный прыжок тем же шагом, что и игра (не формулой)
export function trialJump(p: MoveParams, running: boolean) {
  const floor: Solid[] = [{ id: 'f', kind: 'floor', x: -1e5, y: 0, w: 2e5, h: 100 }];
  const m = newMover(1e4, 0); m.onGround = true;
  const inp: MoveInput = { dir: running ? 1 : 0, jumpHeld: true, jumpPressed: true, dashPressed: false, hookPressed: false, hookHeld: false };
  let top = 0, t = 0;
  for (let i = 0; i < 2400; i++) {
    stepMover(m, inp, p, floor, [], 1e9); inp.jumpPressed = false; t += STEP;
    top = Math.min(top, m.y);
    if (i > 2 && m.onGround) break;
  }
  return { height: -top, distance: m.x - 1e4, airTime: t };
}

export function trialDash(p: MoveParams) {
  const floor: Solid[] = [{ id: 'f', kind: 'floor', x: -1e5, y: 0, w: 2e5, h: 100 }];
  const m = newMover(1e4, 0); m.onGround = true;
  const inp: MoveInput = { dir: 0, jumpHeld: false, jumpPressed: false, dashPressed: true, hookPressed: false, hookHeld: false };
  stepMover(m, inp, p, floor, [], 1e9); inp.dashPressed = false;
  for (let i = 0; i < 600 && m.dashT > 0; i++) stepMover(m, inp, p, floor, [], 1e9);
  return { distance: m.x - 1e4 };
}
