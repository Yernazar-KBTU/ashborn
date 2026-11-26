import Phaser from 'phaser';
import manifest from '../data/manifest.json';
import bossAnims from '../data/boss_anims.json';
import enemyAnims from '../data/enemy_anims.json';
import C from '../data/combat.json';
import dialog from '../data/dialogue.json';
import { HALLS, prevOf } from '../data/halls/index';
import { type HallData, type Live, type Solid } from '../systems/hall';
import { type Mover, newMover, type Ring, STEP, stepMover } from '../systems/mover';
import { type Enemy, type EnemyKind, bodyBox, dangerous, hitBox, hitEnemy, newEnemy, stepEnemy, stunEnemy } from '../systems/enemies';
import { type Boss, bossHazards, hitBoss, newBoss, stepBoss } from '../systems/boss';
import { damageMul, newEmbers, onHit, stageOf, tickEmbers, tryHeal } from '../systems/embers';
import { Input } from '../core/input';
import { BotInput } from '../core/bot';
import { audio } from '../core/audio';
import { run, saveRun } from '../core/save';
import { loadParams } from '../gyms/movePanel';
import { type KairAnim, KAIR_SCALE, KairView } from '../view/Kair';
import { EnemyView } from '../view/EnemyView';

// Игровая сцена: один зал из данных + все механики среза. Логика — systems/*, здесь склейка и вид.
const HAVE = new Set(manifest as string[]);
const botLog: string[] = []; // «ЗАСТРЯЛ» за весь прогон бота
const botTimes: Record<string, number> = {};
const has = (p: string) => HAVE.has(p);
type Box = { x: number; y: number; w: number; h: number };
const overlap = (a: Box, b: Box) => Math.abs(a.x - b.x) * 2 < a.w + b.w && Math.abs(a.y - b.y) * 2 < a.h + b.h;
type Act = { kind: KairAnim | 'runattack'; t: number; dur: number; hit: Set<string> };
type Mech = { l: Live; s?: Solid; t: number; broken?: number; g?: Phaser.GameObjects.GameObject & { setPosition: (x: number, y: number) => unknown } };

export class GameScene extends Phaser.Scene {
  private h!: HallData;
  private from = 'left';
  private m!: Mover;
  private prev = { x: 0, y: 0 };
  private inp: Input = new URLSearchParams(location.search).get('bot') === '1' ? new BotInput() : new Input();
  private mp = loadParams();
  private kair!: KairView;
  private acc = 0;
  private act?: Act;
  private combo = 0; private comboT = 0;
  private embers = newEmbers();
  private invuln = 0; private dead = 0; private freeze = 0;
  private enemies: { e: Enemy; v: EnemyView }[] = [];
  private boss?: Boss; private bossG?: Phaser.GameObjects.Graphics; private bossSpr?: Phaser.GameObjects.Sprite;
  private solids: Solid[] = [];
  private mechs: Mech[] = [];
  private rings: Ring[] = [];
  private altars: { l: Live; lit: boolean; fire?: Phaser.GameObjects.Particles.ParticleEmitter; light?: Phaser.GameObjects.Light }[] = [];
  private wave?: { x: number; y: number; r: number };
  private waveRing!: Phaser.GameObjects.Graphics;
  private ashL: Phaser.GameObjects.GameObject[] = []; private rebL: (Phaser.GameObjects.Image | Phaser.GameObjects.Container)[] = [];
  private reborn = false;
  private fx!: Phaser.GameObjects.Graphics;
  private heroLight!: Phaser.GameObjects.Light;
  private hud!: { hp: Phaser.GameObjects.Graphics; goal: Phaser.GameObjects.Text; sub: Phaser.GameObjects.Text; name: Phaser.GameObjects.Text; toast: Phaser.GameObjects.Text; boss: Phaser.GameObjects.Graphics };
  private subT = 0; private queue: string[] = []; private speaking = false;
  private npc?: { x: number; y: number; g: Phaser.GameObjects.GameObject };
  private wings: { im: Phaser.GameObjects.Image; base: number }[] = [];
  private paused = false; private pauseEl?: HTMLElement;
  private leaving = false;
  private firstImmune = false;
  private bridgesG!: Phaser.GameObjects.Graphics;

  constructor() { super('game'); }

  private rebornHere = false;
  init(d: { hall?: string; from?: string; rebirth?: boolean }) {
    this.rebornHere = !!d.rebirth;
    const R = run();
    this.h = HALLS[d.hall ?? R.hall] ?? HALLS.r1;
    R.hall = this.h.id; this.from = d.from ?? 'left';
    this.reborn = this.h.live.some((l) => l.type === 'altar' && R.lit.includes(l.id!));
    this.enemies = []; this.mechs = []; this.altars = []; this.wings = []; this.act = undefined; this.wave = undefined;
    this.boss = undefined; this.leaving = false; this.dead = 0; this.freeze = 0; this.acc = 0;
    this.npc = undefined; this.bossSpr = undefined; this.bossG = undefined; this.rings = []; this.queue = []; this.speaking = false; this.pauseEl?.remove(); this.paused = false;
    this.embers.v = R.embers;
  }

  preload() {
    const h = this.h, id = h.id, L = (k: string, p: string) => { if (has(p) && !this.textures.exists(k)) this.load.image(k, p); };
    for (const s of ['ash', 'reborn']) {
      L(`${id}_${s}`, `assets/halls/${id}/${s}.webp`);
      const far = h.far ?? id;
      const fp = has(`assets/halls/${far}/far_${s}.webp`) ? `assets/halls/${far}/far_${s}.webp` : `assets/halls/far_${far}/far_${s}.webp`;
      L(`${id}_far_${s}`, fp);
    }
    L('altar', 'assets/props/altar.webp'); L('reaperfly', 'assets/hero/reaper.png');
    for (const p of h.props ?? []) for (const st of ['ash', 'reborn']) L(`${p.name}_${st}`, `assets/props/${p.name}_${st}.webp`);
    for (const m of h.mid ?? []) for (const st of ['ash', 'reborn']) L(`${m.name}_${st}`, `assets/landmarks/${m.name}_${st}_b.webp`);
    for (const f of h.fg ?? []) L(f.name, `assets/landmarks/${f.name}_b.webp`);
    for (const k of ["bridge", "lift", "grate", "hbrazier"]) L(`mech_${k}`, `assets/props/mech_${k}_ash.webp`);
    KairView.preload(this); EnemyView.preload(this);
    if (h.arena) for (const [k, m] of Object.entries(bossAnims as Record<string, { fw: number; fh: number }>)) if (!this.textures.exists(k)) this.load.spritesheet(k, `assets/boss/${k}.png`, { frameWidth: m.fw, frameHeight: m.fh });
  }

  create() {
    const h = this.h, R = run(), q = new URLSearchParams(location.search);
    const cam = this.cameras.main;
    cam.setBounds(0, 0, h.width, h.height).setBackgroundColor(h.air);
    this.lights.enable().setAmbientColor(h.zone === 'temple' ? 0xa8a4d8 : 0xb4bce0);
    this.makeTextures();
    audio.music(h.arena ? 'boss' : h.zone === 'temple' ? 'temple' : 'ruins');
    this.buildLayers();
    this.buildLive();
    // герой
    const spawnRight = this.from === 'right';
    const sp = spawnRight ? { x: h.width - 160, y: this.floorAt(h.width - 160) } : this.from === 'altar' && R.altar ? { x: R.altar.x - 90, y: R.altar.y } : { x: h.spawn.x, y: h.spawn.y };
    this.m = newMover(sp.x, sp.y); this.m.face = spawnRight ? -1 : 1; this.m.canDouble = R.abilities.includes('double');
    this.prev = { x: sp.x, y: sp.y };
    this.kair = new KairView(this, 10);
    this.heroLight = this.lights.addLight(0, 0, 460, 0xff9a40, 1.4);
    this.entry = { x: sp.x, y: sp.y };
    if (this.from === 'altar' || this.rebornHere) { this.startAct('rebirth', 0.85); audio.sfx('rebirth'); }
    this.fx = this.add.graphics().setDepth(20).setBlendMode(Phaser.BlendModes.ADD);
    this.buildHud();
    cam.scrollX = Phaser.Math.Clamp(sp.x - 700, 0, h.width - 1920);
    cam.fadeIn(350, 5, 6, 26);
    this.bark(`enter:${h.id}`);
    const kb = this.input.keyboard!;
    kb.on('keydown-ESC', () => this.togglePause()); kb.on('keydown-P', () => this.togglePause());
    window.addEventListener('keydown', () => audio.unlock(), { once: true });
    if (q.get('nohero') === '1') this.noHero = true;
    window.__GAME__ = {
      ready: true, scene: this, hall: h.id,
      snap: (x: number) => { this.m.x = this.prev.x = x; this.m.y = this.prev.y = this.floorAt(x); this.m.vy = 0; cam.scrollX = Phaser.Math.Clamp(x - 740, 0, h.width - 1920); },
      lightAltar: () => { const a = this.altars.find((x) => !x.lit); if (a) this.lightAltar(a); },
      mover: this.m,
      layers: () => ({ reborn: this.reborn, narrow: this.rebornNarrow, ash: this.ashL.map((x) => (x as Phaser.GameObjects.Image).visible), reb: this.rebL.map((x) => x.visible), keys: this.rebL.map((x) => (x as Phaser.GameObjects.Image).texture?.key ?? 'cont') }),
    } as never;
  }

