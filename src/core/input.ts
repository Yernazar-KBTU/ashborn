// Ввод по event.code (физическая клавиша — работает в любой раскладке) + геймпад.
// Нажатия копятся до следующего шага симуляции; время нажатия хранится для замера задержки.
export type Action = 'left' | 'right' | 'up' | 'down' | 'jump' | 'attack' | 'dash' | 'hook' | 'throw' | 'whirl' | 'heal';
const KEYS: Record<string, Action> = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  Space: 'jump', KeyZ: 'jump', KeyK: 'jump', KeyX: 'attack', KeyJ: 'attack', ShiftLeft: 'dash', ShiftRight: 'dash', KeyL: 'dash',
  KeyC: 'hook', KeyI: 'hook', KeyV: 'throw', KeyU: 'throw', KeyQ: 'whirl', KeyO: 'whirl', KeyE: 'heal',
};
const PAD: [number, Action][] = [[0, 'jump'], [2, 'attack'], [5, 'dash'], [7, 'dash'], [4, 'hook'], [6, 'hook'], [3, 'throw'], [1, 'whirl'], [8, 'heal'], [14, 'left'], [15, 'right'], [12, 'up'], [13, 'down']];

export class Input {
  private held = new Set<Action>();
  private padHeld = new Set<Action>();
  private pressed = new Set<Action>();
  lastPressAt = 0; // event.timeStamp последнего нажатия (для замера задержки)

  constructor() {
    window.addEventListener('keydown', (e) => {
      const a = KEYS[e.code]; if (!a) return;
      e.preventDefault();
      if (!e.repeat) { this.pressed.add(a); this.lastPressAt = e.timeStamp; }
      this.held.add(a);
    });
    window.addEventListener('keyup', (e) => { const a = KEYS[e.code]; if (a) this.held.delete(a); });
    window.addEventListener('blur', () => this.held.clear());
  }

  poll() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const now = new Set<Action>();
    for (const p of pads) {
      if (!p) continue;
      for (const [b, a] of PAD) if (p.buttons[b]?.pressed) now.add(a);
      const ax = p.axes[0] ?? 0, ay = p.axes[1] ?? 0;
      if (ax < -0.4) now.add('left'); if (ax > 0.4) now.add('right'); if (ay < -0.5) now.add('up'); if (ay > 0.5) now.add('down');
    }
    for (const a of now) if (!this.padHeld.has(a)) { this.pressed.add(a); this.lastPressAt = performance.now(); }
    this.padHeld = now;
  }

  isDown(a: Action) { return this.held.has(a) || this.padHeld.has(a); }
  take(a: Action) { const v = this.pressed.has(a); this.pressed.delete(a); return v; }
  get dir() { return (this.isDown('right') ? 1 : 0) - (this.isDown('left') ? 1 : 0); }
}
