import Phaser from 'phaser';
import {
  GAME_WIDTH, GAME_HEIGHT, LANE_WIDTH, ROAD_WIDTH, LANES,
  PLAYER_CARS, CIVILIAN_VEHICLES, SPEED_SCALE, STORAGE_KEYS
} from '../config.js';
import { audioManager } from '../utils/AudioManager.js';
import { createPerspectiveRenderer } from '../utils/PerspectiveRenderer.js';

export default class SinglePlayerScene extends Phaser.Scene {
  constructor() {
    super({ key: 'SinglePlayerScene' });
  }

  init(data) {
    this.playerConfig = data.player1;
    this.playerSpeed = 80; // Starting speed in kmph
    this.distance = 0;
    this.worldY = 0;
    this.gameOver = false;
    this.civilians = [];
    this.lastCivilianSpawn = 0;

    // Player position in world space
    this.playerWorldX = 0; // -100 = left lane, 0 = middle, 100 = right lane
    this.playerLaneOffset = 0; // For smooth lane visualization

    // Road animation offset
    this.roadOffset = 0;
  }

  create() {
    // Initialize perspective renderer with longer draw distance
    this.perspective = createPerspectiveRenderer(this, {
      width: GAME_WIDTH,
      height: GAME_HEIGHT,
      horizon: 0.32,
      roadWidth: 600,
      numLanes: 3,
      fishEyeStrength: 0.4,
      drawDistance: 500
    });
    this.perspective.init();

    // Create civilian vehicles group
    this.civilianGroup = [];

    // Set up controls
    this.setupControls();

    // Create dashboard/hood view
    this.createDashboard();

    // UI
    this.createUI();

    // Spawn initial civilians (fewer vehicles)
    for (let i = 0; i < 3; i++) {
      this.spawnCivilian(60 + i * 60);
    }
  }

  createDashboard() {
    // Dashboard container at bottom of screen
    this.dashboard = this.add.container(GAME_WIDTH / 2, GAME_HEIGHT);
    this.dashboard.setDepth(2000);

    // Car hood (trapezoid shape)
    const hoodGraphics = this.add.graphics();

    // Hood base color
    const carData = PLAYER_CARS[this.playerConfig.car];
    const hoodColor = this.playerConfig.color.hex;

    hoodGraphics.fillStyle(hoodColor, 1);
    hoodGraphics.beginPath();
    hoodGraphics.moveTo(-200, 0);
    hoodGraphics.lineTo(200, 0);
    hoodGraphics.lineTo(150, -80);
    hoodGraphics.lineTo(-150, -80);
    hoodGraphics.closePath();
    hoodGraphics.fill();

    // Hood shine/highlight
    hoodGraphics.fillStyle(0xffffff, 0.2);
    hoodGraphics.beginPath();
    hoodGraphics.moveTo(-140, -75);
    hoodGraphics.lineTo(140, -75);
    hoodGraphics.lineTo(100, -60);
    hoodGraphics.lineTo(-100, -60);
    hoodGraphics.closePath();
    hoodGraphics.fill();

    // Hood edge line
    hoodGraphics.lineStyle(3, 0x000000, 0.5);
    hoodGraphics.beginPath();
    hoodGraphics.moveTo(-150, -80);
    hoodGraphics.lineTo(150, -80);
    hoodGraphics.stroke();

    this.dashboard.add(hoodGraphics);

    // Side mirrors
    const leftMirror = this.add.graphics();
    leftMirror.fillStyle(0x222222);
    leftMirror.fillRoundedRect(-220, -40, 40, 25, 5);
    leftMirror.fillStyle(0x4488aa, 0.6);
    leftMirror.fillRoundedRect(-215, -35, 30, 15, 3);

    const rightMirror = this.add.graphics();
    rightMirror.fillStyle(0x222222);
    rightMirror.fillRoundedRect(180, -40, 40, 25, 5);
    rightMirror.fillStyle(0x4488aa, 0.6);
    rightMirror.fillRoundedRect(185, -35, 30, 15, 3);

    this.dashboard.add([leftMirror, rightMirror]);

    // Steering wheel hint (partial circle at bottom)
    const steeringGraphics = this.add.graphics();
    steeringGraphics.lineStyle(8, 0x222222);
    steeringGraphics.beginPath();
    steeringGraphics.arc(0, 60, 80, Phaser.Math.DegToRad(200), Phaser.Math.DegToRad(340), false);
    steeringGraphics.stroke();

    this.dashboard.add(steeringGraphics);
    this.steeringWheel = steeringGraphics;
  }

