import Phaser from 'phaser';

// Hello-сцена: тёмный зал, три площадки, огонёк-Кайр бегает и прыгает.
// Своя простая кинематика с фиксированным шагом (настоящий контроллер — шаг 6).
type Rect = { x: number; y: number; w: number; h: number };

const STEP = 1 / 60;
const RUN = 650, JUMP_V = 1150, GRAV = 2600;

export class HelloScene extends Phaser.Scene {
  private solids: Rect[] = [];
  private hero = { x: 300, y: 700, vx: 0, vy: 0, w: 60, h: 130, onGround: false };
  private heroGfx!: Phaser.GameObjects.Graphics;
  private glow!: Phaser.GameObjects.Arc;
  private light!: Phaser.GameObjects.Light;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private acc = 0;
  private jumpQueued = false;

  constructor() { super('hello'); }

  create() {
    // 2D-свет Phaser 4: холодный общий свет, тёплый только от огня Кайра
    this.lights.enable().setAmbientColor(0x6a74b8);
    const g = this.add.graphics().setLighting(true);
    // задняя стена: тёмный индиго с мягкими пятнами света
    g.fillGradientStyle(0x1a1c4a, 0x1a1c4a, 0x0d0f2a, 0x0d0f2a, 1);
    g.fillRect(0, 0, 1920, 1080);
    g.fillStyle(0x2b4a8a, 0.25); g.fillEllipse(1300, 380, 700, 900);
    g.fillStyle(0x3ad0d8, 0.08); g.fillEllipse(600, 300, 380, 700);
    // силуэты шестерней и арок вдали
    g.fillStyle(0x14163a, 1); g.fillCircle(1450, 330, 210); g.fillCircle(420, 260, 150);
    g.fillStyle(0x1a1c4a, 1); g.fillCircle(1450, 330, 90);

    this.solids = [
      { x: 0, y: 820, w: 1920, h: 260 },     // пол (нижние ~25%)
      { x: 560, y: 600, w: 360, h: 60 },     // площадка 1
      { x: 1080, y: 450, w: 340, h: 60 },    // площадка 2
      { x: 1500, y: 640, w: 300, h: 60 },    // площадка 3
    ];
    for (const s of this.solids) {
      g.fillStyle(0x3a3f7a, 1); g.fillRoundedRect(s.x, s.y, s.w, s.h, 14);
      g.fillStyle(0xc9d3f2, 1); g.fillRoundedRect(s.x, s.y - 8, s.w, 22, 10); // светлая пепельная шапка
    }
    // кулисы только у краёв
    g.fillStyle(0x05061a, 0.9); g.fillEllipse(-40, 1000, 380, 420); g.fillEllipse(1960, 980, 360, 460);

    this.light = this.lights.addLight(0, 0, 520, 0xff9a40, 2.2);
    this.glow = this.add.circle(0, 0, 140, 0xff8a2a, 0.22).setBlendMode(Phaser.BlendModes.ADD);
    this.heroGfx = this.add.graphics();

    const kb = this.input.keyboard!;
    this.keys = kb.addKeys('LEFT,RIGHT,UP,SPACE,A,D,W') as Record<string, Phaser.Input.Keyboard.Key>;
    kb.on('keydown-SPACE', () => (this.jumpQueued = true));
    kb.on('keydown-UP', () => (this.jumpQueued = true));
    kb.on('keydown-W', () => (this.jumpQueued = true));

    this.add.text(40, 30, 'Ashborn — hello: ← → бег, пробел прыжок', { fontFamily: 'Georgia', fontSize: '32px', color: '#e8ecff' });
    window.__GAME__ = { ready: true };
  }

  update(_t: number, dtMs: number) {
    this.acc += Math.min(dtMs / 1000, 0.25);
    while (this.acc >= STEP) { this.step(STEP); this.acc -= STEP; }
    this.draw();
  }

  private step(dt: number) {
    const h = this.hero;
    const left = this.keys.LEFT.isDown || this.keys.A.isDown;
    const right = this.keys.RIGHT.isDown || this.keys.D.isDown;
    h.vx = (right ? RUN : 0) - (left ? RUN : 0);
    if (this.jumpQueued && h.onGround) { h.vy = -JUMP_V; (window.__metrics!.events as unknown[]).push('jump'); }
    this.jumpQueued = false;
    h.vy += GRAV * dt;
    h.x += h.vx * dt;
    h.x = Phaser.Math.Clamp(h.x, 40, 1880);
    const prevBottom = h.y;
    h.y += h.vy * dt;
    h.onGround = false;
    for (const s of this.solids) {
      const inX = h.x + h.w / 2 > s.x && h.x - h.w / 2 < s.x + s.w;
      if (inX && h.vy >= 0 && prevBottom <= s.y && h.y >= s.y) { h.y = s.y; h.vy = 0; h.onGround = true; }
    }
  }

  private draw() {
    const h = this.hero, g = this.heroGfx, t = this.time.now / 1000;
    g.clear();
    // тело-уголь
    g.fillStyle(0x2a1a22, 1); g.fillRoundedRect(h.x - 22, h.y - 95, 44, 95, 16);
    // голова и огненная грива
    g.fillStyle(0x3a2230, 1); g.fillCircle(h.x, h.y - 112, 26);
    for (let i = 0; i < 5; i++) {
      const fl = Math.sin(t * 9 + i) * 6;
      g.fillStyle(i % 2 ? 0xffb43a : 0xff6a1a, 0.9);
      g.fillTriangle(h.x - 24 + i * 10, h.y - 120, h.x - 18 + i * 10, h.y - 120, h.x - 30 + i * 6 - (h.vx / 60), h.y - 158 - fl);
    }
    g.fillStyle(0xfff0b0, 1); g.fillCircle(h.x + (h.vx < 0 ? -9 : 9), h.y - 114, 5); // глаз
    this.light.setPosition(h.x, h.y - 100);
    this.glow.setPosition(h.x, h.y - 90).setRadius(140 + Math.sin(t * 7) * 8);
  }
}
