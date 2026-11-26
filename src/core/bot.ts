// Бот-проходчик (урок d08): идёт по плану «вправо к выходу», прыгает через ямы, цепляется за кольца,
// бьёт врагов и алтари. Нет продвижения 8 с — пишет «ЗАСТРЯЛ». Проверяет проходимость, не интерес.
import type { Action } from './input';
import { Input } from './input';
import type { Mover, Ring } from '../systems/mover';
import type { Solid } from '../systems/hall';

export type BotView = {
  m: Mover; solids: Solid[]; rings: Ring[]; width: number; chain: number;
  enemies: { x: number; y: number; alive: boolean; kind: string; face: number }[];
  altars: { x: number; y: number; lit: boolean }[]; boss?: { x: number; st: string; atk: string };
};

export class BotInput extends Input {
  private want = new Set<Action>();
  private press = new Set<Action>();
  private best = 0; private bestT = 0; private t = 0; private hookT = 0; private jumpT = 0;
  stuck: string[] = [];
  heat = 0; hp = 3; // жар и здоровье героя
  private hall = '';
  reset() { this.best = 0; this.bestT = this.t; }
  onStuck?: (msg: string) => void;

  override poll() { /* ввод только от бота */ }
  override isDown(a: Action) { return this.want.has(a); }
  override take(a: Action) { const v = this.press.has(a); this.press.delete(a); return v; }
  override get dir() { return (this.want.has('right') ? 1 : 0) - (this.want.has('left') ? 1 : 0); }

  private groundAt(v: BotView, x: number, y0: number, y1: number) {
    let best: number | undefined;
    for (const s of v.solids) if (s.w > 0 && x > s.x + 4 && x < s.x + s.w - 4 && s.y >= y0 && s.y <= y1) best = best === undefined ? s.y : Math.min(best, s.y);
    return best;
  }

  think(v: BotView, dt: number, hall: string) {
    const m = v.m; this.t += dt; this.jumpT -= dt;
    if (hall !== this.hall || m.x < this.best - 600) { this.hall = hall; this.best = m.x; this.bestT = this.t; }
    this.want.clear(); this.want.add('right');
    if (m.x > this.best + 30) { this.best = m.x; this.bestT = this.t; }
    if (this.t - this.bestT > 8) { const msg = `ЗАСТРЯЛ: ${hall} x=${Math.round(m.x)} y=${Math.round(m.y)}`; this.onStuck?.(msg); this.bestT = this.t; }
    // цепь: держим, пока кольцо позади на 120 px, потом прыжок-сброс
    if (m.hook) { this.want.add('hook'); if (m.x > m.hook.ring.x + 60 && m.vx > 250) { this.want.delete('hook'); this.press.add('jump'); } return; }
    if (this.hookT > 0) { this.hookT -= dt; }
    // враги и алтари впереди — бьём; щит стража спереди — перепрыгиваем
    for (const e of v.enemies) {
      if (!e.alive) continue;
      const dx = e.x - m.x;
      if (dx > -60 && dx < 230 && Math.abs(e.y - m.y) < 220) {
        if (e.kind === 'guard' && e.face < 0 && dx > 60 && dx < 180 && m.onGround) { this.press.add('jump'); this.want.add('jump'); }
        else { this.want.delete('right'); if (dx < 0) this.want.add('right'); this.press.add('attack'); if (e.y < m.y - 120 && m.onGround) { this.press.add('jump'); this.want.add('jump'); } }
      }
    }
    for (const a of v.altars) if (!a.lit && Math.abs(a.x - m.x) < 260 && Math.abs(a.y - m.y) < 200) {
      // встать перед алтарём лицом к нему и ударить
      this.want.delete('right');
      if (a.x - m.x < 90) this.want.add('left'); else if (m.face < 0) this.want.add('right'); else this.press.add('attack');
    }
    if (this.hp <= 1 && this.heat >= 33) this.press.add('heal');
    if (v.boss) {
      // «охотник»: держит дистанцию на замахе, бьёт в окно, разогревается вихрем
      const dx = v.boss.x - m.x, st = v.boss.st; this.want.delete('right');
      if (st === 'windup' || st === 'strike') {
        if (v.boss.atk === 'sweep' && Math.abs(dx) < 450) { this.want.add(dx > 0 ? 'left' : 'right'); if (st === 'strike' && m.onGround) { this.press.add('jump'); this.want.add('jump'); } }
        if (v.boss.atk === 'slam' && st === 'strike' && m.onGround) { this.press.add('jump'); this.want.add('jump'); }
        if (v.boss.atk === 'orbs') { this.press.add('dash'); }
      } else {
        if (Math.abs(dx) > 200) this.want.add(dx > 0 ? 'right' : 'left');
        else this.press.add(this.heat < 66 ? 'whirl' : 'attack');
      }
      return;
    }
    if (!m.onGround) {
      this.want.add('jump');
      // второй прыжок на верхней точке, если впереди высокая стена
      const hi = this.groundAt(v, m.x + 160, m.y - 700, m.y + 20);
      if (m.canDouble && m.airJumps > 0 && m.vy > -150 && hi !== undefined && hi < m.y - 40) this.press.add('jump');
      // кольцо в пределах цепи впереди и под ногами пусто — цепляемся
      for (const r of v.rings) if (r.x > m.x - 40 && Math.hypot(r.x - m.x, r.y - (m.y - 90)) < v.chain && this.groundAt(v, m.x + 120, m.y - 50, m.y + 400) === undefined) { this.press.add('hook'); this.want.add('hook'); }
      return;
    }
    // на земле: яма впереди или стена — прыжок
    const ahead = this.groundAt(v, m.x + 70, m.y - 20, m.y + 30);
    const wall = this.groundAt(v, m.x + 70, m.y - 650, m.y - 21);
    if ((ahead === undefined || wall !== undefined) && this.jumpT <= 0) { this.press.add('jump'); this.want.add('jump'); this.jumpT = 0.3; }
  }
}