  setupControls() {
    this.cursors = this.input.keyboard.createCursorKeys();
    this.wasd = this.input.keyboard.addKeys({
      up: 'W',
      down: 'S',
      left: 'A',
      right: 'D'
    });

    // Pause
    this.input.keyboard.on('keydown-ESC', () => {
      this.togglePause();
    });

    // Fullscreen toggle
    this.input.keyboard.on('keydown-F', () => {
      if (this.scale.isFullscreen) {
        this.scale.stopFullscreen();
      } else {
        this.scale.startFullscreen();
      }
    });
  }

  createUI() {
    // Speed display - styled like a speedometer
    this.speedContainer = this.add.container(GAME_WIDTH - 100, GAME_HEIGHT - 100);
    this.speedContainer.setDepth(2001);

    // Speedometer background
    const speedBg = this.add.graphics();
    speedBg.fillStyle(0x000000, 0.7);
    speedBg.fillCircle(0, 0, 70);
    speedBg.lineStyle(3, 0x444444);
    speedBg.strokeCircle(0, 0, 70);

    this.speedText = this.add.text(0, -10, '80', {
      fontSize: '36px',
      fontFamily: 'Arial Black',
      color: '#00ff00'
    }).setOrigin(0.5);

    this.speedLabel = this.add.text(0, 25, 'km/h', {
      fontSize: '14px',
      fontFamily: 'Arial',
      color: '#888888'
    }).setOrigin(0.5);

    this.speedContainer.add([speedBg, this.speedText, this.speedLabel]);

    // Distance display
    this.distanceText = this.add.text(20, 20, 'Distance: 0 m', {
      fontSize: '20px',
      fontFamily: 'Arial',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 3
    }).setDepth(2001);

    // Controls hint (smaller, less intrusive)
    this.add.text(GAME_WIDTH - 20, 20, 'W/S or ↑/↓ = Speed', {
      fontSize: '12px',
      fontFamily: 'Arial',
      color: '#666666'
    }).setOrigin(1, 0).setDepth(2001);

    this.add.text(GAME_WIDTH - 20, 38, 'A/D or ←/→ = Steer', {
      fontSize: '12px',
      fontFamily: 'Arial',
      color: '#666666'
    }).setOrigin(1, 0).setDepth(2001);
  }

  update(time, delta) {
    if (this.gameOver || this.isPaused) return;

    this.handleInput(delta);
    this.updateRoad(delta);
    this.updateCivilians(delta);
    this.spawnCivilians(time);
    this.checkCollisions();
    this.updateUI();
  }

  handleInput(delta) {
    const carData = PLAYER_CARS[this.playerConfig.car];
    const acceleration = carData.acceleration * 0.1;
    const maxSpeed = carData.topSpeed;

    // Speed control
    if (this.cursors.up.isDown || this.wasd.up.isDown) {
      this.playerSpeed = Math.min(this.playerSpeed + acceleration, maxSpeed);
    } else if (this.cursors.down.isDown || this.wasd.down.isDown) {
      this.playerSpeed = Math.max(this.playerSpeed - acceleration * 2, 0);
    } else {
      // Slight deceleration when no input
      this.playerSpeed = Math.max(this.playerSpeed - 0.05, 40);
    }

    // Steering - affects player's world X position
    const steerSpeed = 150 * (delta / 1000);
    let steering = 0;

    if (this.cursors.left.isDown || this.wasd.left.isDown) {
      this.playerWorldX -= steerSpeed;
      steering = -1;
    }
    if (this.cursors.right.isDown || this.wasd.right.isDown) {
      this.playerWorldX += steerSpeed;
      steering = 1;
    }

    // Clamp player position to road bounds
    this.playerWorldX = Phaser.Math.Clamp(this.playerWorldX, -120, 120);

    // Rotate steering wheel slightly based on input
    if (this.steeringWheel) {
      this.steeringWheel.rotation = steering * 0.2;
    }

    // Update lane offset for road perspective
    this.playerLaneOffset = this.playerWorldX;
  }

