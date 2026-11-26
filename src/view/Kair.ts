import Phaser from 'phaser';
import animsJson from '../data/hero_anims.json';
import { Chain } from './Chain';

// Вид Кайра (шаг 5): спрайт-листы от эталона + пламя/крылья частицами + живая цепь + следы ударов.
// Логика движения живёт в сцене/системах; сюда приходят только положение, скорость и состояние.
type Meta = { fw: number; fh: number; ax: number; ay: number; n: number; fps: number; loop: boolean; sheet?: string; start?: number; end?: number; v2?: boolean };
const ANIMS = animsJson as Record<string, Meta>;
// общий масштаб героя в игре: Кайр ~1/7 высоты кадра, как на утверждённых кадрах
export const KAIR_SCALE = 0.82;
export type KairAnim = 'idle' | 'run' | 'jump' | 'fall' | 'dash' | 'attack1' | 'attack2' | 'attack3' | 'downstrike' | 'throw' | 'hurt' | 'rebirth' | 'whirl';

// Точки на теле относительно опоры (ступни), при взгляде вправо, в px игры.
const HAND = { x: 30 * KAIR_SCALE, y: -56 * KAIR_SCALE };
const HEAD = { x: 4 * KAIR_SCALE, y: -128 * KAIR_SCALE };
const BACK = { x: -22 * KAIR_SCALE, y: -72 * KAIR_SCALE };

export class KairView {
  sprite: Phaser.GameObjects.Sprite;
  private cur = '';
  private mane: Phaser.GameObjects.Particles.ParticleEmitter;
  private wings: Phaser.GameObjects.Particles.ParticleEmitter;
  private trail: Phaser.GameObjects.Particles.ParticleEmitter;
  private chain: Chain;
  private slash: Phaser.GameObjects.Graphics;
  private flying?: Phaser.GameObjects.Image;
  private wind = { x: 0, y: 0 };
  private slashes: { t: number; dir: number; kind: number; x: number; y: number; face: number }[] = [];
  stage = 0;          // ступень углей 0..3: тление → пламя → огненные крылья
  face = 1;
  x = 0; y = 0;

  static preload(scene: Phaser.Scene) {
    for (const [k, m] of Object.entries(ANIMS)) if (!m.sheet) scene.load.spritesheet(`kair_${k}`, `assets/hero/${k}.png`, { frameWidth: m.fw, frameHeight: m.fh });
    scene.load.image('sickle', 'assets/hero/reaper.png');
  }

  static has(name: string) { return name in ANIMS; }

