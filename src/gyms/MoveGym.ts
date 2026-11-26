import Phaser from 'phaser';
import strip from '../data/gyms/move_strip.json';
import { Input } from '../core/input';
import { type Mover, newMover, type Ring, STEP, stepMover } from '../systems/mover';
import type { Solid } from '../systems/hall';
import { KairView } from '../view/Kair';
import { buildPanel, loadParams } from './movePanel';

// Сцена настройки движения (шаг 6): полоса с подписанными уступами и ямами, кольца для цепи,
// панель чисел справа, «что получается», замер задержки. Логика — systems/mover.ts, шаг 1/120 с.
export class MoveGym extends Phaser.Scene {
  private p = loadParams();
  private m!: Mover;
  private prev = { x: 0, y: 0 };
  private input2 = new Input();
  private kair!: KairView;
  private acc = 0;
  private solids = strip.solids as Solid[];
  private rings = strip.rings as Ring[];
  private live!: HTMLElement;
  private jumpRec?: { x0: number; y0: number; top: number };
  private lastJump = '—';
  private lat: number[] = [];
  private pendingPress = 0;
  private seenPress = 0;
  private ringG!: Phaser.GameObjects.Graphics;
  private safe = { x: 0, y: 0 };

  constructor() { super('move'); }

  preload() {
    KairView.preload(this);
    this.load.image('far', 'assets/halls/r1/far_ash.webp');
  }

  create() {
    this.cameras.main.setBounds(0, 0, strip.width, strip.height).setBackgroundColor('#0a1240');
    this.add.image(0, 0, 'far').setOrigin(0).setScrollFactor(0.3).setTint(0x8088c0);
    this.makeTextures();
    const g = this.add.graphics();
    for (const s of this.solids) {
      g.fillStyle(s.kind === 'wall' ? 0x2e3268 : 0x3e4077, 1).fillRoundedRect(s.x, s.y, s.w, s.h, 12);
      g.fillStyle(0xc9d3f2, 1).fillRoundedRect(s.x, s.y - 6, s.w, 18, 8); // светлый верх опоры
    }
    for (const l of strip.labels) this.add.text(l.x, l.y, l.text, { fontFamily: 'Georgia', fontSize: '24px', color: '#ffd9a0' }).setOrigin(0.5);
    this.ringG = this.add.graphics().setBlendMode(Phaser.BlendModes.ADD);
    this.kair = new KairView(this, 10);
    this.m = newMover(strip.spawn.x, strip.spawn.y);
    this.prev = { x: this.m.x, y: this.m.y };
    this.live = buildPanel(this.p, () => {}).live;
    this.scale.on('resize', () => {});
    window.addEventListener('keydown', (e) => { if (e.code === 'KeyR') { this.m.x = strip.spawn.x; this.m.y = strip.spawn.y; this.m.vx = this.m.vy = 0; } });
    window.__GAME__ = { ready: true, mover: this.m, params: this.p } as never;
  }

