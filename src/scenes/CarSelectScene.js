import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, PLAYER_CARS, CAR_COLORS } from '../config.js';

export default class CarSelectScene extends Phaser.Scene {
  constructor() {
    super({ key: 'CarSelectScene' });
  }

  init(data) {
    this.gameMode = data.mode || 'single';
    this.player1Selection = { car: null, color: null, ready: false };
    this.player2Selection = { car: null, color: null, ready: false };
  }

  create() {
    // Background
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x1a1a2e);

    // Title
    const title = this.gameMode === 'single' ? 'SELECT YOUR CAR' : 'SELECT YOUR CARS';
    this.add.text(GAME_WIDTH / 2, 40, title, {
      fontSize: '36px',
      fontFamily: 'Arial Black',
      color: '#ffffff'
    }).setOrigin(0.5);

    if (this.gameMode === 'single') {
      this.createSinglePlayerSelect();
    } else {
      this.createTwoPlayerSelect();
    }

    // Back button
    this.createBackButton();

    // Fullscreen toggle
    this.input.keyboard.on('keydown-F', () => {
      if (this.scale.isFullscreen) {
        this.scale.stopFullscreen();
      } else {
        this.scale.startFullscreen();
      }
    });
  }

  createSinglePlayerSelect() {
    const cars = Object.entries(PLAYER_CARS);
    const startX = 100;
    const spacing = (GAME_WIDTH - 200) / (cars.length - 1);

    // Car selection
    this.add.text(GAME_WIDTH / 2, 90, 'Choose Car:', {
      fontSize: '20px',
      fontFamily: 'Arial',
      color: '#aaaaaa'
    }).setOrigin(0.5);

    cars.forEach(([key, car], index) => {
      const x = startX + index * spacing;
      this.createCarOption(x, 180, key, car, 1);
    });

    // Color selection
    this.add.text(GAME_WIDTH / 2, 300, 'Choose Color:', {
      fontSize: '20px',
      fontFamily: 'Arial',
      color: '#aaaaaa'
    }).setOrigin(0.5);

    const colorStartX = 150;
    const colorSpacing = (GAME_WIDTH - 300) / (CAR_COLORS.length - 1);

    CAR_COLORS.forEach((color, index) => {
      const x = colorStartX + index * colorSpacing;
      this.createColorOption(x, 370, color, 1);
    });

    // Start button
    this.startButton = this.createStartButton(GAME_WIDTH / 2, 500, 'START RACE', () => {
      if (this.player1Selection.car && this.player1Selection.color) {
        this.scene.start('SinglePlayerScene', {
          player1: this.player1Selection
        });
      }
    });
    this.startButton.setAlpha(0.5);

    // Controls hint
    this.add.text(GAME_WIDTH / 2, 560, 'Controls: WASD or Arrow Keys', {
      fontSize: '16px',
      fontFamily: 'Arial',
      color: '#666666'
    }).setOrigin(0.5);
  }

  createTwoPlayerSelect() {
    // Player 1 section (left)
    this.add.text(GAME_WIDTH / 4, 70, 'PLAYER 1', {
      fontSize: '24px',
      fontFamily: 'Arial Black',
      color: '#4488ff'
    }).setOrigin(0.5);

    this.add.text(GAME_WIDTH / 4, 95, '(WASD)', {
      fontSize: '14px',
      fontFamily: 'Arial',
      color: '#666666'
    }).setOrigin(0.5);

    // Player 2 section (right)
    this.add.text((GAME_WIDTH * 3) / 4, 70, 'PLAYER 2', {
      fontSize: '24px',
      fontFamily: 'Arial Black',
      color: '#ff4444'
    }).setOrigin(0.5);

    this.add.text((GAME_WIDTH * 3) / 4, 95, '(Arrow Keys)', {
      fontSize: '14px',
      fontFamily: 'Arial',
      color: '#666666'
    }).setOrigin(0.5);

    // Divider
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, 4, GAME_HEIGHT - 100, 0x444444);

    // Car options for both players
    const cars = Object.entries(PLAYER_CARS);

    // Player 1 cars
    cars.forEach(([key, car], index) => {
      const x = 60 + index * 90;
      this.createCarOption(x, 170, key, car, 1, 0.7);
    });

    // Player 2 cars
    cars.forEach(([key, car], index) => {
      const x = GAME_WIDTH / 2 + 60 + index * 90;
      this.createCarOption(x, 170, key, car, 2, 0.7);
    });

    // Color options
    const colorsPerRow = 4;
    const colorSpacing = 80;

    // Player 1 colors
    CAR_COLORS.forEach((color, index) => {
      const row = Math.floor(index / colorsPerRow);
      const col = index % colorsPerRow;
      const x = 80 + col * colorSpacing;
      const y = 320 + row * 60;
      this.createColorOption(x, y, color, 1);
    });

    // Player 2 colors
    CAR_COLORS.forEach((color, index) => {
      const row = Math.floor(index / colorsPerRow);
      const col = index % colorsPerRow;
      const x = GAME_WIDTH / 2 + 80 + col * colorSpacing;
      const y = 320 + row * 60;
      this.createColorOption(x, y, color, 2);
    });

    // Ready buttons
    this.p1ReadyBtn = this.createReadyButton(GAME_WIDTH / 4, 480, 1);
    this.p2ReadyBtn = this.createReadyButton((GAME_WIDTH * 3) / 4, 480, 2);

    // Start game text
    this.waitingText = this.add.text(GAME_WIDTH / 2, 550, 'Both players must be ready...', {
      fontSize: '18px',
      fontFamily: 'Arial',
      color: '#888888'
    }).setOrigin(0.5);
  }

  createCarOption(x, y, key, car, player, scale = 1) {
    const container = this.add.container(x, y);

    // Car preview rectangle
    const carPreview = this.add.rectangle(0, 0, car.width * scale, car.height * scale, car.color);
    carPreview.setStrokeStyle(2, 0x666666);

    // Windshield
    const windshield = this.add.rectangle(0, -car.height * scale * 0.2, car.width * scale * 0.7, car.height * scale * 0.2, 0x87ceeb, 0.6);

    // Car name
    const name = this.add.text(0, car.height * scale / 2 + 15, car.name.split(' ')[0], {
      fontSize: `${12 * scale}px`,
      fontFamily: 'Arial',
      color: '#ffffff'
    }).setOrigin(0.5);

    // Stats
    const stats = this.add.text(0, car.height * scale / 2 + 30, `Acc:${car.acceleration} Top:${car.topSpeed}`, {
      fontSize: `${9 * scale}px`,
      fontFamily: 'Arial',
      color: '#888888'
    }).setOrigin(0.5);

    container.add([carPreview, windshield, name, stats]);
    container.setSize(car.width * scale + 20, car.height * scale + 60);
    container.setInteractive({ useHandCursor: true });

    container.on('pointerdown', () => {
      this.selectCar(player, key);
      this.highlightCarSelection(player, container);
    });

    container.on('pointerover', () => {
      carPreview.setStrokeStyle(3, 0x88ff88);
    });

    container.on('pointerout', () => {
      const selection = player === 1 ? this.player1Selection : this.player2Selection;
      if (selection.car !== key) {
        carPreview.setStrokeStyle(2, 0x666666);
      }
    });

    // Store reference
    if (!this.carContainers) this.carContainers = { 1: [], 2: [] };
    this.carContainers[player].push({ container, key, carPreview });

    return container;
  }

  createColorOption(x, y, color, player) {
    const circle = this.add.circle(x, y, 20, color.hex);
    circle.setStrokeStyle(2, 0x666666);
    circle.setInteractive({ useHandCursor: true });

    circle.on('pointerdown', () => {
      this.selectColor(player, color);
      this.highlightColorSelection(player, circle);
    });

    circle.on('pointerover', () => {
      circle.setStrokeStyle(3, 0xffffff);
    });

    circle.on('pointerout', () => {
      const selection = player === 1 ? this.player1Selection : this.player2Selection;
      if (!selection.color || selection.color.hex !== color.hex) {
        circle.setStrokeStyle(2, 0x666666);
      }
    });

    // Store reference
    if (!this.colorCircles) this.colorCircles = { 1: [], 2: [] };
    this.colorCircles[player].push({ circle, color });

    return circle;
  }

  selectCar(player, carKey) {
    if (player === 1) {
      this.player1Selection.car = carKey;
      this.player1Selection.ready = false;
    } else {
      this.player2Selection.car = carKey;
      this.player2Selection.ready = false;
    }
    this.updateStartButton();
  }

  selectColor(player, color) {
    if (player === 1) {
      this.player1Selection.color = color;
      this.player1Selection.ready = false;
    } else {
      this.player2Selection.color = color;
      this.player2Selection.ready = false;
    }
    this.updateStartButton();
  }

  highlightCarSelection(player, selectedContainer) {
    if (this.carContainers && this.carContainers[player]) {
      this.carContainers[player].forEach(({ carPreview, container }) => {
        if (container === selectedContainer) {
          carPreview.setStrokeStyle(3, 0x00ff00);
        } else {
          carPreview.setStrokeStyle(2, 0x666666);
        }
      });
    }
  }

  highlightColorSelection(player, selectedCircle) {
    if (this.colorCircles && this.colorCircles[player]) {
      this.colorCircles[player].forEach(({ circle }) => {
        if (circle === selectedCircle) {
          circle.setStrokeStyle(3, 0x00ff00);
        } else {
          circle.setStrokeStyle(2, 0x666666);
        }
      });
    }
  }

  updateStartButton() {
    if (this.gameMode === 'single') {
      const ready = this.player1Selection.car && this.player1Selection.color;
      if (this.startButton) {
        this.startButton.setAlpha(ready ? 1 : 0.5);
      }
    } else {
      // Update ready button states
      if (this.p1ReadyBtn) {
        const p1CanReady = this.player1Selection.car && this.player1Selection.color;
        this.p1ReadyBtn.setAlpha(p1CanReady ? 1 : 0.5);
      }
      if (this.p2ReadyBtn) {
        const p2CanReady = this.player2Selection.car && this.player2Selection.color;
        this.p2ReadyBtn.setAlpha(p2CanReady ? 1 : 0.5);
      }
    }
  }

  createReadyButton(x, y, player) {
    const container = this.add.container(x, y);

    const bg = this.add.rectangle(0, 0, 150, 50, 0x444444);
    bg.setStrokeStyle(2, 0x666666);

    const text = this.add.text(0, 0, 'READY', {
      fontSize: '20px',
      fontFamily: 'Arial',
      color: '#ffffff'
    }).setOrigin(0.5);

    container.add([bg, text]);
    container.setSize(150, 50);
    container.setInteractive({ useHandCursor: true });
    container.setAlpha(0.5);

    container.on('pointerdown', () => {
      const selection = player === 1 ? this.player1Selection : this.player2Selection;
      if (selection.car && selection.color) {
        selection.ready = !selection.ready;
        bg.setFillStyle(selection.ready ? 0x00aa00 : 0x444444);
        text.setText(selection.ready ? 'READY!' : 'READY');
        this.checkBothReady();
      }
    });

    return container;
  }

  checkBothReady() {
    if (this.player1Selection.ready && this.player2Selection.ready) {
      this.waitingText.setText('Starting in 3...');
      this.waitingText.setColor('#00ff00');

      let count = 3;
      this.time.addEvent({
        delay: 1000,
        repeat: 2,
        callback: () => {
          count--;
          if (count > 0) {
            this.waitingText.setText(`Starting in ${count}...`);
          } else {
            this.scene.start('TwoPlayerScene', {
              player1: this.player1Selection,
              player2: this.player2Selection
            });
          }
        }
      });
    } else {
      this.waitingText.setText('Both players must be ready...');
      this.waitingText.setColor('#888888');
    }
  }

  createStartButton(x, y, text, callback) {
    const container = this.add.container(x, y);

    const bg = this.add.rectangle(0, 0, 200, 60, 0x228b22);
    bg.setStrokeStyle(2, 0x32cd32);

    const label = this.add.text(0, 0, text, {
      fontSize: '24px',
      fontFamily: 'Arial Black',
      color: '#ffffff'
    }).setOrigin(0.5);

    container.add([bg, label]);
    container.setSize(200, 60);
    container.setInteractive({ useHandCursor: true });

    container.on('pointerover', () => {
      bg.setFillStyle(0x32cd32);
    });

    container.on('pointerout', () => {
      bg.setFillStyle(0x228b22);
    });

    container.on('pointerdown', callback);

    return container;
  }

  createBackButton() {
    const backBtn = this.add.text(50, 30, '< BACK', {
      fontSize: '18px',
      fontFamily: 'Arial',
      color: '#888888'
    }).setOrigin(0.5);

    backBtn.setInteractive({ useHandCursor: true });

    backBtn.on('pointerover', () => {
      backBtn.setColor('#ffffff');
    });

    backBtn.on('pointerout', () => {
      backBtn.setColor('#888888');
    });

    backBtn.on('pointerdown', () => {
      this.scene.start('MenuScene');
    });
  }
}
