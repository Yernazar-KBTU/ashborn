// Данные зала и столкновения: чистая логика без Phaser.
export type Solid = { id: string; kind: string; x: number; y: number; w: number; h: number; oneWay?: boolean };
export type HallData = {
  id: string; name: string; zone: string; width: number; height: number; farParallax: number; air: string;
  spawn: { x: number; y: number };
  solids: Solid[];
  live: Live[];
  next?: string | null; zoneName?: string; far?: string; farTint?: string; arena?: boolean;
  rings?: { x: number; y: number }[];
  props?: { name: string; x: number; y: number; scale: number; flip?: boolean; glow?: 'cold' | 'fire'; decor?: boolean }[];
  mid?: { name: string; x: number; y: number; scale: number; flip?: boolean }[];
  midParallax?: number;
  fg?: { name: string; corner: 'left' | 'right'; scale: number }[];
  fgParallax?: number;
  pits?: number[][];
};

export type Live = { type: string; id?: string; x: number; y: number; w?: number; top?: number; len?: number; period?: number; phase?: number; to?: string; side?: string; cutscene?: string; ability?: string };

export type Body = { x: number; y: number; vx: number; vy: number; w: number; h: number; onGround: boolean };

// x — центр, y — ступни. Шаг по X, потом по Y; односторонние площадки держат только сверху.
export function moveBody(b: Body, solids: Solid[], dt: number, worldW: number) {
  b.x += b.vx * dt;
  for (const s of solids) {
    if (s.oneWay) continue;
    const top = b.y - b.h, bottom = b.y;
    if (bottom <= s.y + 1 || top >= s.y + s.h) continue;
    const l = b.x - b.w / 2, r = b.x + b.w / 2;
    if (r > s.x && l < s.x + s.w) {
      if (b.vx > 0) b.x = s.x - b.w / 2; else if (b.vx < 0) b.x = s.x + s.w + b.w / 2;
    }
  }
  b.x = Math.max(b.w / 2, Math.min(worldW - b.w / 2, b.x));
  const prev = b.y;
  b.y += b.vy * dt;
  b.onGround = false;
  for (const s of solids) {
    const l = b.x - b.w / 2, r = b.x + b.w / 2;
    if (r <= s.x || l >= s.x + s.w) continue;
    if (b.vy >= 0 && prev <= s.y + 0.5 && b.y >= s.y) { b.y = s.y; b.vy = 0; b.onGround = true; continue; }
    if (!s.oneWay && b.vy < 0 && b.y - b.h < s.y + s.h && prev - b.h >= s.y + s.h - 0.5) { b.y = s.y + s.h + b.h; b.vy = 0; }
  }
}
