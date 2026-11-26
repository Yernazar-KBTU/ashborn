import Phaser from 'phaser';

// Цепь Жар-серпа: верле-верёвка из звеньев с провисанием и раскалом, концы закреплены.
type P = { x: number; y: number; px: number; py: number };

export class Chain {
  private pts: P[] = [];
  private g: Phaser.GameObjects.Graphics;
  private glow: Phaser.GameObjects.Graphics;
  heat = 0.6; // 0..1: раскал (растёт с углями)

  constructor(scene: Phaser.Scene, private n: number, depth: number) {
    this.glow = scene.add.graphics().setDepth(depth - 0.01).setBlendMode(Phaser.BlendModes.ADD);
    this.g = scene.add.graphics().setDepth(depth);
    for (let i = 0; i < n; i++) this.pts.push({ x: 0, y: 0, px: 0, py: 0 });
  }

  reset(x: number, y: number) { for (const p of this.pts) { p.x = p.px = x; p.y = p.py = y; } }

  // a, b — закреплённые концы; len — длина цепи
  step(dt: number, ax: number, ay: number, bx: number, by: number, len: number) {
    const seg = len / (this.n - 1), g = 1800 * dt * dt;
    for (const p of this.pts) {
      const vx = (p.x - p.px) * 0.96, vy = (p.y - p.py) * 0.96;
      p.px = p.x; p.py = p.y; p.x += vx; p.y += vy + g;
    }
    const first = this.pts[0], last = this.pts[this.n - 1];
    for (let k = 0; k < 8; k++) {
      first.x = ax; first.y = ay; last.x = bx; last.y = by;
      for (let i = 0; i < this.n - 1; i++) {
        const p = this.pts[i], q = this.pts[i + 1];
        const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1e-3;
        const diff = (d - seg) / d * 0.5;
        const pin0 = i === 0, pin1 = i + 1 === this.n - 1;
        if (!pin0) { p.x += dx * diff * (pin1 ? 2 : 1); p.y += dy * diff * (pin1 ? 2 : 1); }
        if (!pin1) { q.x -= dx * diff * (pin0 ? 2 : 1); q.y -= dy * diff * (pin0 ? 2 : 1); }
      }
    }
    first.x = ax; first.y = ay; last.x = bx; last.y = by;
  }

  draw(t: number) {
    const g = this.g, gl = this.glow; g.clear(); gl.clear();
    const hot = Phaser.Display.Color.Interpolate.ColorWithColor(
      Phaser.Display.Color.ValueToColor(0x6a2a18), Phaser.Display.Color.ValueToColor(0xffa040), 100, Math.round(this.heat * 100));
    const col = Phaser.Display.Color.GetColor(hot.r, hot.g, hot.b);
    for (let i = 0; i < this.n - 1; i++) {
      const p = this.pts[i], q = this.pts[i + 1];
      const mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2;
      const ang = Math.atan2(q.y - p.y, q.x - p.x);
      const len = Math.max(6, Math.hypot(q.x - p.x, q.y - p.y) * 1.15);
      const flick = 0.75 + 0.25 * Math.sin(t * 9 + i * 1.3);
      gl.fillStyle(0xff7a20, 0.16 * this.heat * flick).fillCircle(mx, my, 9);
      // звено: овальное кольцо вдоль цепи; через одно — ребром (узкое); раскалённая середина и тёмный край
      const side = i % 2 === 1;
      const ca = Math.cos(ang), sa = Math.sin(ang), rx = len * 0.55, ry = side ? 2.2 : 5.5;
      const pts: Phaser.Math.Vector2[] = [];
      for (let k = 0; k <= 12; k++) {
        const u = (k / 12) * Math.PI * 2, ex = Math.cos(u) * rx, ey = Math.sin(u) * ry;
        pts.push(new Phaser.Math.Vector2(mx + ex * ca - ey * sa, my + ex * sa + ey * ca));
      }
      g.lineStyle(4.5, 0x2a120c, 1).strokePoints(pts, true);
      g.lineStyle(2.2, col, 1).strokePoints(pts, true);
    }
  }

  setVisible(v: boolean) { this.g.setVisible(v); this.glow.setVisible(v); }
}
