import Phaser from 'phaser';
import r1 from '../data/halls/r1.json';
import { type HallData } from '../systems/hall';
import { type Mover, newMover, STEP, stepMover } from '../systems/mover';
import { Input } from '../core/input';
import { loadParams } from '../gyms/movePanel';
import { type KairAnim, KairView } from '../view/Kair';

// Зал одной картиной (шаг 3): даль + картина пепла, под ней ожившая; волна возрождения по маске.
const THROW_D = 420;
type Act = { kind: KairAnim | 'runattack'; t: number; dur: number };

export class HallScene extends Phaser.Scene {
  private hall = r1 as HallData;
  private hero: Mover = newMover(0, 0);
  private prev = { x: 0, y: 0 };
  private inp = new Input();
  private mp = loadParams();
  private face = 1;
  private kair!: KairView;
  private act?: Act;
  private combo = 0; private comboT = 0; private stage = 0;
  private heroLight!: Phaser.GameObjects.Light;
  private acc = 0;
  private reborn = false;
  private waveR = -1;
  private waveMask!: Phaser.GameObjects.Graphics;
  private waveRing!: Phaser.GameObjects.Graphics;
  private rebornLayers: (Phaser.GameObjects.Image | Phaser.GameObjects.Container)[] = [];
  private ashLayers: (Phaser.GameObjects.Image | Phaser.GameObjects.Container)[] = [];
  private fireLights: { x: number; y: number }[] = [];
  private braziers: Phaser.GameObjects.Particles.ParticleEmitter[] = [];
  private altarFire!: Phaser.GameObjects.Graphics;
  private altarFlame!: Phaser.GameObjects.Particles.ParticleEmitter;
  private altarLight?: Phaser.GameObjects.Light;
  private goal!: Phaser.GameObjects.Text;
  private noHero = false;
  private freezeT = 0; // стоп-кадр на попадании
  private hitDone = false;
  private wings: { im: Phaser.GameObjects.Image; base: number }[] = [];

  constructor() { super('hall'); }

  preload() {
    const id = this.hall.id;
    for (const s of ['ash', 'reborn']) {
      this.load.image(`${id}_${s}`, `assets/halls/${id}/${s}.webp`);
      this.load.image(`${id}_far_${s}`, `assets/halls/${id}/far_${s}.webp`);
    }
    this.load.image('altar', 'assets/props/altar.webp');
    KairView.preload(this);
    for (const p of this.hall.props ?? []) for (const st of ['ash', 'reborn']) this.load.image(`${p.name}_${st}`, `assets/props/${p.name}_${st}.webp`);
    for (const m of this.hall.mid ?? []) for (const st of ['ash', 'reborn']) this.load.image(`${m.name}_${st}`, `assets/landmarks/${m.name}_${st}.webp`);
    for (const f of this.hall.fg ?? []) this.load.image(f.name, `assets/landmarks/${f.name}.webp`);
  }

