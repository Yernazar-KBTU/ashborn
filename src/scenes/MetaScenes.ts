import Phaser from 'phaser';
import manifest from '../data/manifest.json';
import cutscenes from '../data/cutscenes.json';
import dialog from '../data/dialogue.json';
import { audio } from '../core/audio';
import { clearRun, loadRun, newRun, run, saveRun, setRun } from '../core/save';

const HAVE = new Set(manifest as string[]);
const FONT = 'Georgia, "PT Serif", serif';

function ashTexture(scene: Phaser.Scene) {
  if (scene.textures.exists('softdot')) return;
  const dot = scene.make.graphics({}, false);
  for (let i = 16; i > 0; i--) dot.fillStyle(0xffffff, 0.06 + (16 - i) * 0.012).fillCircle(16, 16, i);
  dot.generateTexture('softdot', 32, 32);
}

// ---------------------------------------------------------------- живая заставка и меню
export class TitleScene extends Phaser.Scene {
  private el?: HTMLElement;
  constructor() { super('title'); }
  preload() {
    if (HAVE.has('assets/title/title_bg.webp')) this.load.image('title_bg', 'assets/title/title_bg.webp');
    else if (HAVE.has('assets/halls/r1/far_ash.webp')) this.load.image('title_bg', 'assets/halls/r1/far_ash.webp');
  }
  create() {
    ashTexture(this);
    this.cameras.main.setBackgroundColor('#070a24');
    if (this.textures.exists('title_bg')) {
      const bg = this.add.image(960, 540, 'title_bg'); bg.setScale(Math.max(1920 / bg.width, 1080 / bg.height) * 1.06);
      this.tweens.add({ targets: bg, x: 930, scale: bg.scale * 1.03, duration: 14000, yoyo: true, repeat: -1, ease: 'Sine.inOut' }); // медленный параллакс
    }
    // падающий пепел и мерцающие угли
    this.add.particles(0, -20, 'softdot', { x: { min: 0, max: 1920 }, speedY: { min: 30, max: 80 }, speedX: { min: -20, max: 10 }, lifespan: 16000, scale: { min: 0.15, max: 0.5 }, alpha: { start: 0.55, end: 0.1 }, tint: 0xb8c0e0, frequency: 90 });
    this.add.particles(1400, 760, 'softdot', { x: { min: -60, max: 60 }, speedY: { min: -120, max: -40 }, lifespan: 2400, scale: { start: 0.35, end: 0 }, tint: 0xffb43a, blendMode: 'ADD', frequency: 140 });
    const g = this.add.graphics(); g.fillGradientStyle(0x05061a, 0x05061a, 0x05061a, 0x05061a, 0.75, 0, 0.75, 0); g.fillRect(0, 0, 1100, 1080);
    const logo = this.add.text(150, 250, 'ASHBORN', { fontFamily: FONT, fontSize: '150px', color: '#ffd9a0' }).setShadow(0, 0, '#ff7a2a', 40, true, true);
    this.add.text(160, 420, 'Пеплорождённый', { fontFamily: FONT, fontSize: '46px', color: '#e8ecff' });
    this.tweens.add({ targets: logo, alpha: 0.85, duration: 1400, yoyo: true, repeat: -1 });
    audio.music('menu');
    this.menu();
    window.__GAME__ = { ready: true, start: () => this.newGame() } as never;
  }
  private menu() {
    const save = loadRun();
    const el = document.createElement('div'); this.el = el;
    el.innerHTML = `<style>.am{position:fixed;left:8%;top:52%;display:flex;flex-direction:column;gap:14px;font:34px ${FONT};z-index:5}
      .am button{all:unset;cursor:pointer;color:#e8ecff;text-shadow:0 2px 8px #000;padding:4px 0}.am button:hover,.am button:focus{color:#ffb43a}
      .am .dim{color:#6a70a0}.ap{position:fixed;inset:0;display:none;align-items:center;justify-content:center;background:rgba(5,6,26,.7);z-index:6;font:22px ${FONT};color:#e8ecff}
      .ap div{background:#10122e;border:1px solid #4a50a0;border-radius:14px;padding:26px 34px;min-width:440px}</style>
      <div class="am"><button data-a="new">Новая игра</button><button data-a="cont" class="${save ? '' : 'dim'}">Продолжить</button><button data-a="set">Настройки</button><button data-a="keys">Управление</button></div>
      <div class="ap" id="ap"><div id="apc"></div></div>`;
    document.body.appendChild(el);
    const ap = el.querySelector('#ap') as HTMLElement, apc = el.querySelector('#apc')!;
    const show = (html: string) => { apc.innerHTML = html + '<p><button id="apx" style="font:inherit;padding:6px 14px">Закрыть</button></p>'; ap.style.display = 'flex'; apc.querySelector('#apx')!.addEventListener('click', () => (ap.style.display = 'none')); };
    el.querySelectorAll('.am button').forEach((b) => b.addEventListener('mouseenter', () => { audio.unlock(); audio.sfx('ui'); }));
    el.querySelector('[data-a=new]')!.addEventListener('click', () => this.newGame());
    el.querySelector('[data-a=cont]')!.addEventListener('click', () => { if (!save) return; setRun(save); this.go('game', { hall: save.hall, from: save.altar?.hall === save.hall ? 'altar' : 'left' }); });
    el.querySelector('[data-a=set]')!.addEventListener('click', () => {
      show('<h2 style="color:#ffc46a;margin-top:0">Настройки</h2>' + (['master', 'music', 'sfx', 'voice'] as const).map((b) => `<label style="display:block;margin:10px 0">${{ master: 'Общая громкость', music: 'Музыка', sfx: 'Эффекты', voice: 'Голос' }[b]}<br><input data-b="${b}" type="range" min="0" max="1" step="0.05" value="${audio.vol[b]}" style="width:100%"></label>`).join(''));
      apc.querySelectorAll('input').forEach((i) => i.addEventListener('input', () => { audio.unlock(); audio.setVol(i.dataset.b as never, Number(i.value)); }));
    });
    el.querySelector('[data-a=keys]')!.addEventListener('click', () => show(`<h2 style="color:#ffc46a;margin-top:0">Управление</h2><p>← → / A D — бег<br>Пробел — прыжок (держи — выше; с крыльями — второй прыжок)<br>Shift — огненный рывок<br>X — удар (3 подряд — серия), на бегу — удар без остановки<br>↓ + X в воздухе — удар вниз<br>V — бросок жнеца на цепи<br>Q — огненный вихрь<br>C — цепь за огненное кольцо (держи), пробел — спрыгнуть<br>E — лечение углями<br>Esc — пауза</p><p>Геймпад: A прыжок, X удар, RB рывок, LB цепь, Y бросок, B вихрь</p>`));
    const onKey = (e: KeyboardEvent) => { if (e.code === 'Enter' && ap.style.display !== 'flex') this.newGame(); };
    window.addEventListener('keydown', onKey); this.events.once('shutdown', () => window.removeEventListener('keydown', onKey));
  }
  private newGame() {
    audio.unlock(); audio.sfx('altar'); clearRun(); setRun(newRun());
    // «Новая игра»: вспышка Кайра и волна возрождения по заставке
    const w = this.add.graphics().setBlendMode(Phaser.BlendModes.ADD); let r = 0;
    this.cameras.main.flash(250, 255, 200, 140);
    this.time.addEvent({ delay: 16, repeat: 60, callback: () => { r += 40; w.clear(); for (let i = 0; i < 3; i++) w.lineStyle(30 - i * 8, i ? 0xffc060 : 0xff7a20, 0.6 - i * 0.15).strokeCircle(1400, 760, r + i * 8); } });
    this.time.delayedCall(900, () => this.go('cutscene', { id: 'CS01', next: 'game', hall: 'r1' }));
  }
  private go(key: string, data: object) { this.el?.remove(); this.cameras.main.fadeOut(400, 5, 6, 26); this.time.delayedCall(420, () => this.scene.start(key, data)); }
}

