import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from './config.js';
import MenuScene from './scenes/MenuScene.js';
import CarSelectScene from './scenes/CarSelectScene.js';
import SinglePlayerScene from './scenes/SinglePlayerScene.js';
import TwoPlayerScene from './scenes/TwoPlayerScene.js';

const config = {
  type: Phaser.AUTO,
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  parent: 'game-container',
  backgroundColor: '#1a1a2e',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    fullscreenTarget: 'game-container'
  },
  physics: {
    default: 'arcade',
    arcade: {
      debug: false
    }
  },
  scene: [MenuScene, CarSelectScene, SinglePlayerScene, TwoPlayerScene]
};

const game = new Phaser.Game(config);

// Handle window resize for responsiveness
window.addEventListener('resize', () => {
  game.scale.refresh();
});