  constructor(private scene: Phaser.Scene, depth: number) {
    for (const [k, m] of Object.entries(ANIMS)) {
      if (!scene.anims.exists(`kair_${k}`)) {
        const tex = `kair_${m.sheet ?? k}`;
        const frames = m.sheet ? scene.anims.generateFrameNumbers(tex, { start: m.start, end: m.end }) : scene.anims.generateFrameNumbers(tex);
        scene.anims.create({ key: `kair_${k}`, frames, frameRate: m.fps, repeat: m.loop ? -1 : 0 });
      }
    }
    // крылья и шлейф — позади тела; грива — над головой
    this.wings = scene.add.particles(0, 0, 'flame', {
      x: { min: -14, max: 14 }, y: { min: -16, max: 16 },
      speedX: { onEmit: () => -this.face * (40 + 40 * this.stage) + this.wind.x * 0.2 }, speedY: { min: -60, max: -10 },
      lifespan: { min: 220, max: 420 }, scale: { onEmit: () => 0.25 + 0.18 * this.stage, onUpdate: (_p, _k, t) => (0.25 + 0.18 * this.stage) * (1 - t) },
      alpha: { start: 0.7, end: 0 }, color: [0xffd27a, 0xff9a30, 0xff5a1a], blendMode: 'ADD',
      frequency: 60, quantity: 1,
    }).setDepth(depth - 0.1);
    this.sprite = scene.add.sprite(0, 0, 'kair_run', 0).setDepth(depth).setLighting(false).setScale(KAIR_SCALE);
    this.mane = scene.add.particles(0, 0, 'flame', {
      x: { min: -18, max: 14 }, y: { min: -10, max: 10 },
      speedX: { onEmit: () => -this.face * 50 + this.wind.x }, speedY: { onEmit: () => -90 + this.wind.y },
      lifespan: { min: 200, max: 380 }, rotate: { min: -15, max: 15 },
      scale: { onEmit: () => 0.32 + 0.1 * this.stage, onUpdate: (_p, _k, t) => (0.32 + 0.1 * this.stage) * (1 - t * 0.8) },
      alpha: { start: 0.65, end: 0 }, color: [0xffe9a0, 0xffb43a, 0xff6a1a, 0xc23a12], blendMode: 'ADD',
      frequency: 30, quantity: 1,
    }).setDepth(depth + 0.05);
    this.trail = scene.add.particles(0, 0, 'flame', {
      x: { min: -20, max: 20 }, y: { min: -90, max: -10 }, speedX: { onEmit: () => -this.face * 120 }, speedY: { min: -40, max: 20 },
      lifespan: 300, scale: { start: 0.7, end: 0 }, alpha: { start: 0.8, end: 0 }, color: [0xffd27a, 0xff7a20, 0xc23a12],
      blendMode: 'ADD', frequency: 8, quantity: 2, emitting: false,
    }).setDepth(depth - 0.2);
    this.chain = new Chain(scene, 12, depth + 0.02);
    this.slash = scene.add.graphics().setDepth(depth + 0.1).setBlendMode(Phaser.BlendModes.ADD);
  }

  play(name: KairAnim, restart = false) {
    const n = KairView.has(name) ? name : (KairView.has('idle') && (name === 'hurt' || name === 'rebirth') ? 'idle' : 'run');
    if (n === this.cur && !restart) return;
    this.cur = n;
    this.sprite.play({ key: `kair_${n}`, startFrame: 0 }, !restart);
    if (restart) this.sprite.anims.restart();
  }

  get anim() { return this.cur; }
  get playing() { return this.sprite.anims.isPlaying; }
  get frame() { return this.sprite.anims.currentFrame?.index ?? 0; }

  // остаточный огненный силуэт текущего кадра (рывок, смазы ударов)
  private ghostT = 0;
  ghosts(dt: number, on: boolean) {
    this.ghostT -= dt;
    if (!on || this.ghostT > 0) return;
    this.ghostT = 0.05;
    const s = this.sprite, f = s.frame;
    const g = this.scene.add.image(s.x, s.y, s.texture.key, f.name).setOrigin(s.originX, s.originY).setFlipX(s.flipX)
      .setTint(0xff7a2a).setAlpha(0.28).setScale(KAIR_SCALE).setBlendMode(Phaser.BlendModes.ADD).setDepth(s.depth - 0.05);
    this.scene.tweens.add({ targets: g, alpha: 0, duration: 220, onComplete: () => g.destroy() });
  }

  // опора по ступням: при взгляде влево ось = 1 - ax (кадр отражается вокруг ступней, а не середины)
  place(x: number, y: number, face: number) {
    this.x = x; this.y = y; this.face = face;
    const m = ANIMS[this.cur] ?? ANIMS.run;
    this.sprite.setFlipX(face < 0).setOrigin(face < 0 ? 1 - m.ax : m.ax, m.ay).setPosition(x, y);
  }

  point(p: { x: number; y: number }) { return { x: this.x + this.face * p.x, y: this.y + p.y }; }

  slashArc(kind: number) {
    const h = this.point({ x: 30, y: -70 });
    this.slashes.push({ t: 0, dir: kind === 2 ? -1 : 1, kind, x: h.x, y: h.y, face: this.face });
  }