  create() {
    const h = this.hall, id = h.id;
    const q = new URLSearchParams(location.search);
    this.cameras.main.setBackgroundColor(h.air);
    if (!this.textures.exists('softdot')) {
      const dot = this.make.graphics({}, false);
      for (let i = 16; i > 0; i--) dot.fillStyle(0xffffff, 0.06 + (16 - i) * 0.012).fillCircle(16, 16, i);
      dot.generateTexture('softdot', 32, 32);
    }
    this.cameras.main.setBounds(0, 0, h.width, h.height);
    this.lights.enable().setAmbientColor(0xb4bce0);
    // тёмные края кадра (кулисы светом): углы темнее центра, как в концептах
    if (!this.textures.exists('vignette')) {
      const cv = this.textures.createCanvas('vignette', 960, 540)!;
      const ctx = cv.getContext();
      const g = ctx.createRadialGradient(480, 250, 160, 480, 270, 620);
      g.addColorStop(0, 'rgba(5,6,26,0)'); g.addColorStop(0.45, 'rgba(5,6,26,0.18)'); g.addColorStop(1, 'rgba(5,6,26,0.86)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 960, 540); cv.refresh();
    }
    this.add.image(0, 0, 'vignette').setOrigin(0).setScale(2).setScrollFactor(0).setDepth(49);

    const farAsh = this.add.image(0, 0, `${id}_far_ash`).setOrigin(0).setScrollFactor(h.farParallax).setLighting(true);
    const farReb = this.add.image(0, 0, `${id}_far_reborn`).setOrigin(0).setScrollFactor(h.farParallax).setLighting(true);
    farReb.setDepth(1); farAsh.setDepth(0);
    // средний план: крупные ориентиры, темнее, холоднее и мягче игрового плана
    const mp = h.midParallax ?? 0.6;
    const midAsh = this.add.container(0, 0).setScrollFactor(mp).setDepth(1.2);
    const midReb = this.add.container(0, 0).setScrollFactor(mp).setDepth(1.4);
    for (const m of h.mid ?? []) {
      for (const [st, c] of [['ash', midAsh], ['reborn', midReb]] as const) {
        const im = this.add.image(m.x, m.y, `${m.name}_${st}`).setOrigin(0.5, 1).setScale(m.scale).setFlipX(!!m.flip)
          .setTint(0x5d6496).setLighting(true);
        c.add(im);
      }
    }
    for (const c of [midAsh, midReb]) { c.enableFilters(); c.filters!.internal.addBlur(1, 2.5, 2.5, 1); }
    // темнота вниз в пропасти
    const pitG = this.add.graphics().setDepth(1.6);
    for (const [x0, x1] of h.pits ?? []) {
      // от верха пола вниз до почти чёрного; края прячутся под обломанную кладку (x0-70 … x1+70)
      pitG.fillGradientStyle(0x040a26, 0x040a26, 0x040a26, 0x040a26, 0, 0, 1, 1);
      pitG.fillRect(x0 - 70, 790, x1 - x0 + 140, 170);
      pitG.fillStyle(0x040a26, 1).fillRect(x0 - 70, 960, x1 - x0 + 140, h.height - 960);
      // мягкое тёмное пятно над провалом: бугры дали на высоте пути уходят в тень
      this.add.image((x0 + x1) / 2, 720, 'softdot').setScale(16, 10).setTint(0x040a26).setAlpha(0.75).setDepth(1.55);
    }
    // игровой план: картина зала + живые предметы
    const hallAsh = this.add.container(0, 0).setDepth(2);
    const hallReb = this.add.container(0, 0).setDepth(3);
    hallAsh.add(this.add.image(0, 0, `${id}_ash`).setOrigin(0).setLighting(true));
    hallReb.add(this.add.image(0, 0, `${id}_reborn`).setOrigin(0).setLighting(true));
    for (const p of h.props ?? []) {
      for (const [st, c] of [['ash', hallAsh], ['reborn', hallReb]] as const) {
        c.add(this.add.image(p.x, p.y, `${p.name}_${st}`).setOrigin(0.5, 1).setScale(p.scale).setFlipX(!!p.flip).setLighting(true)
          .setTint(p.decor ? 0x7f86b0 : 0xffffff));
      }
      if (p.glow === 'cold') this.lights.addLight(p.x, p.y - 80, 260, 0x7fe3e8, 1.1);
      if (p.glow === 'fire') this.fireLights.push({ x: p.x, y: p.y - 140 * p.scale });
    }
    // порядок: пепел снизу, ожившие слои поверх и видны только внутри маски волны
    this.ashLayers = [farAsh, midAsh, hallAsh];
    this.rebornLayers = [farReb, midReb, hallReb];
    // кулисы: почти чёрная листва только по нижнему краю, ближе камеры
    for (const f of h.fg ?? []) {
      const left = f.corner === 'left';
      const im = this.add.image(left ? -60 : 1980, h.height + 40, f.name).setOrigin(left ? 0 : 1, 1).setScale(f.scale)
        .setScrollFactor(0).setDepth(50).setTint(0x3a3858);
      im.enableFilters(); im.filters!.internal.addBlur(0, 2, 2, 1);
      this.wings.push({ im, base: im.x });
    }

    this.waveMask = this.make.graphics({}, false);
    for (const l of this.rebornLayers) {
      l.enableFilters();
      l.filters!.external.addMask(this.waveMask, false, this.cameras.main);
    }

    // алтарь — живой объект, рисуется кодом
    const a = h.live.find((o) => o.type === 'altar')!;
    this.add.image(a.x, a.y + 4, 'altar').setOrigin(0.5, 1).setDepth(4).setLighting(true);
    // мягкая точка для частиц огня
    this.makeFlameTexture();
    this.altarFlame = this.makeFire(a.x, a.y - 150, 1.0);
    this.altarFire = this.add.graphics().setDepth(5).setBlendMode(Phaser.BlendModes.ADD);
    this.waveRing = this.add.graphics().setDepth(6).setBlendMode(Phaser.BlendModes.ADD);

    this.hero.x = h.spawn.x; this.hero.y = h.spawn.y; this.prev = { x: h.spawn.x, y: h.spawn.y };
    this.makeFlameTexture();
    this.kair = new KairView(this, 10);
    this.heroLight = this.lights.addLight(0, 0, 460, 0xff9a40, 1.6);

    const kb = this.input.keyboard!;
    kb.on('keydown-H', () => this.startAct('hurt', 0.34));
    kb.on('keydown-R', () => this.startAct('rebirth', 0.8));
    for (const n of [0, 1, 2, 3]) kb.on(`keydown-${['ZERO', 'ONE', 'TWO', 'THREE'][n]}`, () => (this.stage = n));

    // HUD
    const hud = this.add.graphics().setScrollFactor(0).setDepth(100);
    for (let i = 0; i < 3; i++) {
      hud.fillStyle(0xffa23a, 1).fillEllipse(60 + i * 46, 60, 22, 46);
      hud.fillStyle(0xfff0b0, 1).fillEllipse(60 + i * 46, 64, 8, 26);
    }
    hud.lineStyle(3, 0xd9a441, 0.9).strokeRect(40, 100, 180, 6);
    this.goal = this.add.text(1880, 48, '◆ Зажги солнечный алтарь', { fontFamily: 'Georgia', fontSize: '34px', color: '#f3e6c4' })
      .setOrigin(1, 0.5).setScrollFactor(0).setDepth(100).setShadow(0, 2, '#000', 6);

    if (q.get('state') === 'reborn') this.setReborn();
    const camX = q.get('cam');
    if (camX) this.hero.x = this.prev.x = Number(camX);
    if (q.get('nohero') === '1') { this.kair.sprite.setVisible(false); this.kair.sprite.setAlpha(0); this.heroLight.setIntensity(0); this.noHero = true; }
    window.__GAME__ = {
      ready: true, lightAltar: () => this.lightAltar(), teleport: (x: number) => { this.hero.x = this.prev.x = x; },
      act: (k: KairAnim, dur: number) => this.startAct(k, dur), attack: () => this.attack(), stage: (n: number) => { this.stage = n; },
      face: (f: number) => { this.face = f; },
      // снимок одного места: герой и камера сразу в точке (для съёмки одинаковых кадров)
      snap: (x: number) => {
        this.hero.x = this.prev.x = x; this.hero.vy = 0; this.prev.y = this.hero.y;
        const cam = this.cameras.main;
        cam.scrollX = Phaser.Math.Clamp(x + this.face * 220 - cam.width / 2, 0, this.hall.width - cam.width);
      },
    } as never;
  }

  // действие героя: удар не меняет скорость бега; стоя — серия из 3 ударов, на бегу — дуга поверх бега
  private attack() {
    const b = this.hero;
    if (this.act && this.act.kind !== 'runattack') return;
    if (!b.onGround && this.inp.isDown('down')) { this.startAct('downstrike', 0.6); return; }
    if (b.onGround && Math.abs(b.vx) < 1) {
      this.combo = this.comboT > 0 ? (this.combo % 3) + 1 : 1;
      this.startAct(`attack${this.combo}` as KairAnim, 10 / 24); // 10 кадров при 24 к/с
      this.kair.slashArc(this.combo);
    } else {
      this.act = { kind: 'runattack', t: 0, dur: 0.18 };
      this.kair.slashArc(1);
    }
    this.comboT = 0.65;
  }

  private startAct(kind: KairAnim, dur: number) {
    this.act = { kind, t: 0, dur }; this.hitDone = false;
    this.kair.play(kind, true);
  }

  private tryAltar() {
    const a = this.hall.live.find((o) => o.type === 'altar')!;
    if (!this.reborn && this.waveR < 0 && Math.abs(this.hero.x - a.x) < 220) this.lightAltar();
  }

  private lightAltar() {
    if (this.reborn || this.waveR >= 0) return;
    const a = this.hall.live.find((o) => o.type === 'altar')!;
    this.waveR = 0;
    this.altarLight = this.lights.addLight(a.x, a.y - 300, 800, 0xffb050, 1.3);
    this.lights.addLight(a.x, a.y - 20, 420, 0xff9a40, 1.3); // тёплая лужа на верхе помоста
    this.altarFlame.start();
    this.lightBraziers();
    this.cameras.main.flash(180, 255, 200, 140);
    this.cameras.main.shake(250, 0.004);
    this.goal.setText('◆ Алтарь зажжён');
    (window.__metrics!.events as unknown[]).push('altar');
  }

  // жаровни загораются вместе с алтарём (тёплое — только от огня)
  private lightBraziers() {
    if (this.braziers.length) return;
    for (const f of this.fireLights) {
      const e = this.makeFire(f.x, f.y + 6, 0.55); e.start(); this.braziers.push(e);
      this.lights.addLight(f.x, f.y + 40, 500, 0xff9a40, 1.5); // тёплая лужа на камне вокруг
    }
  }

  // язык пламени: капля с градиентом (рисуется один раз)
  private makeFlameTexture() {
    if (this.textures.exists('flame')) return;
    const cv = this.textures.createCanvas('flame', 48, 80)!; const c = cv.getContext();
    const g = c.createRadialGradient(24, 58, 2, 24, 50, 30);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.8, 'rgba(255,255,255,0.95)'); g.addColorStop(1, 'rgba(255,255,255,0.55)');
    c.fillStyle = g; c.beginPath(); c.moveTo(24, 2);
    c.bezierCurveTo(40, 30, 46, 50, 40, 66); c.bezierCurveTo(34, 80, 14, 80, 8, 66); c.bezierCurveTo(2, 50, 8, 30, 24, 2); c.fill(); cv.refresh();
  }

