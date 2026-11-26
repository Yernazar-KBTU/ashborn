import Phaser from 'phaser';
import { HelloScene } from './scenes/HelloScene';
import { HallScene } from './scenes/HallScene';

declare global {
  interface Window { __GAME__?: { ready: boolean } & Record<string, unknown>; __metrics?: Record<string, unknown> }
}

window.__metrics = { completed: false, events: [] };

new Phaser.Game({
  type: Phaser.WEBGL,
  parent: 'game',
  width: 1920,
  height: 1080,
  backgroundColor: '#0b0d1e',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  render: { preserveDrawingBuffer: true },
  scene: new URLSearchParams(location.search).get('scene') === 'hello' ? [HelloScene] : [HallScene],
});
