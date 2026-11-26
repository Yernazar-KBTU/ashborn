// Панель чисел рядом с игрой (шаг 6): все числа сразу, «было / стало», сохранение в данные.
import base from '../data/movement.json';
import type { MoveParams } from '../systems/mover';
import { trialDash, trialJump } from '../systems/mover';

type Def = { k: keyof MoveParams; label: string; min: number; max: number; step: number; unit: string };
const DEFS: Def[] = [
  { k: 'runSpeed', label: 'Скорость бега', min: 300, max: 1100, step: 10, unit: 'px/с' },
  { k: 'jumpHeight', label: 'Высота прыжка', min: 120, max: 520, step: 5, unit: 'px' },
  { k: 'timeToApex', label: 'Время до верха', min: 0.2, max: 0.6, step: 0.01, unit: 'с' },
  { k: 'fallGravityMul', label: 'Тяжесть падения', min: 1, max: 3, step: 0.05, unit: '×' },
  { k: 'jumpCutMul', label: 'Обрез прыжка (отпустил)', min: 0.1, max: 1, step: 0.05, unit: '×' },
  { k: 'maxFall', label: 'Макс. скорость падения', min: 900, max: 3000, step: 50, unit: 'px/с' },
  { k: 'coyote', label: 'Койот-время', min: 0, max: 0.25, step: 0.01, unit: 'с' },
  { k: 'jumpBuffer', label: 'Буфер прыжка', min: 0, max: 0.25, step: 0.01, unit: 'с' },
  { k: 'dashDistance', label: 'Рывок: дальность', min: 150, max: 700, step: 10, unit: 'px' },
  { k: 'dashTime', label: 'Рывок: время', min: 0.08, max: 0.4, step: 0.01, unit: 'с' },
  { k: 'dashCooldown', label: 'Рывок: перезарядка', min: 0, max: 1, step: 0.05, unit: 'с' },
  { k: 'dashBuffer', label: 'Буфер рывка', min: 0, max: 0.25, step: 0.01, unit: 'с' },
  { k: 'ledgeAssist', label: 'Подсадка на уступ', min: 0, max: 40, step: 1, unit: 'px' },
  { k: 'chainLength', label: 'Цепь: длина', min: 200, max: 700, step: 10, unit: 'px' },
  { k: 'chainPullSpeed', label: 'Цепь: подтягивание', min: 300, max: 2500, step: 50, unit: 'px/с' },
  { k: 'swingGravity', label: 'Цепь: раскачка (тяжесть)', min: 1000, max: 4500, step: 50, unit: 'px/с²' },
  { k: 'swingDamping', label: 'Цепь: затухание', min: 0.98, max: 1, step: 0.001, unit: '' },
];
const LS = 'ashborn.move.v1';
const HERO = 150;

export function loadParams(): MoveParams {
  const p = { ...(base as MoveParams) };
  try { Object.assign(p, JSON.parse(localStorage.getItem(LS) || '{}')); } catch { /* приватный режим */ }
  return p;
}