  // огонь в чаше: языки пламени + искры + мягкий ореол; тепло реально освещает камень (Lights)
  private makeFire(x: number, y: number, s: number) {
    const glow = this.add.image(x, y - 40 * s, 'softdot').setScale(8 * s, 8 * s).setTint(0xff8a2a).setAlpha(0)
      .setBlendMode(Phaser.BlendModes.ADD).setDepth(4.9);
    const e = this.add.particles(x, y, 'flame', {
      x: { min: -50 * s, max: 50 * s }, speedY: { min: -420 * s, max: -240 * s }, speedX: { min: -25, max: 25 },
      lifespan: { min: 450, max: 800 }, scale: { start: 1.7 * s, end: 0.3 * s }, alpha: { start: 0.85, end: 0 },
      rotate: { min: -12, max: 12 }, color: [0xffb43a, 0xff8a24, 0xff6a1a, 0xc23a12, 0x7a1a08], colorEase: 'sine.in',
      frequency: 18, quantity: 2, emitting: false,
    }).setDepth(5);
    // ядро: светлое, низкое, в нижней трети пламени
    // ядро: неровная приплюснутая капля у края чаши, вливается в низ языков (без круга-«лампочки»)
    const core = this.add.particles(x, y + 10 * s, 'flame', {
      x: { min: -40 * s, max: 40 * s }, speedY: { min: -90 * s, max: -40 * s }, lifespan: { min: 260, max: 420 },
      scaleX: { start: 1.5 * s, end: 0.6 * s }, scaleY: { start: 0.55 * s, end: 0.9 * s }, rotate: { min: -20, max: 20 },
      alpha: { start: 0.45, end: 0 }, color: [0xfff4c8, 0xffe9a0, 0xffb43a], blendMode: 'ADD', frequency: 26, quantity: 1, emitting: false,
    }).setDepth(5.05);
    const sparks = this.add.particles(x, y - 20 * s, 'softdot', {
      x: { min: -40 * s, max: 40 * s }, speedY: { min: -380, max: -200 }, speedX: { min: -60, max: 60 },
      lifespan: 900, scale: { start: 0.22, end: 0 }, alpha: { start: 1, end: 0 }, tint: 0xffc46a,
      blendMode: 'ADD', frequency: 120, emitting: false,
    }).setDepth(5.1);
    const start = e.start.bind(e);
    e.start = (...args: Parameters<typeof e.start>) => { sparks.start(); core.start(); this.tweens.add({ targets: glow, alpha: 0.5, duration: 400 }); return start(...args); };
    return e;
  }

