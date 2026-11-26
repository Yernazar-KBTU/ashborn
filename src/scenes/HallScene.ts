import Phaser from 'phaser';
import r1 from '../data/halls/r1.json';
import { type Body, type HallData, moveBody } from '../systems/hall';

// Зал одной картиной (шаг 3): даль + картина пепла, под ней ожившая; волна возрождения по маске.
const STEP = 1 / 60;
const RUN = 650, JUMP_V = 1250, GRAV = 2700;

export class HallScene extends Phaser.Scene {
  private hall = r1 as HallData;
  private hero: Body = { x: 0, y: 0, vx: 0, vy: 0, w: 56, h: 150, onGround: false };
  private face = 1;
  private heroGfx!: Phaser.GameObjects.Graphics;
  private heroLight!: Phaser.GameObjects.Light;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private acc = 0;
  private jumpQueued = false;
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

  constructor() { super('hall'); }

  preload() {
    const id = this.hall.id;
    for (const s of ['ash', 'reborn']) {
      this.load.image(`${id}_${s}`, `assets/halls/${id}/${s}.webp`);
      this.load.image(`${id}_far_${s}`, `assets/halls/${id}/far_${s}.webp`);
    }
    this.load.image('altar', 'assets/props/altar.webp');
    for (const p of this.hall.props ?? []) for (const st of ['ash', 'reborn']) this.load.image(`${p.name}_${st}`, `assets/props/${p.name}_${st}.webp`);
    for (const m of this.hall.mid ?? []) for (const st of ['ash', 'reborn']) this.load.image(`${m.name}_${st}`, `assets/landmarks/${m.name}_${st}.webp`);
    for (const f of this.hall.fg ?? []) this.load.image(f.name, `assets/landmarks/${f.name}.webp`);
  }

  create() {
    const h = this.hall, id = h.id;
    const q = new URLSearchParams(location.search);
    this.cameras.main.setBackgroundColor(h.air);
    this.cameras.main.setBounds(0, 0, h.width, h.height);
    this.lights.enable().setAmbientColor(0xb4bce0);
    // тёмные края кадра (кулисы светом): углы темнее центра, как в концептах
    if (!this.textures.exists('vignette')) {
      const cv = this.textures.createCanvas('vignette', 960, 540)!;
      const ctx = cv.getContext();
      const g = ctx.createRadialGradient(480, 250, 160, 480, 270, 620);
      g.addColorStop(0, 'rgba(5,6,26,0)'); g.addColorStop(0.55, 'rgba(5,6,26,0.12)'); g.addColorStop(1, 'rgba(5,6,26,0.62)');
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
      pitG.fillGradientStyle(0x05061a, 0x05061a, 0x05061a, 0x05061a, 0, 0, 0.97, 0.97);
      pitG.fillRect(x0, 780, x1 - x0, h.height - 780);
    }
    // игровой план: картина зала + живые предметы
    const hallAsh = this.add.container(0, 0).setDepth(2);
    const hallReb = this.add.container(0, 0).setDepth(3);
    hallAsh.add(this.add.image(0, 0, `${id}_ash`).setOrigin(0).setLighting(true));
    hallReb.add(this.add.image(0, 0, `${id}_reborn`).setOrigin(0).setLighting(true));
    for (const p of h.props ?? []) {
      for (const [st, c] of [['ash', hallAsh], ['reborn', hallReb]] as const) {
        c.add(this.add.image(p.x, p.y, `${p.name}_${st}`).setOrigin(0.5, 1).setScale(p.scale).setFlipX(!!p.flip).setLighting(true));
      }
      if (p.glow === 'cold') this.lights.addLight(p.x, p.y - 80, 260, 0x7fe3e8, 1.1);
      if (p.glow === 'fire') this.fireLights.push({ x: p.x, y: p.y - 140 * p.scale });
    }
    // порядок: пепел снизу, ожившие слои поверх и видны только внутри маски волны
    this.ashLayers = [farAsh, midAsh, hallAsh];
    this.rebornLayers = [farReb, midReb, hallReb];
    // кулисы: почти чёрная листва только по нижнему краю, ближе камеры
    const fp = h.fgParallax ?? 1.3;
    for (const f of h.fg ?? []) {
      const im = this.add.image(f.x, h.height + 30, f.name).setOrigin(0.5, 1).setScale(f.scale).setFlipX(!!f.flip)
        .setScrollFactor(fp).setDepth(50).setTint(0x3a3858);
      im.enableFilters(); im.filters!.internal.addBlur(0, 2, 2, 1);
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
    const dot = this.make.graphics({}, false);
    for (let i = 16; i > 0; i--) dot.fillStyle(0xffffff, 0.06 + (16 - i) * 0.012).fillCircle(16, 16, i);
    dot.generateTexture('softdot', 32, 32);
    this.altarFlame = this.add.particles(a.x, a.y - 160, 'softdot', {
      x: { min: -60, max: 60 }, speedY: { min: -320, max: -160 }, speedX: { min: -30, max: 30 },
      lifespan: { min: 450, max: 850 }, scale: { start: 1.5, end: 0.15 }, alpha: { start: 0.55, end: 0 },
      color: [0xfff0b0, 0xffb43a, 0xff6a1a, 0x9a2a10], blendMode: 'ADD', frequency: 16, quantity: 2, emitting: false,
    }).setDepth(5);
    this.altarFire = this.add.graphics().setDepth(5).setBlendMode(Phaser.BlendModes.ADD);
    this.waveRing = this.add.graphics().setDepth(6).setBlendMode(Phaser.BlendModes.ADD);

    this.hero.x = h.spawn.x; this.hero.y = h.spawn.y;
    this.heroGfx = this.add.graphics().setDepth(10);
    this.heroLight = this.lights.addLight(0, 0, 460, 0xff9a40, 1.6);

    const kb = this.input.keyboard!;
    this.keys = kb.addKeys('LEFT,RIGHT,A,D,X,J') as Record<string, Phaser.Input.Keyboard.Key>;
    for (const k of ['SPACE', 'UP', 'W', 'Z', 'K']) kb.on(`keydown-${k}`, () => (this.jumpQueued = true));
    kb.on('keydown-X', () => this.tryAltar());
    kb.on('keydown-J', () => this.tryAltar());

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
    if (camX) this.hero.x = Number(camX);
    if (q.get('nohero') === '1') { this.heroGfx.setVisible(false); this.heroLight.setIntensity(0); this.noHero = true; }
    window.__GAME__ = {
      ready: true, lightAltar: () => this.lightAltar(), teleport: (x: number) => { this.hero.x = x; },
      // снимок одного места: герой и камера сразу в точке (для съёмки одинаковых кадров)
      snap: (x: number) => {
        this.hero.x = x; this.hero.vy = 0;
        const cam = this.cameras.main;
        cam.scrollX = Phaser.Math.Clamp(x + this.face * 220 - cam.width / 2, 0, this.hall.width - cam.width);
      },
    } as never;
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
      this.braziers.push(this.add.particles(f.x, f.y, 'softdot', {
        x: { min: -30, max: 30 }, speedY: { min: -220, max: -110 }, speedX: { min: -20, max: 20 },
        lifespan: { min: 350, max: 650 }, scale: { start: 1.1, end: 0.1 }, alpha: { start: 0.55, end: 0 },
        color: [0xfff0b0, 0xffb43a, 0xff6a1a, 0x9a2a10], blendMode: 'ADD', frequency: 22, quantity: 2,
      }).setDepth(5));
      this.lights.addLight(f.x, f.y - 60, 420, 0xff9a40, 1.1);
    }
  }