  updateRoad(delta) {
    // Update distance traveled
    this.distance += (this.playerSpeed * delta) / 3600;

    // Update road animation offset based on speed
    const speedFactor = this.playerSpeed / 60;
    this.roadOffset += speedFactor * delta / 100;

    // Draw the road with perspective
    this.perspective.drawRoad(this.playerLaneOffset);
    this.perspective.drawLaneMarkings(this.roadOffset, this.playerLaneOffset);
  }

  updateCivilians(delta) {
    const speedFactor = this.playerSpeed / 60;

    for (let i = this.civilians.length - 1; i >= 0; i--) {
      const civilian = this.civilians[i];

      // Update Z position based on relative speed
      const relativeSpeed = (this.playerSpeed - civilian.speed) / 60;
      civilian.worldZ -= relativeSpeed * delta / 16;

      // Check if passed player (behind camera) or too far ahead
      if (civilian.worldZ < 2 || civilian.worldZ > 250) {
        civilian.container.destroy();
        this.civilians.splice(i, 1);
        continue;
      }

      // Render the vehicle in perspective
      this.renderCivilian(civilian);
    }
  }

  renderCivilian(civilian) {
    const { container, worldX, worldZ, vehicleData, color } = civilian;

    // Adjust X position relative to player's lane offset
    const adjustedX = worldX - this.playerLaneOffset;

    // Use perspective renderer to position and scale
    const result = this.perspective.drawVehicle(
      container,
      adjustedX,
      worldZ,
      vehicleData.width,
      vehicleData.height,
      color,
      false
    );

    if (result) {
      // Add some visual depth cues
      const alpha = Math.min(1, 0.5 + worldZ / 100);
      container.setAlpha(alpha);
    }
  }

  spawnCivilians(time) {
    // Spawn less frequently (every 2 seconds)
    if (time - this.lastCivilianSpawn > 2000) {
      this.spawnCivilian(180 + Math.random() * 50);
      this.lastCivilianSpawn = time;
    }
  }

