import Phaser from 'phaser';
import { HelloScene } from './scenes/HelloScene';
import { HallScene } from './scenes/HallScene';
import { MoveGym } from './gyms/MoveGym';

declare global {
  interface Window { __GAME__?: { ready: boolean } & Record<string, unknown>; __metrics?: Record<string, unknown> }
}

window.__metrics = { completed: false, events: [] };
const SCENE = new URLSearchParams(location.search).get('scene') ?? '';
// сцена настройки: игра слева, панель чисел справа (400 px)
if (SCENE === 'move') document.getElementById('game')!.style.width = 'calc(100% - 400px)';

new Phaser.Game({
  type: Phaser.WEBGL,
  parent: 'game',
  width: 1920,
  height: 1080,
  backgroundColor: '#0b0d1e',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  render: { preserveDrawingBuffer: true },
  scene: ({ hello: [HelloScene], move: [MoveGym] } as Record<string, Phaser.Types.Scenes.SceneType[]>)[SCENE] ?? [HallScene],
});