  // ---------------------------------------------------------------- слои
  private buildLayers() {
    const h = this.h, id = h.id;
    const img = (k: string, sf: number, depth: number) => this.textures.exists(k) ? this.add.image(0, 0, k).setOrigin(0).setScrollFactor(sf).setDepth(depth).setLighting(true) : undefined;
    const farA = img(`${id}_far_ash`, h.farParallax, 0), farR = img(`${id}_far_reborn`, h.farParallax, 1);
    if (h.farTint) { const t = Phaser.Display.Color.HexStringToColor(h.farTint).color; farA?.setTint(t); farR?.setTint(t); }
    // даль должна покрывать весь зал с учётом параллакса (зал мог удлиниться)
    const needW = 1920 + (h.width - 1920) * h.farParallax;
    for (const f of [farA, farR]) if (f && f.width < needW) f.setScale(needW / f.width);
    const mp = h.midParallax ?? 0.6;
    const midA = this.add.container(0, 0).setScrollFactor(mp).setDepth(1.2), midR = this.add.container(0, 0).setScrollFactor(mp).setDepth(1.4);
    for (const m of h.mid ?? []) for (const [st, c] of [['ash', midA], ['reborn', midR]] as const) {
      if (this.textures.exists(`${m.name}_${st}`)) c.add(this.add.image(m.x, m.y, `${m.name}_${st}`).setOrigin(0.5, 1).setScale(m.scale).setFlipX(!!m.flip).setTint(0x5d6496).setLighting(true));
    }
    const pitG = this.add.graphics().setDepth(1.6);
    for (const [x0, x1] of h.pits ?? []) {
      pitG.fillGradientStyle(0x040a26, 0x040a26, 0x040a26, 0x040a26, 0, 0, 1, 1).fillRect(x0 - 70, 790, x1 - x0 + 140, 170);
      pitG.fillStyle(0x040a26, 1).fillRect(x0 - 70, 960, x1 - x0 + 140, h.height - 960);
    }
    const hallA = this.add.container(0, 0).setDepth(2), hallR = this.add.container(0, 0).setDepth(3);
    const painted = this.textures.exists(`${id}_ash`) ? this.textures.get(`${id}_ash`).getSourceImage().width : 0;
    if (painted) hallA.add(this.add.image(0, 0, `${id}_ash`).setOrigin(0).setLighting(true));
    if (painted < h.width) { // черновик опор там, где картина ещё не нарисована
      const g = this.add.graphics();
      for (const s of h.solids.filter((o) => o.x + o.w > painted)) { g.fillStyle(h.zone === 'temple' ? 0x3d2869 : 0x3e4077, 1).fillRoundedRect(s.x, s.y, s.w, s.h, 14); g.fillStyle(0xc9d3f2, 1).fillRoundedRect(s.x, s.y - 6, s.w, 22, 10); }
      hallA.add(g);
    }
    if (this.textures.exists(`${id}_reborn`)) hallR.add(this.add.image(0, 0, `${id}_reborn`).setOrigin(0).setLighting(true));
    for (const p of h.props ?? []) for (const [st, c] of [['ash', hallA], ['reborn', hallR]] as const) {
      if (this.textures.exists(`${p.name}_${st}`)) c.add(this.add.image(p.x, p.y, `${p.name}_${st}`).setOrigin(0.5, 1).setScale(p.scale).setFlipX(!!p.flip).setLighting(true).setTint(p.decor ? 0x7f86b0 : 0xffffff));
    }
    this.ashL = [farA, midA, hallA].filter(Boolean) as Phaser.GameObjects.GameObject[];
    this.rebL = [farR, midR, hallR].filter(Boolean) as (Phaser.GameObjects.Image | Phaser.GameObjects.Container)[];
    const rw = this.textures.exists(`${id}_reborn`) ? this.textures.get(`${id}_reborn`).getSourceImage().width : 0;
    this.rebornNarrow = rw < painted; // ожившая картина ещё не дорисована до конца — пепел остаётся под ней
    const MS = 4;
    this.thawTex = this.textures.exists(`thaw_${id}`) ? (this.textures.get(`thaw_${id}`) as Phaser.Textures.DynamicTexture) : this.textures.addDynamicTexture(`thaw_${id}`, Math.ceil(h.width / MS), Math.ceil(h.height / MS))!;
    this.thawTex.clear().render();
    this.thawImg = new Phaser.GameObjects.Image(this, 0, 0, `thaw_${id}`).setOrigin(0).setScale(MS);
    if (this.reborn) {
      for (const a of this.ashL) if (!(a === hallA && this.rebornNarrow)) (a as Phaser.GameObjects.Image).setVisible(false);
    } else {
      // даль и средний план оживают полосой за лучом, игровой план — по объектам (своя маска)
      for (const l of this.rebL) { l.enableFilters(); l.filters!.external.addMask(this.thawImg, false, this.cameras.main); l.setVisible(false); }
    }
    // объекты зала для поочерёдного оживления: опоры, колонны, цепи, предметы
    this.reviveObjs = [];
    for (const so of h.solids) this.reviveObjs.push({ x: so.x - 20, y: so.y - 70, w: so.w + 40, h: so.kind === 'floor' ? h.height - so.y + 70 : so.h + 110, done: false });
    for (const sp of (h as unknown as { supports?: { kind: string; x: number; y: number; w?: number; h: number }[] }).supports ?? [])
      this.reviveObjs.push(sp.kind === 'pillar' ? { x: sp.x - 20, y: sp.y - 10, w: (sp.w ?? 110) + 40, h: sp.h + 30, done: false } : { x: sp.x - 26, y: 0, w: 52, h: sp.h + 20, done: false });
    for (const pr of h.props ?? []) this.reviveObjs.push({ x: pr.x - 170, y: pr.y - 380, w: 340, h: 400, done: false });
    this.reviveObjs.sort((a, b) => a.x - b.x);
    this.waveRing = this.add.graphics().setDepth(6).setBlendMode(Phaser.BlendModes.ADD);
    this.bridgesG = this.add.graphics().setDepth(4);
    for (const f of h.fg ?? []) {
      if (!this.textures.exists(f.name)) continue;
      const left = f.corner === 'left';
      const im = this.add.image(left ? -60 : 1980, h.height + 40, f.name).setOrigin(left ? 0 : 1, 1).setScale(f.scale).setScrollFactor(0).setDepth(50).setTint(0x3a3858);
      this.wings.push({ im, base: im.x });
    }
    if (!this.textures.exists('vignette')) {
      const cv = this.textures.createCanvas('vignette', 960, 540)!; const ctx = cv.getContext();
      const g = ctx.createRadialGradient(480, 250, 160, 480, 270, 620);
      g.addColorStop(0, 'rgba(5,6,26,0)'); g.addColorStop(0.45, 'rgba(5,6,26,0.18)'); g.addColorStop(1, 'rgba(5,6,26,0.86)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 960, 540); cv.refresh();
    }
    this.add.image(0, 0, 'vignette').setOrigin(0).setScale(2).setScrollFactor(0).setDepth(49);
    this.solids = h.solids.map((s) => ({ ...s }));
  }

  private buildLive() {
    const h = this.h, R = run();
    this.rings = (h.rings ?? []).map((r) => ({ ...r }));
    for (const l of h.live) {
      if (l.type === 'altar') {
        if (this.textures.exists('altar')) this.add.image(l.x, l.y + 4, 'altar').setOrigin(0.5, 1).setDepth(4).setLighting(true);
        const a = { l, lit: R.lit.includes(l.id!) } as GameScene['altars'][number];
        a.fire = this.makeFire(l.x, l.y - 150, 1); if (a.lit) { a.fire.start(); a.light = this.lights.addLight(l.x, l.y - 200, 700, 0xffb050, 1.3); }
        this.altars.push(a);
      } else if (l.type === 'crawler' || l.type === 'shade' || l.type === 'guard') {
        const key = `${h.id}:${l.id}`;
        if (R.killed.includes(key)) continue;
        const e = newEnemy(key, l.type as EnemyKind, l.x, l.y);
        this.enemies.push({ e, v: new EnemyView(this, e, 9) });
      } else if (l.type === 'bridge' || l.type === 'lift' || l.type === 'grate') {
        const s: Solid = { id: l.id!, kind: l.type, x: l.x, y: l.y, w: l.w ?? 200, h: l.type === 'lift' ? 60 : 40, oneWay: l.type === 'lift' };
        this.solids.push(s); this.mechs.push({ l, s, t: 0 });
      } else if (l.type === 'brazier') {
        const s: Solid = { id: l.id!, kind: 'brazier', x: l.x - 90, y: l.y + (l.len ?? 300), w: 180, h: 30, oneWay: true };
        this.solids.push(s); this.mechs.push({ l, s, t: 0 });
        this.makeFire(l.x, l.y + (l.len ?? 300) - 10, 0.5).start();
      } else if (l.type === 'jet') this.mechs.push({ l, t: l.phase ?? 0 });
      else if (l.type === 'secret' && !R.secrets.includes(`${h.id}:${l.id}`)) this.mechs.push({ l, t: 0 });
      else if (l.type === 'npc') this.npc = { x: l.x, y: l.y - 120, g: 'chirik' in enemyAnims ? this.add.sprite(l.x, l.y - 120, 'en_chirik', 0).setScale(0.42).setDepth(11) : this.add.graphics().setDepth(11) };
      else if (l.type === 'boss' && !R.bossDone) this.boss = newBoss(l.x, l.y);
    }
    EnemyView.anims(this);
    if (this.boss) { this.bossG = this.add.graphics().setDepth(9); audio.sfx('roar'); }
  }

  private buildHud() {
    const hp = this.add.graphics().setScrollFactor(0).setDepth(100);
    const st = { fontFamily: 'Georgia, serif', fontSize: '32px', color: '#f3e6c4' };
    const goal = this.add.text(1880, 48, '', st).setOrigin(1, 0.5).setScrollFactor(0).setDepth(100).setShadow(0, 2, '#000', 6);
    const name = this.add.text(960, 930, '', { ...st, fontSize: '26px' }).setOrigin(0.5).setScrollFactor(0).setDepth(101).setShadow(0, 2, '#000', 6);
    const sub = this.add.text(960, 975, '', { ...st, fontSize: '34px', align: 'center', wordWrap: { width: 1300 } }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(101).setShadow(0, 2, '#000', 8);
    const toast = this.add.text(960, 150, '', { ...st, fontSize: '40px' }).setOrigin(0.5).setScrollFactor(0).setDepth(101).setShadow(0, 2, '#000', 8).setAlpha(0);
    const boss = this.add.graphics().setScrollFactor(0).setDepth(100);
    this.hud = { hp, goal, sub, name, toast, boss };
    this.updateGoal();
    this.add.text(1880, 92, `${this.h.zoneName ?? ''} · ${this.h.name}`, { ...st, fontSize: '22px', color: '#a9b0e0' }).setOrigin(1, 0.5).setScrollFactor(0).setDepth(100);
  }

  private updateGoal() {
    const a = this.altars.find((x) => !x.lit);
    this.hud.goal.setText(this.boss ? '◆ Победи Стража Затмения' : a ? '◆ Зажги солнечный алтарь' : this.h.next ? '◆ Иди дальше →' : '◆ Свет вернулся');
  }

  private toast(text: string) {
    this.hud.toast.setText(text).setAlpha(1);
    this.tweens.add({ targets: this.hud.toast, alpha: 0, delay: 1600, duration: 600 });
  }

  // ---------------------------------------------------------------- цикл
  update(_t: number, dtMs: number) {
    if (this.paused || this.leaving) return;
    const dt = Math.min(dtMs / 1000, 0.1);
    run().time += dt;
    this.inp.poll();
    if (this.inp instanceof BotInput) {
      const bi = this.inp; bi.heat = this.embers.v; bi.hp = run().hp; bi.onStuck = (msg) => { console.warn(msg); botLog.push(msg); };
      bi.think({ m: this.m, solids: this.solids, rings: this.rings, width: this.h.width, chain: this.mp.chainLength,
        enemies: this.enemies.map(({ e }) => ({ x: e.x, y: e.y, alive: e.alive, kind: e.kind, face: e.face })), altars: this.altars.map((a) => ({ x: a.l.x, y: a.l.y, lit: a.lit })),
        boss: this.boss && this.boss.st !== 'dead' ? { x: this.boss.x, st: this.boss.st, atk: this.boss.atk } : undefined }, dt, this.h.id);
    }
    if (this.freeze > 0) { this.freeze -= dt; this.kair.sprite.anims.pause(); this.render(1); return; }
    if (this.kair.sprite.anims.isPaused) this.kair.sprite.anims.resume();
    if (this.dead > 0) { this.dead -= dt; if (this.dead <= 0) this.rebirth(); this.render(1); return; }
    if (this.inp.take('attack')) this.attack();
    if (this.inp.take('throw')) this.startAct('throw', 0.5);
    if (this.inp.take('whirl')) this.startAct('whirl', 1.0);
    if (this.inp.take('heal')) this.heal();
    const press = { jump: this.inp.take('jump'), dash: this.inp.take('dash'), hook: this.inp.take('hook') };
    this.acc += dt;
    while (this.acc >= STEP) {
      this.prev = { x: this.m.x, y: this.m.y };
      this.step(STEP, press);
      press.jump = press.dash = press.hook = false;
      this.acc -= STEP;
      if (this.dead > 0 || this.leaving) break;
    }
    this.render(this.acc / STEP);
  }

  private step(dt: number, press: { jump: boolean; dash: boolean; hook: boolean }) {
    const b = this.m, a = this.act, R = run();
    const locked = !!a && (a.kind === 'hurt' || a.kind === 'rebirth' || a.kind === 'whirl');
    const standing = !!a && a.kind.startsWith('attack') && b.onGround;
    this.stepMechs(dt);
    stepMover(b, { dir: locked || standing ? 0 : this.inp.dir, jumpHeld: this.inp.isDown('jump'), jumpPressed: press.jump && !locked, dashPressed: press.dash && !locked,
      hookPressed: press.hook, hookHeld: this.inp.isDown('hook') }, this.mp, this.solids, this.rings, this.h.width, dt);
    for (const ev of b.events) {
      if (ev === 'jump') { this.kair.play('jump', true); audio.sfx('jump'); }
      if (ev === 'jump2') { this.kair.play('jump', true); audio.sfx('jump2'); this.burst(b.x, b.y - 60, 14); }
      if (ev === 'land') audio.sfx('land');
      if (ev === 'dash') audio.sfx('dash');
      if (ev === 'hook') audio.sfx('chain');
    }
    if (this.noHero) { b.x = this.prev.x; b.y = this.prev.y; b.vy = 0; } // съёмка без героя: стоит на месте
    if (a?.kind === 'downstrike') b.vy = Math.max(b.vy, a.t > 0.12 ? 1500 : 0);
    tickEmbers(this.embers, dt, b.onGround && Math.abs(b.vx) > 1, a?.kind === 'whirl');
    R.embers = this.embers.v;
    if (stageOf(this.embers) === 3) this.bark('embers:3');
    if (a) {
      a.t += dt;
      if (a.kind === 'throw') { const k = a.t / a.dur; this.kair.throwSickle(k < 0.3 || k > 0.86 ? 0 : Math.sin((k - 0.3) / 0.56 * Math.PI), 420); }
      if (a.t >= a.dur || (a.kind === 'downstrike' && b.onGround && a.t > 0.15)) {
        if (a.kind === 'downstrike') { this.cameras.main.shake(120, 0.0035); audio.sfx('quake'); this.burst(b.x, b.y, 18); }
        if (a.kind === 'throw') this.kair.throwSickle(0, 0);
        this.act = undefined;
      }
    }
    this.comboT -= dt; this.invuln -= dt;
    this.combat();
    this.enemiesStep(dt);
    if (this.boss) this.bossStep(dt);
    this.waveStep(dt);
    // падение в пропасть = гибель без штрафа, возврат к алтарю
    if (b.y > this.h.height + 200) this.die();
    // пороги залов: бег не прерывается
    if (b.x > this.h.width - 40 && this.h.next) this.goHall(this.h.next, 'left');
    else if (b.x < 40 && prevOf(this.h.id) && this.h.id !== 't4') this.goHall(prevOf(this.h.id)!, 'right');
  }

  // ---------------------------------------------------------------- бой
  private attack() {
    const b = this.m;
    if (this.act && this.act.kind !== 'runattack') return;
    if (!b.onGround && this.inp.isDown('down')) { this.startAct('downstrike', 0.6); audio.sfx('swing3'); return; }
    if (b.onGround && Math.abs(b.vx) < 1) {
      this.combo = this.comboT > 0 ? (this.combo % 3) + 1 : 1;
      this.startAct(`attack${this.combo}` as KairAnim, 10 / 24);
      audio.sfx(this.combo === 3 ? 'swing3' : 'swing');
    } else {
      this.act = { kind: 'runattack', t: 0, dur: 0.22, hit: new Set() }; this.kair.slashArc(1); audio.sfx('swing');
    }
    this.comboT = 0.7;
  }

  private startAct(kind: KairAnim, dur: number) { this.act = { kind, t: 0, dur, hit: new Set() }; this.kair.play(kind, true); }

  private heal() {
    if (run().hp >= C.hero.hp || !tryHeal(this.embers)) return;
    run().hp++; audio.sfx('pickup'); this.burst(this.m.x, this.m.y - 80, 20); this.toast('Пламя лечит');
  }

  // активные зоны удара героя в этом шаге
  private heroHits(): { box: Box; dmg: number; fire: boolean; tag: string }[] {
    const a = this.act, b = this.m, f = b.face, A = C.attack, out: { box: Box; dmg: number; fire: boolean; tag: string }[] = [];
    if (!a) return out;
    const k = a.kind;
    if (k.startsWith('attack') && a.t > 0.12 && a.t < 0.32) out.push({ box: { x: b.x + f * 110, y: b.y - 75, w: 230, h: A.height }, dmg: A.damage[Number(k.slice(-1)) - 1], fire: k === 'attack3', tag: k });
    if (k === 'runattack' && a.t < 0.16) out.push({ box: { x: b.x + f * 95, y: b.y - 75, w: 190, h: A.height }, dmg: 1, fire: false, tag: 'run' });
    if (k === 'downstrike' && a.t > 0.12) out.push({ box: { x: b.x, y: b.y + 10, w: 120, h: 90 }, dmg: 2, fire: true, tag: 'down' });
    if (k === 'throw') { const kk = a.t / a.dur; if (kk > 0.3 && kk < 0.86) { const d = Math.sin((kk - 0.3) / 0.56 * Math.PI) * 420; out.push({ box: { x: b.x + f * (40 + d), y: b.y - 70, w: 120, h: 100 }, dmg: A.throwDamage, fire: true, tag: 'throw' }); } }
    if (k === 'whirl') out.push({ box: { x: b.x, y: b.y - 80, w: A.whirlRadius * 2, h: 200 }, dmg: A.whirlDamage, fire: true, tag: `whirl${Math.floor(a.t / 0.3)}` });
    if (b.dashT > 0) out.push({ box: { x: b.x, y: b.y - 75, w: 110, h: 140 }, dmg: A.dashDamage, fire: stageOf(this.embers) >= 2, tag: `dash${Math.floor(b.dashCd * 10)}` });
    return out;
  }

  private combat() {
    const hits = this.heroHits(), a = this.act;
    const mul = damageMul(this.embers);
    for (const h of hits) {
      // алтарь зажигается ударом
      for (const al of this.altars) if (!al.lit && overlap(h.box, { x: al.l.x, y: al.l.y - 90, w: 200, h: 180 })) this.lightAltar(al);
      for (const { e, v } of this.enemies) {
        if (!e.alive) continue;
        const key = e.id + h.tag;
        if (a?.hit.has(key) || (h.tag.startsWith('dash') && this.dashHit?.has(e.id))) continue;
        if (!overlap(h.box, bodyBox(e))) continue;
        a?.hit.add(key); if (h.tag.startsWith('dash')) (this.dashHit ??= new Set()).add(e.id);
        const r = hitEnemy(e, h.dmg * mul, this.m.x);
        if (r === 'block') { audio.sfx('block'); this.spark(e.x + e.face * 50, e.y - 90, 0xc9a8ff); this.bark('guard:block'); continue; }
        onHit(this.embers);
        this.freeze = r === 'kill' ? 0.08 : 0.05; this.cameras.main.shake(90, r === 'kill' ? 0.004 : 0.0022);
        this.spark(e.x, e.y - 40, 0xffb43a); audio.sfx(r === 'kill' ? 'kill' : 'hit');
        if (r === 'kill') { v.shatter(this.m.x, this.m.y - 70); run().killed.push(e.id); }
      }
      if (this.boss) {
        const bb = this.boss;
        if (!a?.hit.has('boss' + h.tag) && overlap(h.box, { x: bb.x, y: bb.y - 200, w: 220, h: 400 })) {
          a?.hit.add('boss' + h.tag);
          const r = hitBoss(bb, h.dmg, stageOf(this.embers), false);
          if (r === 'immune') { audio.sfx('block'); this.spark(bb.x, bb.y - 200, 0xc9a8ff); if (!this.firstImmune) { this.firstImmune = true; this.bark('boss:first_immune'); } }
          else if (r === 'ignite') { this.embers.v = Math.max(0, this.embers.v - C.boss.igniteCost); audio.sfx('ignite'); this.toast('Страж горит — бей!'); this.burst(bb.x, bb.y - 200, 30); }
          else if (r !== 'skip') { onHit(this.embers, C.boss.emberGain); this.freeze = 0.06; audio.sfx('hit'); this.spark(bb.x, bb.y - 200, 0xffb43a); this.cameras.main.shake(100, 0.003); }
          if (bb.st === 'phase') { this.bark('boss:phase'); audio.sfx('roar'); }
          if (r === 'kill') this.bossDead();
        }
      }
    }
    if (this.m.dashT <= 0) this.dashHit = undefined;
  }
  private dashHit?: Set<string>;
  private hurtCount = 0;
  private noHero = false;
  private rebornNarrow = false;
  private thawTex!: Phaser.Textures.DynamicTexture;
  private thawImg!: Phaser.GameObjects.Image;
  private thawR = 0;
  private reviveObjs: { x: number; y: number; w: number; h: number; done: boolean; t0?: number }[] = [];
  private beams: Phaser.GameObjects.Image[] = [];
  entry = { x: 0, y: 0 }; // точка входа в зал (для отладки и бота)

  private enemiesStep(dt: number) {
    const b = this.m;
    for (const { e } of this.enemies) {
      stepEnemy(e, dt, b.x, b.y, this.solids);
      if (dangerous(e) && this.invuln <= 0 && b.dashT <= 0 && overlap(hitBox(e), { x: b.x, y: b.y - 70, w: 50, h: 130 })) this.hurt(e.x);
    }
  }

  private hurt(fromX: number) {
    const R = run();
    R.hp--; this.hurtCount++; this.invuln = C.hero.invuln; audio.sfx('hurt'); this.cameras.main.shake(150, 0.005);
    this.m.vx = Math.sign(this.m.x - fromX) * C.hero.knockback;
    if (R.hp <= 0) { this.die(); return; }
    this.startAct('hurt', 0.34);
  }

  // гибель без штрафа: пепел → перерождение у последнего алтаря за ~1 с
  private die() {
    if (this.dead > 0) return;
    const R = run(); R.deaths++; this.dead = 0.55; this.kair.sprite.setAlpha(0.2); this.burst(this.m.x, this.m.y - 60, 30, 0x8a8a9a);
    this.cameras.main.fadeOut(500, 5, 6, 26);
  }
  private rebirth() {
    const R = run(); R.hp = C.hero.hp; this.embers.v = Math.min(this.embers.v, 40);
    this.bark('rebirth:first');
    this.leaving = true; saveRun(R);
    // возврат не дальше начала зала: к алтарю, если он зажжён в этом зале, иначе ко входу в этот зал
    if (R.altar && R.altar.hall === this.h.id) this.scene.restart({ hall: this.h.id, from: 'altar' });
    else this.scene.restart({ hall: this.h.id, from: this.from === 'altar' ? 'left' : this.from, rebirth: true });
  }

  // ---------------------------------------------------------------- алтари и волна возрождения (фишка №1)
  private lightAltar(a: GameScene['altars'][number]) {
    const R = run(); a.lit = true;
    if (!R.lit.includes(a.l.id!)) R.lit.push(a.l.id!);
    R.altar = { hall: this.h.id, x: a.l.x, y: a.l.y };
    a.fire!.start(); a.light = this.lights.addLight(a.l.x, a.l.y - 200, 700, 0xffb050, 1.3);
    this.cameras.main.flash(180, 255, 200, 140); this.cameras.main.shake(250, 0.004); audio.sfx('altar');
    if (!this.reborn) { this.wave = { x: a.l.x, y: a.l.y - 60, r: 0 }; this.thawR = 0; this.thawTex.clear().render(); for (const l of this.rebL) l.setVisible(true); }
    if (a.l.ability === 'double' && !R.abilities.includes('double')) {
      R.abilities.push('double'); this.m.canDouble = true; audio.sfx('ability');
      this.time.delayedCall(900, () => this.toast('Огненные крылья: двойной прыжок'));
    }
    this.bark(`altar:${a.l.id}`); this.updateGoal(); saveRun(R);
  }

  private waveStep(dt: number) {
    const w = this.wave; if (!w) return;
    w.r += C.wave.speed * 0.75 * dt;
    for (const { e } of this.enemies) if (e.alive && e.st !== 'stun' && Math.abs(e.x - w.x) < w.r && Math.abs(e.x - w.x) > w.r - 140) stunEnemy(e); // оглушает, не убивает
    this.thawStamp(w);
    if (w.r > this.h.width + 1400) {
      this.wave = undefined; this.reborn = true;
      for (const l of this.rebL) l.filters?.external.clear();
      for (const bm of this.beams) this.tweens.add({ targets: bm, alpha: 0, duration: 500, onComplete: () => bm.destroy() });
      this.beams = [];
      for (const x of this.ashL) if (!(x === this.ashL[this.ashL.length - 1] && this.rebornNarrow)) (x as Phaser.GameObjects.Image).setVisible(false);
      this.waveRing.clear();
    }
  }

  // ---------------------------------------------------------------- механизмы
  private stepMechs(dt: number) {
    const b = this.m, stage = stageOf(this.embers);
    for (const mc of this.mechs) {
      mc.t += dt; const l = mc.l;
      if (l.type === 'lift' && mc.s) {
        const y0 = l.y, y1 = l.top ?? l.y - 300, ny = y1 + (y0 - y1) * (0.5 + 0.5 * Math.cos(mc.t * 2 * Math.PI / 5));
        const dy = ny - mc.s.y;
        if (b.onGround && Math.abs(b.y - mc.s.y) < 2 && b.x > mc.s.x && b.x < mc.s.x + mc.s.w) b.y += dy; // плита везёт героя
        mc.s.y = ny;
      }
      if (l.type === 'brazier' && mc.s) {
        const ang = 0.55 * Math.sin(mc.t * 1.3), len = l.len ?? 300;
        const nx = l.x + Math.sin(ang) * len - 90, ny = l.y + Math.cos(ang) * len;
        if (b.onGround && Math.abs(b.y - mc.s.y) < 2 && b.x > mc.s.x && b.x < mc.s.x + mc.s.w) { b.x += nx - mc.s.x; b.y += ny - mc.s.y; }
        mc.s.x = nx; mc.s.y = ny;
      }
      if (l.type === 'bridge' && mc.s) {
        // пепельный мост рушится под горящим Кайром (жар ≥ 2) и возвращается
        const on = b.onGround && Math.abs(b.y - l.y) < 2 && b.x > l.x && b.x < l.x + (l.w ?? 200);
        if (mc.broken === undefined && on && stage >= 2) { mc.broken = -0.45; audio.sfx('crumble'); }
        if (mc.broken !== undefined) {
          mc.broken += dt;
          if (mc.broken > 0 && mc.s.w > 0) { mc.s.w = 0; this.burst(l.x + (l.w ?? 200) / 2, l.y, 26, 0x9a8fa8); }
          if (mc.broken > 4) { mc.broken = undefined; mc.s.w = l.w ?? 200; }
        }
      }
      if (l.type === 'jet') {
        const p = l.period ?? 3, ph = mc.t % p;
        if (Math.abs(ph - (p - 1.6)) < dt) audio.sfx('jetwarn');
        if (Math.abs(ph - (p - 0.8)) < dt) audio.sfx('jet');
        if (ph > p - 0.8 && this.invuln <= 0 && overlap({ x: l.x, y: l.y - 200, w: 90, h: 400 }, { x: b.x, y: b.y - 70, w: 50, h: 130 })) this.hurt(l.x);
      }
      if (l.type === 'secret' && mc.broken === undefined && Math.hypot(b.x - l.x, b.y - 70 - l.y) < 80) {
        mc.broken = 1; const R = run(); R.secrets.push(`${this.h.id}:${l.id}`); audio.sfx('pickup');
        this.toast(`Тайник ${R.secrets.length} из 7`); this.bark('secret:first'); onHit(this.embers, 2); saveRun(R);
      }
    }
  }

  private drawMechs(t: number) {
    const g = this.bridgesG; g.clear();
    for (const mc of this.mechs) {
      const l = mc.l;
      if (l.type === 'bridge' && this.textures.exists('mech_bridge')) {
        const im = (mc.g ??= this.add.image(l.x, l.y, 'mech_bridge').setOrigin(0, 0.2).setDepth(4).setLighting(true)) as unknown as Phaser.GameObjects.Image;
        im.setDisplaySize(l.w ?? 200, im.height * (l.w ?? 200) / im.width * 0.6).setVisible(!!mc.s && mc.s.w > 0);
        if (mc.broken !== undefined && mc.broken < 0) im.setPosition(l.x + Math.sin(t * 60) * 3, l.y); else im.setPosition(l.x, l.y);
        continue;
      }
      if (l.type === 'lift' && mc.s && this.textures.exists('mech_lift')) {
        const im = (mc.g ??= this.add.image(0, 0, 'mech_lift').setOrigin(0, 0.15).setDepth(4).setLighting(true)) as unknown as Phaser.GameObjects.Image;
        im.setDisplaySize(mc.s.w, im.height * mc.s.w / im.width).setPosition(mc.s.x, mc.s.y);
        g.lineStyle(6, 0x2a2438, 1).lineBetween(mc.s.x + 30, 0, mc.s.x + 30, mc.s.y).lineBetween(mc.s.x + mc.s.w - 30, 0, mc.s.x + mc.s.w - 30, mc.s.y);
        continue;
      }
      if (l.type === 'bridge') {
        const k = mc.broken === undefined ? 0 : Phaser.Math.Clamp((mc.broken + 0.45) / 0.45, 0, 1);
        if (mc.s && mc.s.w > 0) {
          const shake = k > 0 ? Math.sin(t * 60) * 3 : 0, w = l.w ?? 200;
          g.fillStyle(0x4a4560, 1).fillRoundedRect(l.x, l.y + shake, w, 36, 10);
          for (let x = l.x + 20; x < l.x + w - 20; x += 46) g.fillStyle(0x2e2a40, 1).fillRect(x, l.y + 6 + shake, 6, 26);
          g.fillStyle(0xc9d3f2, 1).fillRoundedRect(l.x - 6, l.y - 10 + shake, w + 12, 20, 10);
          if (stageOf(this.embers) >= 2) g.fillStyle(0xff7a2a, 0.25 + 0.15 * Math.sin(t * 8)).fillRoundedRect(l.x, l.y - 12, w, 6, 3);
        }
      }
      if (l.type === 'lift' && mc.s) {
        const s = mc.s; g.lineStyle(6, 0x2a2438, 1).lineBetween(s.x + 30, 0, s.x + 30, s.y).lineBetween(s.x + s.w - 30, 0, s.x + s.w - 30, s.y);
        g.fillStyle(0x3e4077, 1).fillRoundedRect(s.x, s.y, s.w, 60, 14); g.fillStyle(0xc9d3f2, 1).fillRoundedRect(s.x, s.y - 6, s.w, 18, 8);
      }
      if (l.type === 'grate' && mc.s) { const s = mc.s; g.fillStyle(0x2a2438, 1).fillRect(s.x, s.y, s.w, 30); for (let x = s.x + 8; x < s.x + s.w; x += 18) g.fillStyle(0x54506e, 1).fillRect(x, s.y + 4, 6, 22); }
      if (l.type === 'brazier' && mc.s) {
        const s = mc.s; g.lineStyle(5, 0x2a2438, 1).lineBetween(l.x, l.y, s.x + 90, s.y);
        g.fillStyle(0x2a2438, 1).fillRoundedRect(s.x, s.y, 180, 34, 12); g.fillStyle(0xff8a2a, 0.9).fillRoundedRect(s.x + 16, s.y - 6, 148, 10, 5);
      }
      if (l.type === 'jet') {
        const p = l.period ?? 3, ph = mc.t % p;
        g.fillStyle(0x2a2438, 1).fillRoundedRect(l.x - 50, l.y - 14, 100, 22, 8);
        if (ph > p - 1.6 && ph < p - 0.8) for (let i = 0; i < 4; i++) g.fillStyle(0x9a8fa8, 0.4).fillCircle(l.x + Math.sin(t * 9 + i) * 20, l.y - 20 - ((t * 120 + i * 20) % 60), 10); // предупреждение
        if (ph > p - 0.8) for (let i = 0; i < 12; i++) g.fillStyle(0xb8b0cc, 0.55).fillCircle(l.x + Math.sin(t * 13 + i) * 26, l.y - ((t * 900 + i * 40) % 400), 18 + i % 3 * 6);
      }
      if (l.type === 'secret' && mc.broken === undefined) {
        this.fx.fillStyle(0xffb43a, 0.25 + 0.1 * Math.sin(t * 4)).fillCircle(l.x, l.y + Math.sin(t * 2) * 8, 34);
        this.fx.fillStyle(0xfff0b0, 0.95).fillCircle(l.x, l.y + Math.sin(t * 2) * 8, 10);
      }
    }
    for (const r of this.rings) {
      const near = Math.hypot(r.x - this.m.x, r.y - (this.m.y - 90)) < this.mp.chainLength;
      for (let i = 0; i < 3; i++) this.fx.lineStyle(10 - i * 3, i ? 0xffc060 : 0xff6a1a, (near ? 0.9 : 0.5) - i * 0.15).strokeCircle(r.x, r.y, 34 + i * 3 + Math.sin(t * 8 + i) * 2);
      this.fx.fillStyle(0xff8a2a, near ? 0.18 : 0.08).fillCircle(r.x, r.y, 70);
    }
  }

  // ---------------------------------------------------------------- босс
  private bossStep(dt: number) {
    const bb = this.boss!, b = this.m;
    stepBoss(bb, dt, b.x, this.h.width);
    if (bb.st === 'strike' && bb.atk === 'slam' && bb.t < 0.02) { audio.sfx('quake'); this.cameras.main.shake(300, 0.008); }
    if (bb.st === 'windup' && bb.t < 0.02) audio.sfx(bb.atk === 'orbs' ? 'ignite' : 'swing3');
    if (this.invuln <= 0 && b.dashT <= 0) for (const z of bossHazards(bb)) if (overlap(z, { x: b.x, y: b.y - 70, w: 50, h: 130 })) { this.hurt(bb.x); break; }
    if (bb.st === 'dead' && bb.t > 2.5 && !this.leaving) this.endGame();
  }

  private bossDead() {
    const R = run(); R.bossDone = true; saveRun(R); audio.sfx('roar'); this.bark('boss:dead');
    this.cameras.main.flash(600, 255, 230, 180);
    this.wave = { x: this.boss!.x, y: this.boss!.y - 100, r: 0 }; this.thawR = 0; for (const l of this.rebL) l.setVisible(true);
    audio.music('ending');
  }

  private endGame() { this.leaving = true; this.cameras.main.fadeOut(800, 255, 240, 210); this.time.delayedCall(850, () => this.scene.start('cutscene', { id: 'CS03', next: 'summary' })); }

  private drawBoss(t: number) {
    const bb = this.boss; if (!bb || !this.bossG) return;
    const g = this.bossG; g.clear();
    const k: string = bb.st === 'walk' ? 'walk' : bb.st === 'windup' || bb.st === 'strike' || bb.st === 'window' ? bb.atk : bb.st === 'phase' ? 'phase' : bb.st === 'dead' ? 'dead' : 'idle';
    const key = `morn_${k}`;
    if (this.textures.exists(key)) {
      if (!this.bossSpr) this.bossSpr = this.add.sprite(bb.x, bb.y, key).setDepth(9).setLighting(true).setScale(1.45);
      const s = this.bossSpr, bm = (bossAnims as Record<string, { ax: number; ay: number }>)[key];
      if (!this.anims.exists(key)) this.anims.create({ key, frames: this.anims.generateFrameNumbers(key), frameRate: k === 'idle' ? 6 : 8, repeat: k === 'idle' || k === 'walk' ? -1 : 0 });
      if (s.anims.currentAnim?.key !== key) s.play(key);
      s.setPosition(bb.x, bb.y).setFlipX(bb.face > 0).setOrigin(bb.face > 0 ? 1 - bm.ax : bm.ax, bm.ay).setTint(bb.hurtT > 0 ? 0xffffff : bb.burn > 0 ? 0xffb080 : 0xffffff);
    } else {
      // временный силуэт Стража (пока листы не нарисованы)
      const c = bb.hurtT > 0 ? 0xffffff : 0x2a1d4a, wind = bb.st === 'windup';
      g.fillStyle(c, 1).fillRoundedRect(bb.x - 80, bb.y - 360, 160, 360, 40);
      g.fillStyle(0x3d2869, 1).fillCircle(bb.x, bb.y - 390, 46);
      g.fillStyle(0xc9a8ff, wind ? 1 : 0.7).fillRect(bb.x + bb.face * 10 - 20, bb.y - 398, 40, 8);
      const sx = bb.x + bb.face * (bb.st === 'strike' ? 220 : 110);
      g.lineStyle(18, 0x140a2a, 1).lineBetween(bb.x + bb.face * 60, bb.y - 220, sx, bb.st === 'strike' && bb.atk === 'slam' ? bb.y - 10 : bb.y - 90);
      g.lineStyle(4, 0xc9a8ff, 0.8).lineBetween(bb.x + bb.face * 60, bb.y - 224, sx, bb.st === 'strike' && bb.atk === 'slam' ? bb.y - 14 : bb.y - 94);
      g.fillStyle(0x05061a, 0.85).fillCircle(bb.x - bb.face * 30, bb.y - 330, bb.phase === 2 ? 110 : 90); // нимб-диск Затмения
      g.lineStyle(4, 0xc9a8ff, 0.7).strokeCircle(bb.x - bb.face * 30, bb.y - 330, bb.phase === 2 ? 112 : 92);
    }
    // замах виден заранее: холодный пульс
    if (bb.st === 'windup') this.fx.fillStyle(0xc9a8ff, 0.18 + 0.12 * Math.sin(t * 30)).fillCircle(bb.x, bb.y - 200, 220);
    if (bb.burn > 0) for (let i = 0; i < 6; i++) this.fx.fillStyle(0xff7a2a, 0.5).fillCircle(bb.x + Math.sin(t * 7 + i) * 70, bb.y - 120 - ((t * 200 + i * 60) % 300), 14);
    if (bb.st === 'strike' && bb.atk === 'slam' && bb.t > 0.45) { this.fx.lineStyle(10, 0xc9a8ff, 0.6).strokeEllipse(bb.x, bb.y, 900 * (bb.t / 0.7), 60); }
    for (const o of bb.orbs) { this.fx.fillStyle(0x05061a, 1).fillCircle(o.x, o.y, 26); this.fx.lineStyle(4, 0xc9a8ff, 0.9).strokeCircle(o.x, o.y, 28); }
    // полоса здоровья Стража
    const hb = this.hud.boss; hb.clear();
    if (bb.st !== 'dead') {
      hb.fillStyle(0x05061a, 0.8).fillRoundedRect(560, 140, 800, 18, 8);
      hb.fillStyle(bb.burn > 0 ? 0xff7a2a : 0x8a7ab8, 1).fillRoundedRect(562, 142, 796 * Math.max(0, bb.hp / C.boss.hp), 14, 7);
    }
  }

  // ---------------------------------------------------------------- переходы и реплики
  private goHall(id: string, from: string) {
    if (this.leaving) return;
    this.leaving = true; const R = run(); R.hall = id; saveRun(R);
    const ex = this.h.live.find((l) => l.type === 'exit' && l.cutscene);
    this.cameras.main.fadeOut(260, 5, 6, 26);
    this.time.delayedCall(270, () => {
      if (ex && from === 'left' && !R.lines.includes(`cs:${ex.cutscene}`)) { R.lines.push(`cs:${ex.cutscene}`); this.scene.start('cutscene', { id: ex.cutscene, next: 'game', hall: id }); }
      else this.scene.restart({ hall: id, from });
    });
  }

  bark(trigger: string) {
    const R = run();
    for (const l of dialog.lines) if (l.trigger === trigger && !R.lines.includes(l.id)) { R.lines.push(l.id); this.queue.push(l.id); }
    this.nextLine();
  }
  private nextLine() {
    if (this.speaking || !this.queue.length) return;
    const id = this.queue.shift()!, l = dialog.lines.find((x) => x.id === id)!, sp = (dialog.speakers as Record<string, { name: string; color: string }>)[l.who];
    this.speaking = true;
    this.hud.name.setText(sp.name).setColor(sp.color); this.hud.sub.setText(l.text);
    this.subT = 1.2 + l.text.length * 0.055;
    let ended = false;
    const finish = () => { if (ended) return; ended = true; this.time.delayedCall(250, () => { this.speaking = false; this.hud.name.setText(''); this.hud.sub.setText(''); this.bark(`after:${id}`); this.nextLine(); }); };
    audio.voice(id, finish);
    this.time.delayedCall(this.subT * 1000 + 600, finish); // субтитры уходят, даже если голоса нет
  }

  private togglePause() {
    this.paused = !this.paused;
    if (this.paused) {
      const el = document.createElement('div'); this.pauseEl = el;
      el.innerHTML = `<div style="position:fixed;inset:0;background:rgba(5,6,26,.72);display:flex;align-items:center;justify-content:center;font:22px Georgia,serif;color:#e8ecff;z-index:10">
        <div style="background:#10122e;border:1px solid #4a50a0;border-radius:14px;padding:28px 36px;min-width:420px">
        <h2 style="margin:0 0 16px;color:#ffc46a">Пауза</h2>
        ${(['master', 'music', 'sfx', 'voice'] as const).map((b) => `<label style="display:block;margin:10px 0">${{ master: 'Общая', music: 'Музыка', sfx: 'Эффекты', voice: 'Голос' }[b]}<br><input data-b="${b}" type="range" min="0" max="1" step="0.05" value="${audio.vol[b]}" style="width:100%"></label>`).join('')}
        <button data-a="go" style="font:inherit;margin:14px 8px 0 0;padding:8px 16px">Продолжить</button><button data-a="menu" style="font:inherit;padding:8px 16px">В меню</button>
        <p style="font-size:15px;color:#a9b0e0">← → бег · пробел прыжок · Shift рывок · X удар · ↓+X удар вниз · V бросок · Q вихрь · C цепь · E лечение</p></div></div>`;
      document.body.appendChild(el);
      el.querySelectorAll('input').forEach((i) => i.addEventListener('input', () => audio.setVol(i.dataset.b as never, Number(i.value))));
      el.querySelector('[data-a=go]')!.addEventListener('click', () => this.togglePause());
      el.querySelector('[data-a=menu]')!.addEventListener('click', () => { this.togglePause(); saveRun(run()); this.scene.start('title'); });
    } else { this.pauseEl?.remove(); this.pauseEl = undefined; }
  }

  // ---------------------------------------------------------------- вид
  private render(alpha: number) {
    const b = this.m, k = this.kair, act = this.act, t = this.time.now / 1000;
    const x = this.prev.x + (b.x - this.prev.x) * alpha, y = this.prev.y + (b.y - this.prev.y) * alpha;
    this.fx.clear();
    if (!act || act.kind === 'runattack') {
      const want: KairAnim = b.dashT > 0 ? 'dash' : b.hook ? 'fall' : !b.onGround ? (b.vy < 0 ? 'jump' : 'fall') : Math.abs(b.vx) > 1 ? 'run' : 'idle';
      if (!(want === 'jump' && k.anim === 'jump')) k.play(want);
    }
    k.stage = stageOf(this.embers);
    k.place(x, y, b.face);
    k.update(1 / 60, b.vx, b.vy, b.dashT > 0);
    k.hook(b.hook ? b.hook.ring : undefined);
    k.ghosts(1 / 60, b.dashT > 0 || (!!act && (act.kind.startsWith('attack') || act.kind === 'downstrike') && act.t > 0.16 && act.t < 0.32));
    k.sprite.setAlpha(this.noHero ? 0 : this.dead > 0 ? 0.15 : this.invuln > 0 ? 0.55 + 0.45 * Math.sin(t * 40) : 1);
    // ступени углей видны на самом Кайре: тление → пламя → огненные крылья (свет и ореол)
    const st = stageOf(this.embers);
    this.heroLight.setPosition(x, y - 100 * KAIR_SCALE).setRadius(380 + st * 90).setIntensity(1.1 + st * 0.35);
    if (st >= 3) this.fx.fillStyle(0xff8a2a, 0.12 + 0.05 * Math.sin(t * 9)).fillEllipse(x - b.face * 30, y - 90, 220, 170);
    const cam = this.cameras.main;
    if (!this.leaving) { cam.scrollX += (x + b.face * 220 - cam.width / 2 - cam.scrollX) * 0.08; cam.scrollY = 0; }
    for (const w of this.wings) w.im.x = w.base - ((cam.scrollX * 0.3) % 120);
    for (const { v } of this.enemies) v.update(t);
    this.drawMechs(t);
    this.drawBoss(t);
    // волна возрождения: маска + огненная кромка
    if (this.wave) {
      const w = this.wave, L = w.x - w.r, Rr = w.x + w.r, H = this.h.height;
      this.thawImg.setPosition(0, 0);
      const r = this.waveRing; r.clear();
      // солнечные лучи на обоих фронтах
      for (const [i, fx] of [[0, Rr], [1, L]] as const) {
        const bm = (this.beams[i] ??= this.add.image(0, 0, 'sunbeam').setOrigin(0.5, 0).setBlendMode(Phaser.BlendModes.ADD).setDepth(7).setScale(2.2, 1.35));
        bm.setPosition(fx, -40).setRotation(i ? 0.22 : -0.22).setAlpha(0.85 + 0.15 * Math.sin(t * 7)).setVisible(fx > -400 && fx < this.h.width + 400);
        for (let k = 0; k < 3; k++) r.fillStyle(0xffe9a0, 0.7).fillCircle(fx + (Math.random() - 0.5) * 120, Math.random() * H, 3 + Math.random() * 4);
      }
    }
    for (const a of this.altars) if (a.light) a.light.setIntensity(1.25 + Math.sin(t * 11) * 0.15);
    // Чирик летит впереди
    if (this.npc) {
      const n = this.npc, tx = x + b.face * 140, ty = y - 210 * KAIR_SCALE - 40;
      n.x += (tx - n.x) * 0.04; n.y += (ty - n.y) * 0.04;
      if (n.g instanceof Phaser.GameObjects.Sprite) {
        if (!n.g.anims.isPlaying) n.g.play('en_chirik_move');
        n.g.setPosition(n.x, n.y + Math.sin(t * 3) * 6).setFlipX(b.face < 0);
      } else {
        const g = n.g as Phaser.GameObjects.Graphics; g.clear();
        const fl = Math.sin(t * 18) * 8;
        g.fillStyle(0x8a8496, 1).fillEllipse(n.x, n.y + Math.sin(t * 3) * 6, 46, 38);
        g.fillStyle(0x6e6683, 1).fillTriangle(n.x - 6, n.y - 4, n.x - 34, n.y - 18 - fl, n.x - 10, n.y + 10);
        g.fillStyle(0xffb43a, 0.9).fillCircle(n.x + 4, n.y + 6, 6); g.fillStyle(0x1a1430, 1).fillCircle(n.x + 12, n.y - 6, 4);
      }
    }
    // HUD: три пера здоровья и тонкая полоса углей
    const hp = this.hud.hp; hp.clear();
    for (let i = 0; i < C.hero.hp; i++) {
      const on = i < run().hp;
      hp.fillStyle(on ? 0xffa23a : 0x2a2440, 1).fillEllipse(60 + i * 46, 60, 22, 46);
      if (on) hp.fillStyle(0xfff0b0, 1).fillEllipse(60 + i * 46, 64, 8, 26);
    }
    hp.lineStyle(3, 0xd9a441, 0.9).strokeRect(40, 100, 180, 6);
    hp.fillStyle(st >= 3 ? 0xffe9a0 : 0xff8a2a, 1).fillRect(41, 101, 178 * this.embers.v / 100, 4);
    for (const s of C.embers.stage) hp.fillStyle(0x10122e, 1).fillRect(40 + 180 * s / 100 - 1, 98, 2, 10);
    botTimes[this.h.id] = (botTimes[this.h.id] ?? 0) + 1 / 60;
    window.__metrics = { completed: run().bossDone, events: [], stuck: botLog, times: botTimes, hall: this.h.id, hp: run().hp, embers: Math.round(this.embers.v), x: Math.round(b.x), y: Math.round(b.y),
      lit: run().lit.length, secrets: run().secrets.length, hurtCount: this.hurtCount, bossSt: this.boss?.st, burn: this.boss ? Math.round(this.boss.burn * 10) / 10 : 0, deaths: run().deaths, enemies: this.enemies.filter((e) => e.e.alive).length, boss: this.boss ? this.boss.hp : -1, double: b.canDouble };
  }

  // ---------------------------------------------------------------- утилиты
  private floorAt(x: number) {
    let best = this.h.spawn.y;
    for (const s of this.h.solids) if (x > s.x && x < s.x + s.w && (best === this.h.spawn.y || s.y < best)) best = s.y;
    return best;
  }
  private spark(x: number, y: number, col: number) {
    const p = this.add.particles(x, y, 'softdot', { speed: { min: 200, max: 520 }, lifespan: 380, scale: { start: 0.6, end: 0 }, tint: col, blendMode: 'ADD', emitting: false }).setDepth(21);
    p.explode(18); this.time.delayedCall(500, () => p.destroy());
  }
  private burst(x: number, y: number, n: number, col = 0xffb43a) {
    const p = this.add.particles(x, y, 'flame', { speed: { min: 80, max: 300 }, lifespan: 600, scale: { start: 0.6, end: 0 }, alpha: { start: 0.8, end: 0 }, tint: col, blendMode: 'ADD', emitting: false }).setDepth(21);
    p.explode(n); this.time.delayedCall(700, () => p.destroy());
  }
  // естественное оттаивание: мягкие пятна тепла расползаются от алтаря, сначала по верхам опор и предметам,
  // потом заливают камень вниз и фон; край рваный и мягкий (накопительная маска, без перерисовки кадра)
  private thawStamp(w: { x: number; r: number }) {
    const MS = 4, T = this.thawTex, H = this.h.height, r0 = this.thawR, r1 = w.r;
    if (r1 - r0 < 45) return; // штампуем порциями — меньше команд рисования
    this.thawR = r1;
    const stamp = (x: number, y: number, size: number, a = 1) => T.stamp('softdot', undefined, x / MS, y / MS, { scale: size / 32 / MS * 2, alpha: a });
    for (const side of [1, -1]) {
      const a0 = w.x + side * r0, a1 = w.x + side * r1;
      const lo = Math.min(a0, a1), hi = Math.max(a0, a1);
      // фронт: опоры и предметы оттаивают первыми (верхний край — там, где был пепел)
      for (const o of this.reviveObjs) {
        if (o.x + o.w < lo - 120 || o.x > hi + 120) continue;
        const n = Math.max(2, Math.round(o.w / 90));
        for (let k = 0; k < n; k++) stamp(o.x + Math.random() * o.w, o.y + 30 + Math.random() * 60, 90 + Math.random() * 90);
      }
      // за фронтом: тепло стекает вниз по кладке и заливает фон (с отставанием — естественный порядок)
      for (const [lag, n, y0, y1, sz] of [[260, 10, 0, H, 160], [600, 8, 0, H, 260], [1100, 6, 0, H, 420]] as const) {
        const c0 = w.x + side * Math.max(0, r0 - lag), c1 = w.x + side * Math.max(0, r1 - lag);
        if (c0 === c1) continue;
        for (let k = 0; k < n; k++) stamp(Math.min(c0, c1) + Math.random() * Math.abs(c1 - c0) + (Math.random() - 0.5) * 120, y0 + Math.random() * (y1 - y0), sz * (0.7 + Math.random() * 0.6));
      }
    }
    // сверху по объектам тянется ещё и рост вниз: каждые 120 px фронта — пятна ниже верха
    for (const o of this.reviveObjs) {
      const near = o.x > w.x ? o.x - w.x : o.x + o.w < w.x ? w.x - (o.x + o.w) : 0;
      const grow = (r1 - near) / 400; if (grow <= 0 || grow > 1.2) continue;
      stamp(o.x + Math.random() * o.w, o.y + Math.min(o.h, grow * o.h), 120 + Math.random() * 80);
    }
    T.render(); // Phaser 4: команды текстуры выполняются только по render()
  }

  private makeTextures() {
    if (!this.textures.exists('sunbeam')) {
      const cv = this.textures.createCanvas('sunbeam', 256, 1024)!; const c = cv.getContext();
      const gx = c.createLinearGradient(0, 0, 256, 0);
      gx.addColorStop(0, 'rgba(255,190,90,0)'); gx.addColorStop(0.35, 'rgba(255,200,110,0.35)'); gx.addColorStop(0.5, 'rgba(255,248,215,0.9)');
      gx.addColorStop(0.65, 'rgba(255,200,110,0.35)'); gx.addColorStop(1, 'rgba(255,190,90,0)');
      c.fillStyle = gx; c.fillRect(0, 0, 256, 1024);
      c.globalCompositeOperation = 'destination-in';
      const gy = c.createLinearGradient(0, 0, 0, 1024); gy.addColorStop(0, 'rgba(0,0,0,0.2)'); gy.addColorStop(0.3, 'rgba(0,0,0,1)'); gy.addColorStop(1, 'rgba(0,0,0,0.6)');
      c.fillStyle = gy; c.fillRect(0, 0, 256, 1024); cv.refresh();
    }
    if (!this.textures.exists('softdot')) {
      const dot = this.make.graphics({}, false);
      for (let i = 16; i > 0; i--) dot.fillStyle(0xffffff, 0.06 + (16 - i) * 0.012).fillCircle(16, 16, i);
      dot.generateTexture('softdot', 32, 32);
    }
    if (!this.textures.exists('flame')) {
      const cv = this.textures.createCanvas('flame', 48, 80)!; const c = cv.getContext();
      const gr = c.createRadialGradient(24, 58, 2, 24, 50, 30);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.8, 'rgba(255,255,255,0.95)'); gr.addColorStop(1, 'rgba(255,255,255,0.55)');
      c.fillStyle = gr; c.beginPath(); c.moveTo(24, 2);
      c.bezierCurveTo(40, 30, 46, 50, 40, 66); c.bezierCurveTo(34, 80, 14, 80, 8, 66); c.bezierCurveTo(2, 50, 8, 30, 24, 2); c.fill(); cv.refresh();
    }
  }
  private makeFire(x: number, y: number, s: number) {
    const e = this.add.particles(x, y, 'flame', {
      x: { min: -50 * s, max: 50 * s }, speedY: { min: -420 * s, max: -240 * s }, speedX: { min: -25, max: 25 }, lifespan: { min: 450, max: 800 },
      scale: { start: 1.7 * s, end: 0.3 * s }, alpha: { start: 0.85, end: 0 }, rotate: { min: -12, max: 12 },
      color: [0xffb43a, 0xff8a24, 0xff6a1a, 0xc23a12, 0x7a1a08], colorEase: 'sine.in', frequency: 18, quantity: 2, emitting: false,
    }).setDepth(5);
    return e;
  }
}