  spawnCivilian(z) {
    const vehicleTypes = Object.keys(CIVILIAN_VEHICLES);
    const type = vehicleTypes[Math.floor(Math.random() * vehicleTypes.length)];
    const vehicleData = CIVILIAN_VEHICLES[type];

    // Choose lane
    const allowedLanes = vehicleData.allowedLanes;
    const lane = allowedLanes[Math.floor(Math.random() * allowedLanes.length)];

    // World X position based on lane (-100, 0, 100 for left, middle, right)
    const lanePositions = { LEFT: -80, MIDDLE: 0, RIGHT: 80 };
    const worldX = lanePositions[lane] + (Math.random() - 0.5) * 20;

    // Check for overlapping vehicles
    for (const other of this.civilians) {
      if (Math.abs(other.worldX - worldX) < 50 && Math.abs(other.worldZ - z) < 30) {
        return; // Don't spawn, too close to another vehicle
      }
    }

    // Create vehicle container for perspective rendering
    const container = this.add.container(0, 0);

    // Draw vehicle with 3D perspective (rear view)
    const graphics = this.add.graphics();
    const w = vehicleData.width;
    const h = vehicleData.height * 0.7; // Height of visible rear
    const color = vehicleData.color;

    if (type === 'TRUCK') {
      // Truck - boxy shape
      // Main cargo container
      graphics.fillStyle(color);
      graphics.fillRect(-w / 2, -h / 2, w, h);

      // Container door lines
      graphics.lineStyle(2, 0x000000, 0.3);
      graphics.lineBetween(0, -h / 2 + 5, 0, h / 2 - 5);

      // Bottom darker section
      graphics.fillStyle(0x222222);
      graphics.fillRect(-w / 2, h / 2 - 12, w, 12);

      // Tail lights (rectangular)
      graphics.fillStyle(0xff0000);
      graphics.fillRect(-w / 2 + 3, h / 2 - 20, 10, 8);
      graphics.fillRect(w / 2 - 13, h / 2 - 20, 10, 8);

      // Orange indicators
      graphics.fillStyle(0xff8800);
      graphics.fillRect(-w / 2 + 3, h / 2 - 30, 10, 6);
      graphics.fillRect(w / 2 - 13, h / 2 - 30, 10, 6);

    } else if (type === 'BUS' || type === 'BUS_SHIVNERI') {
      // Bus - tall rectangular with windows
      graphics.fillStyle(color);
      graphics.fillRect(-w / 2, -h / 2, w, h);

      // Window row at top
      graphics.fillStyle(0x87ceeb, 0.7);
      graphics.fillRect(-w / 2 + 4, -h / 2 + 5, w - 8, h * 0.25);

      // Rear window
      graphics.fillStyle(0x333333);
      graphics.fillRect(-w / 3, -h / 2 + 8, w * 0.66, h * 0.2);

      // Bottom section
      graphics.fillStyle(0x222222);
      graphics.fillRect(-w / 2, h / 2 - 15, w, 15);

      // Tail lights
      graphics.fillStyle(0xff0000);
      graphics.fillRect(-w / 2 + 5, h / 2 - 25, 12, 10);
      graphics.fillRect(w / 2 - 17, h / 2 - 25, 12, 10);

    } else {
      // Cars (SUV, Sedan, Hatchback) - proper 3D car shape
      const roofNarrow = 0.7; // Roof is 70% width of body

      // Lower body (wider)
      graphics.fillStyle(color);
      graphics.beginPath();
      graphics.moveTo(-w / 2, h / 2);           // bottom-left
      graphics.lineTo(w / 2, h / 2);            // bottom-right
      graphics.lineTo(w / 2, 0);                // right side up to middle
      graphics.lineTo(-w / 2, 0);               // left side at middle
      graphics.closePath();
      graphics.fill();

      // Upper body/cabin (narrower - perspective)
      graphics.fillStyle(color);
      graphics.beginPath();
      graphics.moveTo(-w / 2, 0);                           // left at middle
      graphics.lineTo(w / 2, 0);                            // right at middle
      graphics.lineTo(w * roofNarrow / 2, -h / 2 + 5);      // right at top (narrower)
      graphics.lineTo(-w * roofNarrow / 2, -h / 2 + 5);     // left at top (narrower)
      graphics.closePath();
      graphics.fill();

      // Roof (even narrower)
      graphics.fillStyle(Phaser.Display.Color.ValueToColor(color).darken(15).color);
      graphics.beginPath();
      graphics.moveTo(-w * roofNarrow / 2, -h / 2 + 5);
      graphics.lineTo(w * roofNarrow / 2, -h / 2 + 5);
      graphics.lineTo(w * roofNarrow / 2 - 3, -h / 2);
      graphics.lineTo(-w * roofNarrow / 2 + 3, -h / 2);
      graphics.closePath();
      graphics.fill();

      // Rear window (trapezoid)
      graphics.fillStyle(0x223344, 0.9);
      graphics.beginPath();
      graphics.moveTo(-w / 2 + 6, -2);
      graphics.lineTo(w / 2 - 6, -2);
      graphics.lineTo(w * roofNarrow / 2 - 4, -h / 2 + 10);
      graphics.lineTo(-w * roofNarrow / 2 + 4, -h / 2 + 10);
      graphics.closePath();
      graphics.fill();

      // Body side contours (darker shade for 3D effect)
      graphics.fillStyle(Phaser.Display.Color.ValueToColor(color).darken(25).color);
      graphics.fillRect(-w / 2, h / 4, 4, h / 4);
      graphics.fillRect(w / 2 - 4, h / 4, 4, h / 4);

      // Wheel arches (dark semicircles at bottom)
      graphics.fillStyle(0x111111);
      graphics.beginPath();
      graphics.arc(-w / 3, h / 2, 8, Math.PI, 0, false);
      graphics.fill();
      graphics.beginPath();
      graphics.arc(w / 3, h / 2, 8, Math.PI, 0, false);
      graphics.fill();

      // Tail lights (car style)
      graphics.fillStyle(0xff0000);
      // Left tail light cluster
      graphics.beginPath();
      graphics.moveTo(-w / 2 + 2, h / 4);
      graphics.lineTo(-w / 2 + 12, h / 4);
      graphics.lineTo(-w / 2 + 12, h / 2 - 10);
      graphics.lineTo(-w / 2 + 2, h / 2 - 10);
      graphics.closePath();
      graphics.fill();
      // Right tail light cluster
      graphics.beginPath();
      graphics.moveTo(w / 2 - 12, h / 4);
      graphics.lineTo(w / 2 - 2, h / 4);
      graphics.lineTo(w / 2 - 2, h / 2 - 10);
      graphics.lineTo(w / 2 - 12, h / 2 - 10);
      graphics.closePath();
      graphics.fill();

      // License plate
      graphics.fillStyle(0xffffee);
      graphics.fillRect(-10, h / 2 - 18, 20, 10);
      graphics.lineStyle(1, 0x000000, 0.5);
      graphics.strokeRect(-10, h / 2 - 18, 20, 10);

      // Rear bumper
      graphics.fillStyle(0x222222);
      graphics.fillRect(-w / 2 + 2, h / 2 - 5, w - 4, 5);
    }

    container.add(graphics);

    const civilian = {
      container,
      worldX,
      worldZ: z,
      speed: Phaser.Math.Between(vehicleData.minSpeed, vehicleData.maxSpeed),
      currentLane: lane,
      vehicleData,
      color: vehicleData.color
    };

    this.civilians.push(civilian);
  }