  private setReborn() {
    this.reborn = true; this.waveR = -1;
    for (const l of this.rebornLayers) l.filters!.external.clear();
    for (const l of this.ashLayers) l.setVisible(false);
    this.waveRing.clear();
    const a = this.hall.live.find((o) => o.type === 'altar')!;
    if (!this.altarLight) { this.altarLight = this.lights.addLight(a.x, a.y - 300, 800, 0xffb050, 1.3); this.lights.addLight(a.x, a.y - 20, 420, 0xff9a40, 1.3); }
    this.altarFlame.start();
    this.lightBraziers();
    this.goal.setText('◆ Алтарь зажжён');
  }

  update(_t: number, dtMs: number) {
    this.inp.poll();
    if (this.inp.take('attack')) { this.tryAltar(); this.attack(); }
    if (this.inp.take('throw')) this.startAct('throw', 0.5);
    if (this.inp.take('whirl')) this.startAct('whirl', 1.0);
    if (this.freezeT > 0) { this.freezeT -= dtMs / 1000; this.kair.sprite.anims.pause(); this.draw(1); return; }
    if (this.kair.sprite.anims.isPaused) this.kair.sprite.anims.resume();
    this.acc += Math.min(dtMs / 1000, 0.1);
    const press = { jump: this.inp.take('jump'), dash: this.inp.take('dash'), hook: this.inp.take('hook') };
    while (this.acc >= STEP) {
      this.prev = { x: this.hero.x, y: this.hero.y };
      this.step(STEP, press);
      press.jump = press.dash = press.hook = false;
      this.acc -= STEP;
    }
    this.draw(this.acc / STEP);
  }

