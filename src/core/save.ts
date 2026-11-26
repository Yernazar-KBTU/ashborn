// Состояние прохождения и сохранение (алтарь = точка возврата). localStorage в try/catch.
export type Run = {
  hall: string; altar?: { hall: string; x: number; y: number };
  lit: string[]; secrets: string[]; killed: string[]; abilities: string[]; lines: string[];
  hp: number; embers: number; deaths: number; time: number; started: number; bossDone: boolean;
};
const KEY = 'ashborn.save.v1';

export const newRun = (): Run => ({ hall: 'r1', lit: [], secrets: [], killed: [], abilities: [], lines: [], hp: 3, embers: 0, deaths: 0, time: 0, started: Date.now(), bossDone: false });

export function loadRun(): Run | undefined {
  try { const s = localStorage.getItem(KEY); return s ? { ...newRun(), ...JSON.parse(s) } : undefined; } catch { return undefined; }
}
export function saveRun(r: Run) { try { localStorage.setItem(KEY, JSON.stringify(r)); } catch { /* приватный режим */ } }
export function clearRun() { try { localStorage.removeItem(KEY); } catch { /* */ } }

// текущий забег живёт в памяти, на диск — на алтарях и порогах залов
let cur: Run = newRun();
export const run = () => cur;
export const setRun = (r: Run) => { cur = r; };