  // бросок серпа: расстояние 0..1 полёта (0 — в руке)
  throwSickle(k: number, dist: number) {
    this.throwing = k > 0;
    if (k <= 0) { if (!this.hooked) this.flying?.setVisible(false); return; }
    if (!this.flying) this.flying = this.scene.add.image(0, 0, 'sickle').setDepth(this.sprite.depth + 0.03).setScale(KAIR_SCALE);
    const h = this.point(HAND);
    this.flying.setVisible(true).setPosition(h.x + this.face * dist * k, h.y - 8).setFlipX(this.face < 0)
      .setRotation(this.scene.time.now / 1000 * 18 * this.face);
  }

  // цепь-крюк: серп висит в кольце, цепь от руки к кольцу
  private hooked?: { x: number; y: number };
  hook(r?: { x: number; y: number }) {
    this.hooked = r;
    if (r) {
      if (!this.flying) this.flying = this.scene.add.image(0, 0, 'sickle').setDepth(this.sprite.depth + 0.03).setScale(KAIR_SCALE);
      this.flying.setVisible(true).setPosition(r.x, r.y - 20).setRotation(0).setFlipX(this.face < 0);
    } else if (this.flying && !this.throwing) this.flying.setVisible(false);
  }
  private throwing = false;

  update(dt: number, vx: number, vy: number, dashing: boolean) {
    const t = this.scene.time.now / 1000;
    // пламя гнётся от бега и выпрямляется в прыжке
    this.wind.x = -vx * 0.35; this.wind.y = vy > 0 ? -vy * 0.15 : 40;
    const head = this.point(HEAD), back = this.point(BACK);
    this.mane.setPosition(head.x - this.face * 10, head.y);
    this.mane.frequency = 34 - this.stage * 8;
    this.wings.setPosition(back.x, back.y);
    this.wings.frequency = this.stage >= 3 ? 12 : this.stage >= 2 ? 30 : 70;
    this.trail.setPosition(this.x, this.y);
    if (dashing && !this.trail.emitting) this.trail.start(); else if (!dashing && this.trail.emitting) this.trail.stop();
    // цепь: в покое — висящая петля от руки к навершию; при броске — от руки к летящему серпу
    const hand = this.point(HAND);
    this.chain.heat = 0.65 + 0.12 * this.stage;
    if (this.flying?.visible) {
      const d = Math.hypot(this.flying.x - hand.x, this.flying.y - hand.y);
      this.chain.step(dt, hand.x, hand.y + 4, this.flying.x - this.face * 8, this.flying.y + 6, d * 1.04 + 4);
    } else {
      const pommel = this.point({ x: HAND.x - 10, y: HAND.y + 14 });
      this.chain.step(dt, hand.x, hand.y + 6, pommel.x, pommel.y, 46);
    }
    this.chain.setVisible(!!this.flying?.visible || !(ANIMS[this.cur]?.v2 || ANIMS[this.cur]?.sheet));
    this.chain.draw(t);
    // дуги ударов: огненный полумесяц, гаснет за 0.16 с
    const g = this.slash; g.clear();
    this.slashes = this.slashes.filter((s) => (s.t += dt) < 0.16);
    for (const s of this.slashes) {
      const k = s.t / 0.16, r = s.kind === 3 ? 120 : 95;
      const a0 = s.face > 0 ? -1.2 * s.dir : Math.PI + 1.2 * s.dir, a1 = s.face > 0 ? 1.0 * s.dir : Math.PI - 1.0 * s.dir;
      for (let i = 0; i < 4; i++) {
        g.lineStyle(16 - i * 4, [0xc23a12, 0xff6a1a, 0xffa030, 0xffd27a][i], (0.55 - i * 0.08) * (1 - k));
        g.beginPath(); g.arc(s.x, s.y, r - i * 6, Math.min(a0, a1), Math.max(a0, a1), false); g.strokePath();
      }
    }
  }
}
