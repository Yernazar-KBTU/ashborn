import Phaser from 'phaser';
import { HelloScene } from './scenes/HelloScene';

declare global {
  interface Window { __GAME__?: { ready: boolean }; __metrics?: Record<string, unknown> }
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
  scene: [HelloScene],
});