  checkCollisions() {
    let vehicleAhead = null;
    let closestZ = Infinity;

    for (const civilian of this.civilians) {
      const zDistance = civilian.worldZ;
      const xDistance = Math.abs(civilian.worldX - this.playerWorldX);

      // Check if vehicle is in our lane (ahead of us)
      if (zDistance > 5 && zDistance < 50 && xDistance < 40) {
        // Find the closest vehicle ahead in our lane
        if (zDistance < closestZ) {
          closestZ = zDistance;
          vehicleAhead = civilian;
        }
      }

      // Hard collision - side swipe or ramming at very close range
      if (zDistance < 8 && zDistance > 2 && xDistance < 35) {
        // Check if it's a side collision (trying to change lanes into a vehicle)
        const speedDiff = this.playerSpeed - civilian.speed;
        if (xDistance > 20 || speedDiff > 50) {
          // Side collision or high-speed ram
          this.handleCrash(civilian);
          return;
        }
      }
    }

    // If there's a vehicle ahead in our lane, match their speed
    if (vehicleAhead && closestZ < 30) {
      const speedDiff = this.playerSpeed - vehicleAhead.speed;
      if (speedDiff > 0) {
        // We're faster, need to slow down
        const brakingForce = Math.min(speedDiff * 0.1, 2); // Gradual braking
        this.playerSpeed = Math.max(vehicleAhead.speed, this.playerSpeed - brakingForce);

        // Visual feedback when close behind another vehicle
        if (closestZ < 15 && !this.tailgatingWarning) {
          this.showTailgatingWarning();
        }
      }
    } else {
      // Clear tailgating warning if no vehicle ahead
      if (this.tailgatingWarning) {
        this.tailgatingWarning.destroy();
        this.tailgatingWarning = null;
      }
    }
  }

  showTailgatingWarning() {
    if (this.tailgatingWarning) return;

    this.tailgatingWarning = this.add.text(GAME_WIDTH / 2, 120, 'TOO CLOSE!', {
      fontSize: '24px',
      fontFamily: 'Arial Black',
      color: '#ffaa00',
      stroke: '#000000',
      strokeThickness: 3
    }).setOrigin(0.5).setDepth(2001);

    // Flash effect
    this.tweens.add({
      targets: this.tailgatingWarning,
      alpha: 0.3,
      duration: 300,
      yoyo: true,
      repeat: -1
    });
  }

  handleCrash(civilian) {
    if (this.gameOver) return;

    this.gameOver = true;

    // Play collision sound
    audioManager.playCollision();

    // Flash effect
    this.cameras.main.flash(500, 255, 0, 0);
    this.cameras.main.shake(500, 0.03);

    // Save score
    this.saveScore();

    // Show game over
    this.time.delayedCall(300, () => {
      this.showGameOver();
    });
  }

