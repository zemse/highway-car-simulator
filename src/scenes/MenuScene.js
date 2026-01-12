import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, STORAGE_KEYS } from '../config.js';
import { audioManager } from '../utils/AudioManager.js';

export default class MenuScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MenuScene' });
  }

  create() {
    // Initialize audio on first interaction
    this.input.once('pointerdown', () => {
      audioManager.init();
    });
    // Background gradient effect
    this.createBackground();

    // Title
    this.add.text(GAME_WIDTH / 2, 100, 'HIGHWAY RACING', {
      fontSize: '48px',
      fontFamily: 'Arial Black',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 6
    }).setOrigin(0.5);

    // Subtitle
    this.add.text(GAME_WIDTH / 2, 160, 'Choose your mode', {
      fontSize: '24px',
      fontFamily: 'Arial',
      color: '#aaaaaa'
    }).setOrigin(0.5);

    // Single Player Button
    this.createButton(GAME_WIDTH / 2, 280, 'SINGLE PLAYER', () => {
      this.scene.start('CarSelectScene', { mode: 'single' });
    });

    // Two Player Button
    this.createButton(GAME_WIDTH / 2, 360, 'TWO PLAYERS', () => {
      this.scene.start('CarSelectScene', { mode: 'two' });
    });

    // High Scores display
    this.displayHighScores();

    // Fullscreen button
    this.createFullscreenButton();

    // Controls info
    this.add.text(GAME_WIDTH / 2, 520, 'Single: WASD or Arrow Keys | F = Fullscreen', {
      fontSize: '16px',
      fontFamily: 'Arial',
      color: '#888888'
    }).setOrigin(0.5);

    this.add.text(GAME_WIDTH / 2, 545, 'Two Players: P1 = WASD | P2 = Arrow Keys', {
      fontSize: '16px',
      fontFamily: 'Arial',
      color: '#888888'
    }).setOrigin(0.5);

    // Fullscreen keyboard shortcut
    this.input.keyboard.on('keydown-F', () => {
      this.toggleFullscreen();
    });

    // Animated cars on road preview
    this.createRoadPreview();
  }

  createBackground() {
    const graphics = this.add.graphics();

    // Dark gradient background
    for (let i = 0; i < GAME_HEIGHT; i++) {
      const color = Phaser.Display.Color.Interpolate.ColorWithColor(
        { r: 26, g: 26, b: 46 },
        { r: 15, g: 15, b: 30 },
        GAME_HEIGHT,
        i
      );
      graphics.lineStyle(1, Phaser.Display.Color.GetColor(color.r, color.g, color.b));
      graphics.lineBetween(0, i, GAME_WIDTH, i);
    }
  }

  createButton(x, y, text, callback) {
    const button = this.add.container(x, y);

    const bg = this.add.rectangle(0, 0, 280, 60, 0x444444, 0.8);
    bg.setStrokeStyle(2, 0x666666);

    const label = this.add.text(0, 0, text, {
      fontSize: '24px',
      fontFamily: 'Arial',
      color: '#ffffff'
    }).setOrigin(0.5);

    button.add([bg, label]);
    button.setSize(280, 60);
    button.setInteractive({ useHandCursor: true });

    button.on('pointerover', () => {
      bg.setFillStyle(0x555555, 1);
      bg.setStrokeStyle(3, 0x88ff88);
      this.tweens.add({
        targets: button,
        scaleX: 1.05,
        scaleY: 1.05,
        duration: 100
      });
    });

    button.on('pointerout', () => {
      bg.setFillStyle(0x444444, 0.8);
      bg.setStrokeStyle(2, 0x666666);
      this.tweens.add({
        targets: button,
        scaleX: 1,
        scaleY: 1,
        duration: 100
      });
    });

    button.on('pointerdown', () => {
      this.playClickSound();
      callback();
    });

    return button;
  }

  displayHighScores() {
    const scores = this.getHighScores();

    this.add.text(GAME_WIDTH / 2, 440, 'HIGH SCORES', {
      fontSize: '20px',
      fontFamily: 'Arial',
      color: '#ffcc00'
    }).setOrigin(0.5);

    if (scores.length > 0) {
      const topScore = scores[0];
      this.add.text(GAME_WIDTH / 2, 470, `Best Distance: ${topScore.distance}m`, {
        fontSize: '16px',
        fontFamily: 'Arial',
        color: '#ffffff'
      }).setOrigin(0.5);
    } else {
      this.add.text(GAME_WIDTH / 2, 470, 'No scores yet!', {
        fontSize: '16px',
        fontFamily: 'Arial',
        color: '#888888'
      }).setOrigin(0.5);
    }
  }

  getHighScores() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.HIGH_SCORES);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      return [];
    }
  }

  createRoadPreview() {
    // Small road animation at the bottom
    const roadY = GAME_HEIGHT - 30;
    const roadGraphics = this.add.graphics();

    // Road base
    roadGraphics.fillStyle(0x333333);
    roadGraphics.fillRect(0, roadY - 20, GAME_WIDTH, 40);

    // Lane markings
    this.roadLines = [];
    for (let i = 0; i < 10; i++) {
      const line = this.add.rectangle(i * 100, roadY, 40, 4, 0xffffff);
      this.roadLines.push(line);
    }

    // Animate road lines
    this.time.addEvent({
      delay: 50,
      callback: () => {
        this.roadLines.forEach(line => {
          line.x -= 3;
          if (line.x < -50) {
            line.x = GAME_WIDTH + 50;
          }
        });
      },
      loop: true
    });
  }

  playClickSound() {
    audioManager.playClick();
  }

  createFullscreenButton() {
    const btn = this.add.container(GAME_WIDTH - 50, 30);

    const bg = this.add.rectangle(0, 0, 80, 30, 0x333333, 0.8);
    bg.setStrokeStyle(1, 0x666666);

    this.fullscreenLabel = this.add.text(0, 0, '[ ] Full', {
      fontSize: '14px',
      fontFamily: 'Arial',
      color: '#ffffff'
    }).setOrigin(0.5);

    btn.add([bg, this.fullscreenLabel]);
    btn.setSize(80, 30);
    btn.setInteractive({ useHandCursor: true });

    btn.on('pointerover', () => bg.setFillStyle(0x555555, 1));
    btn.on('pointerout', () => bg.setFillStyle(0x333333, 0.8));
    btn.on('pointerdown', () => {
      this.toggleFullscreen();
    });

    // Update button text based on fullscreen state
    this.scale.on('enterfullscreen', () => {
      this.fullscreenLabel.setText('[X] Full');
    });
    this.scale.on('leavefullscreen', () => {
      this.fullscreenLabel.setText('[ ] Full');
    });
  }

  toggleFullscreen() {
    if (this.scale.isFullscreen) {
      this.scale.stopFullscreen();
    } else {
      this.scale.startFullscreen();
    }
  }
}