// ---------------------------------------------------------------- ролик-«книжка»: кадр, движение камеры, слои глубины, частицы
export class CutsceneScene extends Phaser.Scene {
  private d!: { id: string; next: string; hall?: string };
  private i = 0; private hold = 0; private done = false;
  private hint!: Phaser.GameObjects.Text; private sub!: Phaser.GameObjects.Text; private name!: Phaser.GameObjects.Text;
  constructor() { super('cutscene'); }
  init(d: { id?: string; next?: string; hall?: string }) {
    const q = new URLSearchParams(location.search);
    this.d = { id: d?.id ?? q.get('id') ?? 'CS01', next: d?.next ?? 'title', hall: d?.hall }; this.i = 0; this.hold = 0; this.done = false; }
  preload() {
    const cs = (cutscenes as Record<string, { plans: { img: string }[] }>)[this.d.id];
    for (const p of cs.plans) if (HAVE.has(`assets/cutscenes/${p.img}.webp`)) this.load.image(p.img, `assets/cutscenes/${p.img}.webp`);
  }
  create() {
    ashTexture(this);
    const cs = (cutscenes as Record<string, { music: string }>)[this.d.id];
    audio.music(cs.music);
    this.cameras.main.setBackgroundColor('#04050f');
    this.sub = this.add.text(960, 985, '', { fontFamily: FONT, fontSize: '36px', color: '#f3e6c4', align: 'center', wordWrap: { width: 1500 } }).setOrigin(0.5, 0).setDepth(20).setShadow(0, 2, '#000', 8);
    this.name = this.add.text(960, 945, '', { fontFamily: FONT, fontSize: '26px', color: '#ffe9a0' }).setOrigin(0.5).setDepth(20);
    this.hint = this.add.text(1880, 1050, 'Держи пробел — пропустить', { fontFamily: FONT, fontSize: '20px', color: '#8088b8' }).setOrigin(1, 1).setDepth(20);
    const bars = this.add.graphics().setDepth(19); bars.fillStyle(0x000000, 1).fillRect(0, 0, 1920, 130).fillRect(0, 920, 1920, 160); // кадр 21:9
    this.play();
    window.__GAME__ = { ready: true, skip: () => this.finish() } as never;
  }
  private play() {
    const plans = (cutscenes as Record<string, { plans: { img: string; dur: number; move: string; fx: string; line: { id: string; who: string; text: string } }[] }>)[this.d.id].plans;
    if (this.i >= plans.length) { this.finish(); return; }
    const p = plans[this.i];
    const layers: Phaser.GameObjects.Image[] = [];
    if (this.textures.exists(p.img)) {
      // кадр + 2 слоя тумана глубины, плывущие с разной скоростью (параллакс без двоения картинки)
      const base = this.add.image(960, 525, p.img); const sc = 1920 / base.width * 1.12; base.setScale(sc); layers.push(base);
      for (let j = 0; j < 2; j++) {
        const fog = this.add.image(j ? 1500 : 400, j ? 760 : 380, 'softdot').setScale(j ? 70 : 50, j ? 14 : 18).setTint(j ? 0x10122e : 0x2a3a7a).setAlpha(0).setDepth(5);
        fog.setData('fog', 0.35 - j * 0.1); layers.push(fog);
      }
    } else {
      const g = this.add.graphics(); g.fillGradientStyle(0x0a1240, 0x0a1240, 0x1a0f3a, 0x1a0f3a, 1); g.fillRect(0, 130, 1920, 790);
      this.add.text(960, 520, p.line.text, { fontFamily: FONT, fontSize: '40px', color: '#8088b8', align: 'center', wordWrap: { width: 1400 } }).setOrigin(0.5);
    }
    const k = [0.6, 1, 1.5], dur = p.dur * 1000;
    layers.forEach((l, j) => {
      const target = (l.getData('fog') as number | undefined) ?? 1;
      l.setAlpha(0); this.tweens.add({ targets: l, alpha: target, duration: 700 });
      const s0 = l.scale;
      if (p.move === 'zoomin') this.tweens.add({ targets: l, scale: s0 * (1 + 0.06 * k[j]), duration: dur });
      if (p.move === 'zoomout') { l.setScale(s0 * (1 + 0.07 * k[j])); this.tweens.add({ targets: l, scale: s0, duration: dur }); }
      if (p.move === 'panright') this.tweens.add({ targets: l, x: l.x - 60 * k[j], duration: dur });
      if (j > 0) this.tweens.add({ targets: l, x: l.x + (j === 1 ? 140 : -220), duration: dur });
    });
    // частицы и вспышки плана
    const fx: Phaser.GameObjects.Particles.ParticleEmitter[] = [];
    const P = (cfg: Phaser.Types.GameObjects.Particles.ParticleEmitterConfig, x = 0, y = 0) => fx.push(this.add.particles(x, y, 'softdot', cfg).setDepth(10));
    if (p.fx === 'ash' || p.fx === 'eclipse') P({ x: { min: 0, max: 1920 }, y: { min: 100, max: 200 }, speedY: { min: 30, max: 90 }, lifespan: 10000, scale: { min: 0.2, max: 0.5 }, alpha: { start: 0.6, end: 0 }, tint: 0xb8c0e0, frequency: 60 });
    if (p.fx === 'embers' || p.fx === 'fire') P({ x: { min: 760, max: 1160 }, speedY: { min: -200, max: -60 }, speedX: { min: -40, max: 40 }, lifespan: 2600, scale: { start: 0.5, end: 0 }, tint: 0xffb43a, blendMode: 'ADD', frequency: p.fx === 'fire' ? 25 : 90 }, 0, 760);
    if (p.fx === 'sun' || p.fx === 'petals') P({ x: { min: 0, max: 1920 }, y: { min: 130, max: 900 }, speed: { min: 10, max: 40 }, lifespan: 5000, scale: { start: 0.4, end: 0 }, tint: p.fx === 'sun' ? 0xffe9a0 : 0xffc0d0, blendMode: 'ADD', frequency: 70 });
    if (p.fx === 'fire' || p.fx === 'sun') this.cameras.main.flash(500, 255, 210, 150);
    const sp = (dialog.speakers as Record<string, { name: string; color: string }>)[p.line.who];
    this.name.setText(sp.name).setColor(sp.color); this.sub.setText(p.line.text);
    audio.voice(p.line.id);
    this.time.delayedCall(dur, () => {
      if (this.done) return;
      this.tweens.add({ targets: layers, alpha: 0, duration: 600 });
      for (const f of fx) f.stop();
      this.time.delayedCall(620, () => { layers.forEach((l) => l.destroy()); fx.forEach((f) => f.destroy()); this.i++; this.play(); });
    });
  }
  update(_t: number, dt: number) {
    const k = this.input.keyboard!;
    const held = k.addKey('SPACE').isDown || k.addKey('ENTER').isDown || k.addKey('ESC').isDown;
    this.hold = held ? this.hold + dt : 0;
    this.hint.setText(this.hold > 0 ? `Пропуск… ${Math.ceil((1000 - this.hold) / 100) / 10} с` : 'Держи пробел — пропустить');
    if (this.hold > 1000) this.finish();
  }
  private finish() {
    if (this.done) return; this.done = true;
    this.cameras.main.fadeOut(500, 5, 6, 26);
    this.time.delayedCall(520, () => this.scene.start(this.d.next, this.d.next === 'game' ? { hall: this.d.hall ?? 'r1', from: 'left' } : {}));
  }
}