  private step(dt: number, press: { jump: boolean; dash: boolean; hook: boolean }) {
    const b = this.hero;
    const a = this.act;
    const locked = !!a && (a.kind === 'hurt' || a.kind === 'rebirth' || a.kind === 'whirl');
    const standingAttack = !!a && a.kind.startsWith('attack') && b.onGround;
    const dir = locked || standingAttack || this.noHero ? 0 : this.inp.dir;
    stepMover(b, { dir, jumpHeld: this.inp.isDown('jump'), jumpPressed: press.jump && !locked, dashPressed: press.dash && !locked,
      hookPressed: press.hook, hookHeld: this.inp.isDown('hook') }, this.mp, this.hall.solids, [], this.hall.width, dt);
    if (b.events.includes('jump')) this.kair.play('jump', true);
    if (a?.kind === 'downstrike') b.vy = Math.max(b.vy, a.t > 0.12 ? 1500 : 0);
    this.face = b.face;
    if (a) {
      a.t += dt;
      // финишер и удар вниз: стоп-кадр + тряска (полноценно — на попадании по врагу, шаг 7)
      if (!this.hitDone && ((a.kind === 'attack3' && a.t > 6.5 / 24) || (a.kind === 'downstrike' && b.onGround && a.t > 0.15))) {
        this.hitDone = true; this.freezeT = 0.06; this.cameras.main.shake(120, 0.0035);
      }
      if (a.kind === 'throw') { const k = a.t / a.dur; this.kair.throwSickle(k < 0.3 || k > 0.86 ? 0 : Math.sin((k - 0.3) / 0.56 * Math.PI), THROW_D); }
      if (a.t >= a.dur || (a.kind === 'downstrike' && b.onGround && a.t > 0.15)) { if (a.kind === 'throw') this.kair.throwSickle(0, 0); this.act = undefined; }
    }
    this.comboT -= dt;
    if (b.y > this.hall.height + 200) { b.x = this.hall.spawn.x; b.y = this.hall.spawn.y; b.vy = 0; } // яма: возврат (перерождение — шаг 7)
    if (this.waveR >= 0) {
      this.waveR += 1500 * dt;
      if (this.waveR > 4200) this.setReborn();
    }
  }