  saveScore() {
    const score = {
      distance: Math.floor(this.distance),
      car: this.playerConfig.car,
      date: new Date().toISOString()
    };

    try {
      let scores = JSON.parse(localStorage.getItem(STORAGE_KEYS.HIGH_SCORES) || '[]');
      scores.push(score);
      scores.sort((a, b) => b.distance - a.distance);
      scores = scores.slice(0, 10);
      localStorage.setItem(STORAGE_KEYS.HIGH_SCORES, JSON.stringify(scores));
    } catch (e) {
      console.error('Failed to save score:', e);
    }
  }

  showGameOver() {
    // Dark overlay
    const overlay = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.8);
    overlay.setDepth(3000);

    // Game over text
    const gameOverText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 80, 'CRASH!', {
      fontSize: '64px',
      fontFamily: 'Arial Black',
      color: '#ff4444',
      stroke: '#000000',
      strokeThickness: 6
    }).setOrigin(0.5).setDepth(3001);

    // Distance
    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2, `Distance: ${Math.floor(this.distance)} m`, {
      fontSize: '28px',
      fontFamily: 'Arial',
      color: '#ffffff'
    }).setOrigin(0.5).setDepth(3001);

    // Max speed reached
    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 40, `Max Speed: ${Math.floor(this.playerSpeed)} km/h`, {
      fontSize: '20px',
      fontFamily: 'Arial',
      color: '#aaaaaa'
    }).setOrigin(0.5).setDepth(3001);

    // Restart button
    this.createEndButton(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 110, 'RESTART', 0x228b22, () => {
      this.scene.restart();
    });

    // Menu button
    this.createEndButton(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 180, 'MAIN MENU', 0x444444, () => {
      this.scene.start('MenuScene');
    });
  }

  createEndButton(x, y, text, color, callback) {
    const container = this.add.container(x, y);
    container.setDepth(3001);

    const bg = this.add.rectangle(0, 0, 200, 50, color);
    bg.setStrokeStyle(2, 0xffffff, 0.3);

    const label = this.add.text(0, 0, text, {
      fontSize: '22px',
      fontFamily: 'Arial',
      color: '#ffffff'
    }).setOrigin(0.5);

    container.add([bg, label]);
    container.setSize(200, 50);
    container.setInteractive({ useHandCursor: true });

    container.on('pointerover', () => {
      bg.setFillStyle(Phaser.Display.Color.ValueToColor(color).brighten(20).color);
    });

    container.on('pointerout', () => {
      bg.setFillStyle(color);
    });

    container.on('pointerdown', callback);

    return container;
  }

  togglePause() {
    this.isPaused = !this.isPaused;

    if (this.isPaused) {
      this.showPauseMenu();
    } else {
      if (this.pauseOverlay) {
        this.pauseOverlay.destroy();
        this.pauseOverlay = null;
      }
    }
  }

  showPauseMenu() {
    this.pauseOverlay = this.add.container(0, 0);
    this.pauseOverlay.setDepth(3000);

    const bg = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.8);

    const pauseText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 50, 'PAUSED', {
      fontSize: '48px',
      fontFamily: 'Arial Black',
      color: '#ffffff'
    }).setOrigin(0.5);

    const resumeText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 20, 'Press ESC to resume', {
      fontSize: '24px',
      fontFamily: 'Arial',
      color: '#888888'
    }).setOrigin(0.5);

    this.pauseOverlay.add([bg, pauseText, resumeText]);
  }

  updateUI() {
    // Update speedometer
    const speedInt = Math.floor(this.playerSpeed);
    this.speedText.setText(speedInt.toString());

    // Color code speed
    if (this.playerSpeed > 150) {
      this.speedText.setColor('#ff4444');
    } else if (this.playerSpeed > 100) {
      this.speedText.setColor('#ffaa00');
    } else {
      this.speedText.setColor('#00ff00');
    }

    // Update distance
    this.distanceText.setText(`Distance: ${Math.floor(this.distance)} m`);
  }
}
