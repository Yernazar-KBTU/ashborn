import type { HallData } from '../../systems/hall';
const mods = import.meta.glob('./*.json', { eager: true, import: 'default' }) as Record<string, HallData>;
export const HALLS: Record<string, HallData> = {};
for (const [p, h] of Object.entries(mods)) if (!p.includes('far_')) HALLS[h.id] = h;
export const ORDER = ['r1', 'r2', 'r3', 'r4', 'r5', 't1', 't2', 't3', 't4'];
export const prevOf = (id: string) => ORDER[ORDER.indexOf(id) - 1];