// ---------------------------------------------------------------- экран итога
export class SummaryScene extends Phaser.Scene {
  constructor() { super('summary'); }
  create() {
    const R = run(); saveRun(R);
    audio.music('ending');
    this.cameras.main.setBackgroundColor('#140c24').fadeIn(800);
    ashTexture(this);
    this.add.particles(0, 1100, 'softdot', { x: { min: 0, max: 1920 }, speedY: { min: -60, max: -20 }, lifespan: 14000, scale: { min: 0.2, max: 0.5 }, tint: 0xffd27a, blendMode: 'ADD', frequency: 120 });
    const m = Math.floor(R.time / 60), s = Math.floor(R.time % 60);
    this.add.text(960, 200, 'Свет вернулся', { fontFamily: FONT, fontSize: '96px', color: '#ffd9a0' }).setOrigin(0.5).setShadow(0, 0, '#ff7a2a', 30, true, true);
    this.add.text(960, 330, 'Конец демо Ashborn', { fontFamily: FONT, fontSize: '40px', color: '#e8ecff' }).setOrigin(0.5);
    const rows = [`Время: ${m} мин ${s} с`, `Алтари зажжены: ${R.lit.length} из 8`, `Тайники: ${R.secrets.length} из 7`, `Перерождений из пепла: ${R.deaths}`];
    rows.forEach((t, i) => this.add.text(960, 450 + i * 64, t, { fontFamily: FONT, fontSize: '38px', color: '#f3e6c4' }).setOrigin(0.5));
    this.add.text(960, 800, 'Картинки: Codex (GPT Image) по утверждённому стилю · звук и музыка: процедурные (WebAudio) · временные голоса: macOS «Milena»\nДвижок: Phaser 4 · сделано студией studioigor', { fontFamily: FONT, fontSize: '22px', color: '#8088b8', align: 'center' }).setOrigin(0.5);
    this.add.text(960, 950, 'Enter — в главное меню', { fontFamily: FONT, fontSize: '30px', color: '#ffb43a' }).setOrigin(0.5);
    this.input.keyboard!.once('keydown-ENTER', () => this.scene.start('title'));
    window.__metrics = { completed: true, events: [], time: Math.round(R.time), secrets: R.secrets.length, deaths: R.deaths };
    window.__GAME__ = { ready: true } as never;
  }
}
