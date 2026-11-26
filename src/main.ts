import Phaser from 'phaser';
import { HelloScene } from './scenes/HelloScene';
import { HallScene } from './scenes/HallScene';
import { GameScene } from './scenes/GameScene';
import { CutsceneScene, SummaryScene, TitleScene } from './scenes/MetaScenes';
import { MoveGym } from './gyms/MoveGym';
import { newRun, setRun } from './core/save';
import { HALLS, ORDER } from './data/halls/index';

declare global {
  interface Window { __GAME__?: { ready: boolean } & Record<string, unknown>; __metrics?: Record<string, unknown> }
}

window.__metrics = { completed: false, events: [] };
const q = new URLSearchParams(location.search);
const SCENE = q.get('scene') ?? '';
// сцена настройки: игра слева, панель чисел справа (400 px)
if (SCENE === 'move') document.getElementById('game')!.style.width = 'calc(100% - 400px)';

// отладочный старт: ?room=<зал> выдаёт способности, собранные по пути; &lit=1 зажигает все алтари
const room = q.get('room');
if (room && HALLS[room]) {
  const r = newRun(); r.hall = room;
  const before = ORDER.slice(0, ORDER.indexOf(room));
  if (before.includes('r5')) r.abilities.push('double');
  for (const h of before) for (const l of HALLS[h].live) if (l.type === 'altar') { r.lit.push(l.id!); r.altar = { hall: h, x: l.x, y: l.y }; }
  if (q.get('lit') === '1') for (const h of ORDER) for (const l of HALLS[h].live) if (l.type === 'altar' && !r.lit.includes(l.id!)) r.lit.push(l.id!);
  r.lines.push(...['cs:CS02']);
  setRun(r);
}

const scenes: Record<string, Phaser.Types.Scenes.SceneType[]> = {
  hello: [HelloScene], move: [MoveGym], hall: [HallScene],
  game: [GameScene, CutsceneScene, SummaryScene, TitleScene],
  cutscene: [CutsceneScene, GameScene, SummaryScene, TitleScene],
};
const list = room ? scenes.game : scenes[SCENE] ?? [TitleScene, CutsceneScene, GameScene, SummaryScene];
if (SCENE === 'cutscene') window.addEventListener('load', () => {});

new Phaser.Game({
  type: Phaser.WEBGL,
  parent: 'game',
  width: 1920,
  height: 1080,
  backgroundColor: '#0b0d1e',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  render: { preserveDrawingBuffer: true },
  input: { gamepad: true },
  scene: list,
  callbacks: { postBoot: (g) => { if (SCENE === 'cutscene') g.scene.start('cutscene', { id: q.get('id') ?? 'CS01', next: 'title' }); } },
});