  private setReborn() {
    this.reborn = true; this.waveR = -1;
    for (const l of this.rebornLayers) l.filters!.external.clear();
    for (const l of this.ashLayers) l.setVisible(false);
    this.waveRing.clear();
    const a = this.hall.live.find((o) => o.type === 'altar')!;
    if (!this.altarLight) this.altarLight = this.lights.addLight(a.x, a.y - 300, 800, 0xffb050, 1.3);
    this.altarFlame.start();
    this.lightBraziers();
    this.goal.setText('◆ Алтарь зажжён');
  }

  update(_t: number, dtMs: number) {
    this.acc += Math.min(dtMs / 1000, 0.25);
    while (this.acc >= STEP) { this.step(STEP); this.acc -= STEP; }
    this.draw();
  }

  private step(dt: number) {
    const b = this.hero;
    const left = this.keys.LEFT.isDown || this.keys.A.isDown;
    const right = this.keys.RIGHT.isDown || this.keys.D.isDown;
    b.vx = (right ? RUN : 0) - (left ? RUN : 0);
    if (b.vx) this.face = Math.sign(b.vx);
    if (this.noHero) { b.vx = 0; }
    if (this.jumpQueued && b.onGround) b.vy = -JUMP_V;
    this.jumpQueued = false;
    b.vy = Math.min(b.vy + GRAV * dt, 1800);
    moveBody(b, this.hall.solids, dt, this.hall.width);
    if (b.y > this.hall.height + 200) { b.x = this.hall.spawn.x; b.y = this.hall.spawn.y; b.vy = 0; } // яма: возврат (перерождение — шаг 7)
    if (this.waveR >= 0) {
      this.waveR += 1500 * dt;
      if (this.waveR > 4200) this.setReborn();
    }
    // камера: мягкое следование с опережением
    const cam = this.cameras.main;
    const tx = b.x + this.face * 220 - cam.width / 2;
    cam.scrollX += (tx - cam.scrollX) * Math.min(1, dt * 4);
    cam.scrollY = 0;
  }

  private draw() {
    const b = this.hero, g = this.heroGfx, t = this.time.now / 1000;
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
    // Кайр-заглушка (эталон и анимации — шаг 5)
    g.clear();
    const x = b.x, y = b.y, s = this.face;
    g.fillStyle(0x24161e, 1).fillRoundedRect(x - 20, y - 96, 40, 96, 14);
    g.fillStyle(0xc0302a, 1).fillRect(x - 22, y - 100, 44, 12);
    g.fillStyle(0x2e1a24, 1).fillCircle(x, y - 118, 28);
    for (let i = 0; i < 6; i++) {
      const fl = Math.sin(t * 9 + i) * 7;
      g.fillStyle(i % 2 ? 0xffb43a : 0xff6a1a, 0.95);
      g.fillTriangle(x - 26 + i * 10, y - 126, x - 18 + i * 10, y - 128, x - s * 30 - (b.vx / 40) + i * 4, y - 168 - fl);
    }
    g.fillStyle(0xfff0b0, 1).fillCircle(x + s * 11, y - 120, 5);
    this.heroLight.setPosition(x, y - 100);
  }
}