export function buildPanel(p: MoveParams, onChange: () => void) {
  const was = base as MoveParams;
  const el = document.createElement('div');
  el.id = 'panel';
  el.innerHTML = `<style>
  #panel{position:fixed;right:0;top:0;bottom:0;width:400px;overflow:auto;background:#10122e;color:#e8ecff;font:14px/1.3 Georgia,serif;padding:12px 14px;box-sizing:border-box;border-left:1px solid #2b2f66}
  #panel h3{margin:4px 0 8px;font-size:17px;color:#ffc46a}#panel .row{margin:7px 0}#panel .lab{display:flex;justify-content:space-between}
  #panel input[type=range]{width:100%}#panel .was{color:#8c93c8;font-size:12px}#panel .chg{color:#ffb43a}
  #panel button{background:#2b2f66;color:#fff;border:1px solid #4a50a0;border-radius:6px;padding:7px 10px;margin:4px 4px 4px 0;cursor:pointer;font:inherit}
  #panel button.main{background:#c2581a;border-color:#ff8a3a}#panel .res{background:#181b44;border-radius:8px;padding:8px 10px;margin-bottom:8px}
  #panel .res b{color:#ffc46a}#panel .keys{color:#a9b0e0;font-size:12px;margin-top:10px}</style>
  <h3>Что получается</h3><div class="res" id="res"></div><div class="res" id="live"></div>
  <button class="main" id="save">Сохранить мои числа</button><button id="reset">Вернуть «было»</button><div id="msg" class="was"></div>
  <h3>Числа</h3><div id="rows"></div>
  <div class="keys">← → бег · пробел прыжок (держи — выше) · Shift рывок · C цепь за кольцо (держи), пробел — спрыгнуть · R — в начало · геймпад: A, RB, LB</div>`;
  document.body.appendChild(el);
  const rows = el.querySelector('#rows')!;
  const fmt = (v: number, d: Def) => (d.step < 0.01 ? v.toFixed(3) : d.step < 1 ? v.toFixed(2) : String(Math.round(v)));
  for (const d of DEFS) {
    const r = document.createElement('div'); r.className = 'row';
    r.innerHTML = `<div class="lab"><span>${d.label}</span><span><input type="number" step="${d.step}" style="width:72px"> ${d.unit}</span></div>
      <input type="range" min="${d.min}" max="${d.max}" step="${d.step}"><div class="was">было: ${fmt(was[d.k], d)} ${d.unit} <span class="chg"></span></div>`;
    const [num, rng] = r.querySelectorAll('input'); const chg = r.querySelector('.chg')!;
    const set = (v: number) => { p[d.k] = v; num.value = fmt(v, d); rng.value = String(v); chg.textContent = v !== was[d.k] ? `→ стало: ${fmt(v, d)}` : '';
      try { localStorage.setItem(LS, JSON.stringify(p)); } catch { /* */ } update(); onChange(); };
    rng.addEventListener('input', () => set(Number(rng.value))); num.addEventListener('change', () => set(Number(num.value)));
    num.value = fmt(p[d.k], d); rng.value = String(p[d.k]); chg.textContent = p[d.k] !== was[d.k] ? `→ стало: ${fmt(p[d.k], d)}` : '';
    rows.appendChild(r);
  }
  const res = el.querySelector('#res')!;
  function update() {
    const j = trialJump(p, false), jr = trialJump(p, true), dsh = trialDash(p);
    res.innerHTML = `Прыжок: <b>${Math.round(j.height)} px</b> (${(j.height / HERO).toFixed(1)} роста)<br>
      Прыжок с разбега: <b>${Math.round(jr.distance)} px</b> в длину (${(jr.distance / HERO).toFixed(1)} роста), в воздухе ${jr.airTime.toFixed(2)} с<br>
      Рывок: <b>${Math.round(dsh.distance)} px</b> за ${p.dashTime.toFixed(2)} с<br>
      Цепь: достаёт кольцо в <b>${p.chainLength} px</b> (${(p.chainLength / HERO).toFixed(1)} роста)`;
  }
  update();
  el.querySelector('#save')!.addEventListener('click', async () => {
    const msg = el.querySelector('#msg')!;
    try {
      const r = await fetch('/__save/movement', { method: 'POST', body: JSON.stringify(p) });
      msg.textContent = r.ok ? 'Сохранено в src/data/movement.json — напиши в чат «я сохранил свои числа».' : 'Не сохранилось: ' + (await r.text());
    } catch (e) { msg.textContent = 'Не сохранилось (нужен npm run dev): ' + e; }
  });
  el.querySelector('#reset')!.addEventListener('click', () => { try { localStorage.removeItem(LS); } catch { /* */ } location.reload(); });
  return { live: el.querySelector('#live')! as HTMLElement };
}
