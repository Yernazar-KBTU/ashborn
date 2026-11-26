import Phaser from 'phaser';
import anims from '../data/enemy_anims.json';
import type { Enemy } from '../systems/enemies';

// Вид врага: лист 12 кадров (ряд 1 — движение 0–5, ряд 2 — замах 6–7, удар 8–9, окно 10–11) или временный силуэт.
type Meta = { fw: number; fh: number; ax: number; ay: number; n: number; fps: number };
const A = anims as Record<string, Meta>;
const SCALE: Record<string, number> = { crawler: 0.62, shade: 0.6, guard: 0.7, chirik: 0.42, morn: 0.95 };

export class EnemyView {
  obj: Phaser.GameObjects.Sprite | Phaser.GameObjects.Graphics;
  private eyes?: Phaser.GameObjects.Graphics;
  private cur = '';

  static preload(scene: Phaser.Scene) {
    for (const [k, m] of Object.entries(A)) scene.load.spritesheet(`en_${k}`, `assets/enemies/${k}.png`, { frameWidth: m.fw, frameHeight: m.fh });
  }

  static anims(scene: Phaser.Scene) {
    for (const [k, m] of Object.entries(A)) {
      const mk = (name: string, s: number, e: number, rep: number, fps = m.fps) => {
        if (!scene.anims.exists(`en_${k}_${name}`)) scene.anims.create({ key: `en_${k}_${name}`, frames: scene.anims.generateFrameNumbers(`en_${k}`, { start: s, end: e }), frameRate: fps, repeat: rep });
      };
      mk('move', 0, 5, -1); mk('windup', 6, 7, 0, 4); mk('strike', 8, 9, 0, 10); mk('window', 10, 11, 0, 3);
    }
  }

  constructor(private scene: Phaser.Scene, private e: Enemy, depth: number) {
    if (A[e.kind]) {
      const m = A[e.kind];
      this.obj = scene.add.sprite(e.x, e.y, `en_${e.kind}`, 0).setOrigin(m.ax, m.ay).setScale(SCALE[e.kind]).setDepth(depth).setLighting(true);
    } else {
      this.obj = scene.add.graphics().setDepth(depth);
    }
    this.eyes = scene.add.graphics().setDepth(depth + 0.01).setBlendMode(Phaser.BlendModes.ADD);
  }

  update(t: number) {
    const e = this.e, o = this.obj;
    if (!e.alive) { o.setVisible(false); this.eyes?.clear(); return; }
    const wind = e.st === 'windup', stun = e.st === 'stun';
    if (o instanceof Phaser.GameObjects.Sprite) {
      const m = A[e.kind];
      const ay = e.kind === 'shade' ? 0.5 : m.ay; // летающая тень: опора в центре тела
      o.setPosition(e.x, e.y).setFlipX(e.face > 0).setOrigin(e.face > 0 ? 1 - m.ax : m.ax, ay);
      const want = e.st === 'windup' ? 'windup' : e.st === 'strike' ? 'strike' : e.st === 'window' || stun ? 'window' : 'move';
      if (want !== this.cur) { this.cur = want; o.play(`en_${e.kind}_${want}`); }
      o.setTint(e.hurtT > 0 ? 0xffffff : wind ? 0xffd0a0 : stun ? 0x9aa0c8 : 0xffffff);
      if (e.hurtT > 0) o.setTintMode(Phaser.TintModes.FILL); else o.setTintMode(Phaser.TintModes.MULTIPLY);
      o.setScale(SCALE[e.kind] * (wind ? 1 + Math.sin(t * 30) * 0.03 : 1));
    } else {
      // временный силуэт (пока лист не нарисован)
      const g = o; g.clear();
      const c = e.hurtT > 0 ? 0xffffff : 0x6e6683;
      if (e.kind === 'crawler') { g.fillStyle(c, 1).fillEllipse(e.x, e.y - 34, 96, 68); g.fillStyle(0xb8b0cc, 1).fillEllipse(e.x - 10, e.y - 52, 60, 30); }
      if (e.kind === 'shade') { g.fillStyle(0x2a1d4a, 1).fillEllipse(e.x, e.y, 70, 50); g.fillTriangle(e.x - 30, e.y, e.x - 90, e.y - 30 - Math.sin(t * 12) * 20, e.x - 40, e.y + 20); g.fillTriangle(e.x + 30, e.y, e.x + 90, e.y - 30 - Math.sin(t * 12) * 20, e.x + 40, e.y + 20); }
      if (e.kind === 'guard') { g.fillStyle(0x3a2d5e, 1).fillRoundedRect(e.x - 50, e.y - 160, 100, 160, 20); g.fillStyle(0x5a4a8a, 1).fillEllipse(e.x + e.face * 55, e.y - 80, 40, 120); }
    }
    // глаза-угли: на замахе вспыхивают (предупреждение)
    const eg = this.eyes!; eg.clear();
    const ey = e.kind === 'guard' ? e.y - 130 : e.kind === 'shade' ? e.y - 5 : e.y - 45;
    const a = wind ? 0.9 + Math.sin(t * 40) * 0.1 : stun ? 0.2 : 0.5;
    eg.fillStyle(0xffb43a, a * 0.35).fillCircle(e.x + e.face * 14, ey, wind ? 26 : 14);
    if (stun) for (let i = 0; i < 3; i++) eg.fillStyle(0xfff0b0, 0.8).fillCircle(e.x + Math.cos(t * 5 + i * 2.1) * 30, ey - 50 + Math.sin(t * 5 + i * 2.1) * 8, 4);
  }

  // гибель: раскол собственного спрайта на осколки от точки удара
  shatter(fromX: number, fromY: number) {
    const o = this.obj;
    if (o instanceof Phaser.GameObjects.Sprite) {
      const f = o.frame, cols = 4, rows = 3, w = f.width / cols, h = f.height / rows;
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
        const sh = this.scene.add.image(0, 0, o.texture.key, f.name).setOrigin(0).setScale(o.scaleX, o.scaleY).setFlipX(o.flipX)
          .setCrop(i * w, j * h, w, h).setDepth(o.depth).setTint(0xffc8a0);
        const b = o.getTopLeft(); sh.setPosition(b.x!, b.y!);
        const cx = b.x! + (i + 0.5) * w * o.scaleX, cy = b.y! + (j + 0.5) * h * o.scaleY;
        const ang = Math.atan2(cy - fromY, cx - fromX), sp = 250 + Math.random() * 300;
        this.scene.tweens.add({ targets: sh, x: sh.x + Math.cos(ang) * sp, y: sh.y + Math.sin(ang) * sp - 80, angle: (Math.random() - 0.5) * 360, alpha: 0, duration: 650, ease: 'Cubic.out', onComplete: () => sh.destroy() });
      }
    }
    o.setVisible(false);
  }

  destroy() { this.obj.destroy(); this.eyes?.destroy(); }
}