  private makeTextures() {
    if (!this.textures.exists('softdot')) {
      const dot = this.make.graphics({}, false);
      for (let i = 16; i > 0; i--) dot.fillStyle(0xffffff, 0.06 + (16 - i) * 0.012).fillCircle(16, 16, i);
      dot.generateTexture('softdot', 32, 32);
    }
    if (!this.textures.exists('flame')) {
      const cv = this.textures.createCanvas('flame', 48, 80)!; const c = cv.getContext();
      const gr = c.createRadialGradient(24, 58, 2, 24, 50, 30);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.8, 'rgba(255,255,255,0.95)'); gr.addColorStop(1, 'rgba(255,255,255,0.55)');
      c.fillStyle = gr; c.beginPath(); c.moveTo(24, 2);
      c.bezierCurveTo(40, 30, 46, 50, 40, 66); c.bezierCurveTo(34, 80, 14, 80, 8, 66); c.bezierCurveTo(2, 50, 8, 30, 24, 2); c.fill(); cv.refresh();
    }
  }

  update(_t: number, dtMs: number) {
    const inp = this.input2; inp.poll();
    if (inp.lastPressAt > this.seenPress) { this.pendingPress = this.seenPress = inp.lastPressAt; }
    this.acc += Math.min(dtMs / 1000, 0.1);
    const press = { jump: false, dash: false, hook: false };
    press.jump = inp.take('jump'); press.dash = inp.take('dash'); press.hook = inp.take('hook');
    let reacted = false;
    while (this.acc >= STEP) {
      this.prev = { x: this.m.x, y: this.m.y };
      const vx0 = this.m.vx;
      stepMover(this.m, { dir: inp.dir, jumpHeld: inp.isDown('jump'), jumpPressed: press.jump, dashPressed: press.dash, hookPressed: press.hook, hookHeld: inp.isDown('hook') },
        this.p, this.solids, this.rings, strip.width);
      if (this.m.events.length || Math.sign(this.m.vx) !== Math.sign(vx0)) reacted = true;
      press.jump = press.dash = press.hook = false;
      this.acc -= STEP;
      this.trackJump();
      if (this.m.onGround) this.safe = { x: this.m.x - this.m.face * 40, y: this.m.y };
      if (this.m.y > strip.height + 250) { Object.assign(this.m, { x: this.safe.x, y: this.safe.y, vx: 0, vy: 0, hook: undefined }); this.prev = { ...this.safe }; }
    }
    // задержка: от нажатия (event.timeStamp) до кадра, в котором реакция уже нарисована
    if (this.pendingPress && performance.now() - this.pendingPress > 300) this.pendingPress = 0; // нажатие без реакции
    if (reacted && this.pendingPress) {
      const ms = performance.now() - this.pendingPress + 1000 / 60; // + вывод кадра на экран
      this.lat.push(ms); if (this.lat.length > 30) this.lat.shift(); this.pendingPress = 0;
    }
    this.render(this.acc / STEP);
  }

  private trackJump() {
    const m = this.m;
    if (m.events.includes('jump')) this.jumpRec = { x0: m.x, y0: m.y, top: m.y };
    if (this.jumpRec) {
      this.jumpRec.top = Math.min(this.jumpRec.top, m.y);
      if (m.events.includes('land')) {
        const h = this.jumpRec.y0 - this.jumpRec.top, d = Math.abs(m.x - this.jumpRec.x0);
        this.lastJump = `высота ${Math.round(h)} px (${(h / 150).toFixed(1)} роста), длина ${Math.round(d)} px`;
        this.jumpRec = undefined;
      }
    }
  }

  private render(alpha: number) {
    const m = this.m, x = this.prev.x + (m.x - this.prev.x) * alpha, y = this.prev.y + (m.y - this.prev.y) * alpha;
    const k = this.kair;
    const anim = m.hook ? 'fall' : m.dashT > 0 ? 'dash' : !m.onGround ? (m.vy < 0 ? 'jump' : 'fall') : Math.abs(m.vx) > 1 ? 'run' : 'idle';
    k.play(anim);
    k.place(x, y, m.face);
    k.update(1 / 60, m.vx, m.vy, m.dashT > 0);
    k.hook(m.hook ? m.hook.ring : undefined);
    const cam = this.cameras.main;
    cam.scrollX += (x + m.face * 200 - cam.width / 2 - cam.scrollX) * 0.08;
    cam.scrollY = 0;
    // огненные кольца
    const t = this.time.now / 1000, rg = this.ringG; rg.clear();
    for (const r of this.rings) {
      const near = Math.hypot(r.x - m.x, r.y - (m.y - 90)) < this.p.chainLength;
      for (let i = 0; i < 3; i++) rg.lineStyle(10 - i * 3, i ? 0xffc060 : 0xff6a1a, (near ? 0.9 : 0.45) - i * 0.15).strokeCircle(r.x, r.y, 34 + i * 3 + Math.sin(t * 8 + i) * 2);
      rg.fillStyle(0xff8a2a, near ? 0.18 : 0.08).fillCircle(r.x, r.y, 70);
    }
    const avg = this.lat.length ? this.lat.reduce((a, b) => a + b, 0) / this.lat.length : 0, max = this.lat.length ? Math.max(...this.lat) : 0;
    this.live.innerHTML = `В игре, последний прыжок: <b>${this.lastJump}</b><br>
      Задержка нажатие → экран: <b>${avg ? Math.round(avg) : '—'} мс</b> в среднем, макс. ${max ? Math.round(max) : '—'} мс (цель ≤ 50)`;
    window.__metrics = { completed: false, events: [], latencyAvg: Math.round(avg), latencyMax: Math.round(max), lastJump: this.lastJump, x: Math.round(m.x) };
  }
}