  private draw(alpha: number) {
    const b = this.hero, t = this.time.now / 1000;
    const a = this.hall.live.find((o) => o.type === 'altar')!;
    // волна: маска (мягкий край из колец) + огненная кромка
    if (this.waveR >= 0) {
      const m = this.waveMask; m.clear();
      m.fillStyle(0xffffff, 1).fillCircle(a.x, a.y - 60, this.waveR);
      const r = this.waveRing; r.clear();
      for (let i = 0; i < 4; i++) {
        r.lineStyle(26 - i * 6, i ? 0xffc060 : 0xff7a20, 0.55 - i * 0.1).strokeCircle(a.x, a.y - 60, this.waveR + i * 6);
      }
      for (let i = 0; i < 40; i++) {
        const ang = i * 0.157 + t * 0.7;
        r.fillStyle(0xffd27a, 0.8).fillCircle(a.x + Math.cos(ang) * (this.waveR + Math.sin(i * 7 + t * 9) * 18), a.y - 60 + Math.sin(ang) * (this.waveR + Math.cos(i * 5) * 18), 5);
      }
    }
    const f = this.altarFire; f.clear();
    if (this.reborn || this.waveR >= 0) {
      this.altarLight?.setIntensity(1.25 + Math.sin(t * 11) * 0.15);
      window.__metrics!.flame = this.altarFlame.getAliveParticleCount();
    }
    // Кайр: анимация по состоянию, опора по ступням
    const k = this.kair, act = this.act;
    if (!act || act.kind === 'runattack') {
      const want: KairAnim = b.dashT > 0 ? 'dash' : !b.onGround ? (b.vy < 0 ? 'jump' : 'fall') : Math.abs(b.vx) > 1 ? 'run' : 'idle';
      if (!(want === 'jump' && k.anim === 'jump')) k.play(want);
    }
    k.stage = this.stage;
    const rx = this.prev.x + (b.x - this.prev.x) * alpha, ry = this.prev.y + (b.y - this.prev.y) * alpha;
    if (b.dashT > 0 && k.anim !== 'dash') k.play('dash');
    k.place(rx, ry, this.face);
    k.update(1 / 60, b.vx, b.vy, b.dashT > 0);
    k.ghosts(1 / 60, b.dashT > 0 || (!!act && (act.kind.startsWith('attack') || act.kind === 'downstrike') && act.t > 0.16 && act.t < 0.32));
    // камера: мягкое следование с опережением
    const cam = this.cameras.main;
    cam.scrollX += (rx + this.face * 220 - cam.width / 2 - cam.scrollX) * 0.07;
    cam.scrollY = 0;
    for (const w of this.wings) w.im.x = w.base - ((cam.scrollX * 0.3) % 120);
    k.sprite.setVisible(!this.noHero);
    this.heroLight.setPosition(rx, ry - 100).setIntensity(this.noHero ? 0 : 1.3 + 0.25 * this.stage);
  }
}
