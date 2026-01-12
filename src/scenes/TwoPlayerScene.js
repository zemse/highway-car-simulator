import Phaser from 'phaser';
import {
  GAME_WIDTH, GAME_HEIGHT, LANE_WIDTH, ROAD_WIDTH, LANES,
  PLAYER_CARS, CIVILIAN_VEHICLES, SPEED_SCALE, STORAGE_KEYS
} from '../config.js';
import { audioManager } from '../utils/AudioManager.js';

export default class TwoPlayerScene extends Phaser.Scene {
  constructor() {
    super({ key: 'TwoPlayerScene' });
  }

  init(data) {
    this.player1Config = data.player1;
    this.player2Config = data.player2;

    // Player states
    this.players = {
      1: {
        speed: 80,
        worldX: -40,  // Start in left-center
        worldY: 0,
        roadOffset: 0
      },
      2: {
        speed: 80,
        worldX: 40,   // Start in right-center
        worldY: 0,
        roadOffset: 0
      }
    };

    this.gameOver = false;
    this.winner = null;
    this.isPaused = false;

    this.civilians = [];
    this.lastCivilianSpawn = 0;

    // Split screen dimensions
    this.halfWidth = GAME_WIDTH / 2;
    this.viewHeight = GAME_HEIGHT;

    // Perspective settings
    this.horizon = 0.35;
    this.vanishingY = GAME_HEIGHT * this.horizon;
    this.drawDistance = 500;
  }

  create() {
    // Create graphics for each player's view
    this.p1Graphics = this.add.graphics();
    this.p2Graphics = this.add.graphics();

    // Create masks for split screen
    this.createSplitScreenMasks();

    // Create sky for both views
    this.createSky();

    // Create dashboards for both players
    this.createDashboard(1);
    this.createDashboard(2);

    // Create civilian vehicles
    // Spawn fewer initial civilians
    for (let i = 0; i < 4; i++) {
      this.spawnCivilian(6 + i * 8);
    }

    // Setup controls
    this.setupControls();

    // Create UI
    this.createUI();

    // Show countdown
    this.showCountdown();
  }

  createSplitScreenMasks() {
    // Divider line between screens
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, 4, GAME_HEIGHT, 0x000000).setDepth(1500);
  }

  createSky() {
    // Create sky gradient for both halves
    const skyGraphics = this.add.graphics();
    skyGraphics.setDepth(-10);

    for (let y = 0; y < this.vanishingY + 50; y++) {
      const ratio = y / (this.vanishingY + 50);
      const r = Math.floor(25 + ratio * 60);
      const g = Math.floor(25 + ratio * 100);
      const b = Math.floor(80 + ratio * 120);
      skyGraphics.lineStyle(1, Phaser.Display.Color.GetColor(r, g, b));
      skyGraphics.lineBetween(0, y, GAME_WIDTH, y);
    }
  }

  createDashboard(playerNum) {
    const offsetX = playerNum === 1 ? this.halfWidth / 2 : GAME_WIDTH / 2 + this.halfWidth / 2;
    const config = playerNum === 1 ? this.player1Config : this.player2Config;
    const hoodColor = config.color.hex;

    const dashboard = this.add.container(offsetX, GAME_HEIGHT);
    dashboard.setDepth(2000);

    // Smaller hood for split screen
    const hoodGraphics = this.add.graphics();
    hoodGraphics.fillStyle(hoodColor, 1);
    hoodGraphics.beginPath();
    hoodGraphics.moveTo(-150, 0);
    hoodGraphics.lineTo(150, 0);
    hoodGraphics.lineTo(100, -60);
    hoodGraphics.lineTo(-100, -60);
    hoodGraphics.closePath();
    hoodGraphics.fill();

    // Hood shine
    hoodGraphics.fillStyle(0xffffff, 0.2);
    hoodGraphics.beginPath();
    hoodGraphics.moveTo(-90, -55);
    hoodGraphics.lineTo(90, -55);
    hoodGraphics.lineTo(60, -40);
    hoodGraphics.lineTo(-60, -40);
    hoodGraphics.closePath();
    hoodGraphics.fill();

    dashboard.add(hoodGraphics);

    // Side mirrors (smaller)
    const leftMirror = this.add.graphics();
    leftMirror.fillStyle(0x222222);
    leftMirror.fillRoundedRect(-160, -30, 30, 18, 4);
    leftMirror.fillStyle(0x4488aa, 0.6);
    leftMirror.fillRoundedRect(-156, -26, 22, 10, 2);

    const rightMirror = this.add.graphics();
    rightMirror.fillStyle(0x222222);
    rightMirror.fillRoundedRect(130, -30, 30, 18, 4);
    rightMirror.fillStyle(0x4488aa, 0.6);
    rightMirror.fillRoundedRect(134, -26, 22, 10, 2);

    dashboard.add([leftMirror, rightMirror]);

    if (playerNum === 1) {
      this.p1Dashboard = dashboard;
    } else {
      this.p2Dashboard = dashboard;
    }
  }

  setupControls() {
    // Player 1: WASD
    this.p1Keys = this.input.keyboard.addKeys({
      up: 'W',
      down: 'S',
      left: 'A',
      right: 'D'
    });

    // Player 2: Arrow keys
    this.p2Keys = this.input.keyboard.createCursorKeys();

    // Pause
    this.input.keyboard.on('keydown-ESC', () => {
      if (!this.gameOver) this.togglePause();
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
    // Player 1 UI (left side)
    this.add.text(10, 10, 'PLAYER 1', {
      fontSize: '14px',
      fontFamily: 'Arial Black',
      color: '#4488ff'
    }).setDepth(2001);

    this.p1SpeedText = this.add.text(10, 30, '80 km/h', {
      fontSize: '20px',
      fontFamily: 'Arial',
      color: '#00ff00',
      stroke: '#000000',
      strokeThickness: 2
    }).setDepth(2001);

    this.p1DistText = this.add.text(10, 55, '0 m', {
      fontSize: '14px',
      fontFamily: 'Arial',
      color: '#ffffff'
    }).setDepth(2001);

    // Player 2 UI (right side)
    this.add.text(GAME_WIDTH - 10, 10, 'PLAYER 2', {
      fontSize: '14px',
      fontFamily: 'Arial Black',
      color: '#ff4444'
    }).setOrigin(1, 0).setDepth(2001);

    this.p2SpeedText = this.add.text(GAME_WIDTH - 10, 30, '80 km/h', {
      fontSize: '20px',
      fontFamily: 'Arial',
      color: '#00ff00',
      stroke: '#000000',
      strokeThickness: 2
    }).setOrigin(1, 0).setDepth(2001);

    this.p2DistText = this.add.text(GAME_WIDTH - 10, 55, '0 m', {
      fontSize: '14px',
      fontFamily: 'Arial',
      color: '#ffffff'
    }).setOrigin(1, 0).setDepth(2001);

    // Position indicator
    this.positionText = this.add.text(GAME_WIDTH / 2, 80, '', {
      fontSize: '14px',
      fontFamily: 'Arial',
      color: '#ffcc00',
      stroke: '#000000',
      strokeThickness: 2
    }).setOrigin(0.5).setDepth(2001);
  }

  showCountdown() {
    this.isPaused = true;

    const countdownText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2, '3', {
      fontSize: '100px',
      fontFamily: 'Arial Black',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 8
    }).setOrigin(0.5).setDepth(3000);

    audioManager.playCountdown(false);

    let count = 3;
    this.time.addEvent({
      delay: 1000,
      repeat: 3,
      callback: () => {
        count--;
        if (count > 0) {
          countdownText.setText(count.toString());
          audioManager.playCountdown(false);
        } else if (count === 0) {
          countdownText.setText('GO!');
          countdownText.setColor('#00ff00');
          audioManager.playCountdown(true);
        } else {
          countdownText.destroy();
          this.isPaused = false;
        }
      }
    });
  }

  update(time, delta) {
    if (this.gameOver || this.isPaused) return;

    // Update both players
    this.handleInput(1, delta);
    this.handleInput(2, delta);

    // Update road visuals
    this.updateRoad(1, delta);
    this.updateRoad(2, delta);

    // Update civilians
    this.updateCivilians(delta);
    this.spawnCivilians(time);

    // Check collisions
    this.checkCollisions();

    // Update other player visibility
    this.updateOtherPlayerVisibility();

    // Update UI
    this.updateUI();
  }

  handleInput(playerNum, delta) {
    const keys = playerNum === 1 ? this.p1Keys : this.p2Keys;
    const player = this.players[playerNum];
    const config = playerNum === 1 ? this.player1Config : this.player2Config;
    const carData = PLAYER_CARS[config.car];

    const acceleration = carData.acceleration * 0.1;

    // Speed control
    if (keys.up.isDown) {
      player.speed = Math.min(player.speed + acceleration, carData.topSpeed);
    } else if (keys.down.isDown) {
      player.speed = Math.max(player.speed - acceleration * 2, 0);
    } else {
      player.speed = Math.max(player.speed - 0.05, 40);
    }

    // Steering
    const steerSpeed = 120 * (delta / 1000);
    if (keys.left.isDown) {
      player.worldX -= steerSpeed;
    }
    if (keys.right.isDown) {
      player.worldX += steerSpeed;
    }

    // Clamp to road
    player.worldX = Phaser.Math.Clamp(player.worldX, -120, 120);

    // Update world position
    player.worldY += player.speed * delta / 3600;
    player.roadOffset += (player.speed / 60) * delta / 100;
  }

  updateRoad(playerNum, delta) {
    const graphics = playerNum === 1 ? this.p1Graphics : this.p2Graphics;
    const player = this.players[playerNum];
    const offsetX = playerNum === 1 ? 0 : this.halfWidth;

    graphics.clear();

    // Draw road segments with perspective
    const segments = 40;
    const segmentLength = this.drawDistance / segments;

    for (let i = 0; i < segments; i++) {
      const z1 = (i + 1) * segmentLength;
      const z2 = (i + 2) * segmentLength;

      const y1 = this.worldZToScreenY(z1);
      const y2 = this.worldZToScreenY(z2);

      if (y1 <= this.vanishingY || y2 >= y1) continue;

      // Road width at this depth
      const roadHalfWidth = 120;
      const scale1 = 40 / z1;
      const scale2 = 40 / z2;

      const x1Left = offsetX + this.halfWidth / 2 + (-roadHalfWidth - player.worldX) * scale1;
      const x1Right = offsetX + this.halfWidth / 2 + (roadHalfWidth - player.worldX) * scale1;
      const x2Left = offsetX + this.halfWidth / 2 + (-roadHalfWidth - player.worldX) * scale2;
      const x2Right = offsetX + this.halfWidth / 2 + (roadHalfWidth - player.worldX) * scale2;

      // Alternating road colors
      const colorIndex = Math.floor(i / 2) % 2;
      const roadColor = colorIndex === 0 ? 0x333333 : 0x2a2a2a;

      // Draw road
      graphics.fillStyle(roadColor);
      graphics.beginPath();
      graphics.moveTo(x1Left, y1);
      graphics.lineTo(x1Right, y1);
      graphics.lineTo(x2Right, y2);
      graphics.lineTo(x2Left, y2);
      graphics.closePath();
      graphics.fill();

      // Draw grass
      graphics.fillStyle(0x1a4d1a);
      graphics.beginPath();
      graphics.moveTo(offsetX, y1);
      graphics.lineTo(x1Left, y1);
      graphics.lineTo(x2Left, y2);
      graphics.lineTo(offsetX, y2);
      graphics.closePath();
      graphics.fill();

      graphics.beginPath();
      graphics.moveTo(x1Right, y1);
      graphics.lineTo(offsetX + this.halfWidth, y1);
      graphics.lineTo(offsetX + this.halfWidth, y2);
      graphics.lineTo(x2Right, y2);
      graphics.closePath();
      graphics.fill();

      // Red barriers
      graphics.fillStyle(0xcc0000);
      graphics.fillRect(x1Left - 4, y2, 4, y1 - y2);
      graphics.fillRect(x1Right, y2, 4, y1 - y2);
    }

    // Draw lane markings
    this.drawLaneMarkings(graphics, playerNum);

    graphics.setDepth(-5);
  }

  drawLaneMarkings(graphics, playerNum) {
    const player = this.players[playerNum];
    const offsetX = playerNum === 1 ? 0 : this.halfWidth;
    const offset = player.roadOffset;

    const laneLines = [-40, 40];
    const segments = 25;
    const segmentLength = this.drawDistance / segments;

    for (const laneLine of laneLines) {
      for (let i = 0; i < segments; i++) {
        // Subtract offset to make lines come towards player
        const adjustedI = i - (offset % 6);
        const isDash = Math.floor(adjustedI / 3) % 2 === 0;
        if (!isDash) continue;

        const z1 = (i + 1) * segmentLength;
        const z2 = Math.min((i + 2) * segmentLength, (i + 1.8) * segmentLength);

        const y1 = this.worldZToScreenY(z1);
        const y2 = this.worldZToScreenY(z2);

        if (y1 <= this.vanishingY) continue;

        const scale1 = 40 / z1;
        const x1 = offsetX + this.halfWidth / 2 + (laneLine - player.worldX) * scale1;
        const lineWidth = Math.max(1, 2 * scale1);

        graphics.lineStyle(lineWidth, 0xffffff);
        graphics.beginPath();
        graphics.moveTo(x1, y1);
        graphics.lineTo(x1, y2);
        graphics.stroke();
      }
    }
  }

  worldZToScreenY(z) {
    if (z <= 0) return GAME_HEIGHT;
    // Perspective projection using exponential decay for natural look
    const perspectiveScale = 0.012;
    const t = 1 / (1 + z * perspectiveScale);
    const screenY = this.vanishingY + t * (GAME_HEIGHT - this.vanishingY);
    return Math.max(this.vanishingY, Math.min(GAME_HEIGHT, screenY));
  }

  updateCivilians(delta) {
    // Use average of both players for civilian updates
    const avgSpeed = (this.players[1].speed + this.players[2].speed) / 2;
    const avgWorldY = (this.players[1].worldY + this.players[2].worldY) / 2;

    for (let i = this.civilians.length - 1; i >= 0; i--) {
      const civilian = this.civilians[i];

      // Update civilian world position based on its own speed
      civilian.worldY += civilian.speed * delta / 3600;

      // Check if too far from both players
      const dist1 = Math.abs(civilian.worldY - this.players[1].worldY);
      const dist2 = Math.abs(civilian.worldY - this.players[2].worldY);

      if (dist1 > 300 && dist2 > 300) {
        if (civilian.container1) civilian.container1.destroy();
        if (civilian.container2) civilian.container2.destroy();
        this.civilians.splice(i, 1);
        continue;
      }

      // Render in both views
      this.renderCivilianInView(civilian, 1);
      this.renderCivilianInView(civilian, 2);
    }
  }

  renderCivilianInView(civilian, playerNum) {
    const player = this.players[playerNum];
    const offsetX = playerNum === 1 ? 0 : this.halfWidth;
    const container = playerNum === 1 ? civilian.container1 : civilian.container2;

    // Calculate relative position
    // relativeY positive = civilian is ahead = should appear far (larger Z = near horizon)
    const relativeY = civilian.worldY - player.worldY;
    const worldZ = relativeY * 10 + 10; // Convert to Z distance (ahead = far)

    if (worldZ < 5 || worldZ > this.drawDistance) {
      container.setVisible(false);
      return;
    }

    const screenY = this.worldZToScreenY(worldZ);
    const scale = Math.max(0.1, Math.min(2, 40 / worldZ));

    const adjustedX = civilian.worldX - player.worldX;
    const screenX = offsetX + this.halfWidth / 2 + adjustedX * (40 / worldZ);

    // Check bounds
    if (screenX < offsetX - 50 || screenX > offsetX + this.halfWidth + 50 ||
        screenY < this.vanishingY || screenY > GAME_HEIGHT) {
      container.setVisible(false);
      return;
    }

    container.setPosition(screenX, screenY - 20 * scale);
    container.setScale(scale);
    container.setVisible(true);
    container.setDepth(1000 - worldZ);
    container.setAlpha(Math.min(1, 0.6 + worldZ / 150));
  }

  spawnCivilians(time) {
    // Spawn less frequently (every 2.5 seconds)
    if (time - this.lastCivilianSpawn > 2500) {
      // Spawn ahead of the leading player
      const leadY = Math.max(this.players[1].worldY, this.players[2].worldY);
      this.spawnCivilian(20 + Math.random() * 10, leadY);
      this.lastCivilianSpawn = time;
    }
  }

  spawnCivilian(distance, baseY = 0) {
    const vehicleTypes = Object.keys(CIVILIAN_VEHICLES);
    const type = vehicleTypes[Math.floor(Math.random() * vehicleTypes.length)];
    const vehicleData = CIVILIAN_VEHICLES[type];

    const allowedLanes = vehicleData.allowedLanes;
    const lane = allowedLanes[Math.floor(Math.random() * allowedLanes.length)];
    const lanePositions = { LEFT: -70, MIDDLE: 0, RIGHT: 70 };
    const worldX = lanePositions[lane] + (Math.random() - 0.5) * 15;

    const worldY = baseY + distance;

    // Check overlap
    for (const other of this.civilians) {
      if (Math.abs(other.worldX - worldX) < 40 && Math.abs(other.worldY - worldY) < 3) {
        return;
      }
    }

    // Create containers for both views
    const container1 = this.createVehicleGraphics(vehicleData, type);
    const container2 = this.createVehicleGraphics(vehicleData, type);

    const civilian = {
      container1,
      container2,
      worldX,
      worldY,
      speed: Phaser.Math.Between(vehicleData.minSpeed, vehicleData.maxSpeed),
      currentLane: lane,
      vehicleData
    };

    this.civilians.push(civilian);
  }

  createVehicleGraphics(vehicleData, type) {
    const container = this.add.container(0, 0);
    const graphics = this.add.graphics();

    const w = vehicleData.width * 0.8;
    const h = vehicleData.height * 0.5;
    const color = vehicleData.color;

    if (type === 'TRUCK') {
      // Truck - boxy cargo container
      graphics.fillStyle(color);
      graphics.fillRect(-w / 2, -h / 2, w, h);
      graphics.lineStyle(1, 0x000000, 0.3);
      graphics.lineBetween(0, -h / 2 + 3, 0, h / 2 - 3);
      graphics.fillStyle(0x222222);
      graphics.fillRect(-w / 2, h / 2 - 8, w, 8);
      graphics.fillStyle(0xff0000);
      graphics.fillRect(-w / 2 + 2, h / 2 - 14, 7, 5);
      graphics.fillRect(w / 2 - 9, h / 2 - 14, 7, 5);

    } else if (type === 'BUS' || type === 'BUS_SHIVNERI') {
      // Bus
      graphics.fillStyle(color);
      graphics.fillRect(-w / 2, -h / 2, w, h);
      graphics.fillStyle(0x87ceeb, 0.7);
      graphics.fillRect(-w / 2 + 3, -h / 2 + 3, w - 6, h * 0.25);
      graphics.fillStyle(0x222222);
      graphics.fillRect(-w / 2, h / 2 - 10, w, 10);
      graphics.fillStyle(0xff0000);
      graphics.fillRect(-w / 2 + 3, h / 2 - 18, 8, 6);
      graphics.fillRect(w / 2 - 11, h / 2 - 18, 8, 6);

    } else {
      // Cars - 3D perspective shape
      const roofNarrow = 0.7;

      // Lower body
      graphics.fillStyle(color);
      graphics.beginPath();
      graphics.moveTo(-w / 2, h / 2);
      graphics.lineTo(w / 2, h / 2);
      graphics.lineTo(w / 2, 0);
      graphics.lineTo(-w / 2, 0);
      graphics.closePath();
      graphics.fill();

      // Upper cabin (narrower)
      graphics.beginPath();
      graphics.moveTo(-w / 2, 0);
      graphics.lineTo(w / 2, 0);
      graphics.lineTo(w * roofNarrow / 2, -h / 2 + 3);
      graphics.lineTo(-w * roofNarrow / 2, -h / 2 + 3);
      graphics.closePath();
      graphics.fill();

      // Roof
      graphics.fillStyle(Phaser.Display.Color.ValueToColor(color).darken(15).color);
      graphics.fillRect(-w * roofNarrow / 2, -h / 2, w * roofNarrow, 4);

      // Rear window
      graphics.fillStyle(0x223344, 0.9);
      graphics.beginPath();
      graphics.moveTo(-w / 2 + 4, -1);
      graphics.lineTo(w / 2 - 4, -1);
      graphics.lineTo(w * roofNarrow / 2 - 3, -h / 2 + 6);
      graphics.lineTo(-w * roofNarrow / 2 + 3, -h / 2 + 6);
      graphics.closePath();
      graphics.fill();

      // Wheel arches
      graphics.fillStyle(0x111111);
      graphics.beginPath();
      graphics.arc(-w / 3, h / 2, 5, Math.PI, 0, false);
      graphics.fill();
      graphics.beginPath();
      graphics.arc(w / 3, h / 2, 5, Math.PI, 0, false);
      graphics.fill();

      // Tail lights
      graphics.fillStyle(0xff0000);
      graphics.fillRect(-w / 2 + 2, h / 4, 7, h / 4 - 4);
      graphics.fillRect(w / 2 - 9, h / 4, 7, h / 4 - 4);

      // License plate
      graphics.fillStyle(0xffffee);
      graphics.fillRect(-7, h / 2 - 12, 14, 7);

      // Bumper
      graphics.fillStyle(0x222222);
      graphics.fillRect(-w / 2 + 2, h / 2 - 3, w - 4, 3);
    }

    container.add(graphics);
    container.setVisible(false);

    return container;
  }

  checkCollisions() {
    // Check collisions and speed matching for both players
    this.checkPlayerCollisions(1);
    this.checkPlayerCollisions(2);
  }

  checkPlayerCollisions(playerNum) {
    const player = this.players[playerNum];
    let vehicleAhead = null;
    let closestDist = Infinity;

    for (const civilian of this.civilians) {
      const relY = civilian.worldY - player.worldY;
      const xDist = Math.abs(civilian.worldX - player.worldX);

      // Check if vehicle is ahead in our lane
      if (relY > 0.5 && relY < 5 && xDist < 35) {
        if (relY < closestDist) {
          closestDist = relY;
          vehicleAhead = civilian;
        }
      }

      // Hard collision - side swipe or very close
      if (Math.abs(relY) < 0.8 && xDist < 35) {
        const speedDiff = player.speed - civilian.speed;
        // Side collision or high-speed ram
        if (xDist > 20 || speedDiff > 50) {
          this.handleCrash(playerNum);
          return;
        }
      }
    }

    // Match speed with vehicle ahead
    if (vehicleAhead && closestDist < 3) {
      const speedDiff = player.speed - vehicleAhead.speed;
      if (speedDiff > 0) {
        const brakingForce = Math.min(speedDiff * 0.1, 2);
        player.speed = Math.max(vehicleAhead.speed, player.speed - brakingForce);
      }
    }
  }

  updateOtherPlayerVisibility() {
    // Show each player in the other's view
    const p1 = this.players[1];
    const p2 = this.players[2];
    const yDiff = p2.worldY - p1.worldY;

    // Create ghost containers if needed
    if (!this.p2Ghost) {
      this.p2Ghost = this.createPlayerGhost(2);
    }
    if (!this.p1Ghost) {
      this.p1Ghost = this.createPlayerGhost(1);
    }

    // Show P2 in P1's view (yDiff positive = P2 ahead = far/large Z)
    // Adjusted for longer perspective (perspectiveScale 0.012)
    const p2InP1Z = yDiff * 1.5 + 12;
    if (p2InP1Z > 5 && p2InP1Z < this.drawDistance) {
      const screenY = this.worldZToScreenY(p2InP1Z);
      // Increased scale factor for visibility with longer perspective
      const scale = Math.max(0.3, Math.min(2, 60 / p2InP1Z));
      const screenX = this.halfWidth / 2 + (p2.worldX - p1.worldX) * (60 / p2InP1Z);

      this.p2Ghost.setPosition(screenX, screenY - 30 * scale);
      this.p2Ghost.setScale(scale);
      this.p2Ghost.setVisible(true);
      this.p2Ghost.setDepth(1000 - p2InP1Z);
    } else {
      this.p2Ghost.setVisible(false);
    }

    // Show P1 in P2's view (-yDiff positive when P1 ahead = far/large Z)
    const p1InP2Z = -yDiff * 1.5 + 12;
    if (p1InP2Z > 5 && p1InP2Z < this.drawDistance) {
      const screenY = this.worldZToScreenY(p1InP2Z);
      const scale = Math.max(0.3, Math.min(2, 60 / p1InP2Z));
      const screenX = this.halfWidth + this.halfWidth / 2 + (p1.worldX - p2.worldX) * (60 / p1InP2Z);

      this.p1Ghost.setPosition(screenX, screenY - 30 * scale);
      this.p1Ghost.setScale(scale);
      this.p1Ghost.setVisible(true);
      this.p1Ghost.setDepth(1000 - p1InP2Z);
    } else {
      this.p1Ghost.setVisible(false);
    }
  }

  createPlayerGhost(playerNum) {
    const config = playerNum === 1 ? this.player1Config : this.player2Config;
    const color = config.color.hex;
    const indicatorColor = playerNum === 1 ? 0x4488ff : 0xff4444;

    const container = this.add.container(0, 0);
    const graphics = this.add.graphics();

    const w = 40;
    const h = 50;
    const roofNarrow = 0.7;

    // Lower body
    graphics.fillStyle(color);
    graphics.beginPath();
    graphics.moveTo(-w / 2, h / 2);
    graphics.lineTo(w / 2, h / 2);
    graphics.lineTo(w / 2, 0);
    graphics.lineTo(-w / 2, 0);
    graphics.closePath();
    graphics.fill();

    // Upper cabin (narrower)
    graphics.beginPath();
    graphics.moveTo(-w / 2, 0);
    graphics.lineTo(w / 2, 0);
    graphics.lineTo(w * roofNarrow / 2, -h / 2 + 5);
    graphics.lineTo(-w * roofNarrow / 2, -h / 2 + 5);
    graphics.closePath();
    graphics.fill();

    // Roof
    graphics.fillStyle(Phaser.Display.Color.ValueToColor(color).darken(15).color);
    graphics.fillRect(-w * roofNarrow / 2, -h / 2, w * roofNarrow, 6);

    // Rear window
    graphics.fillStyle(0x223344, 0.9);
    graphics.beginPath();
    graphics.moveTo(-w / 2 + 5, -2);
    graphics.lineTo(w / 2 - 5, -2);
    graphics.lineTo(w * roofNarrow / 2 - 4, -h / 2 + 8);
    graphics.lineTo(-w * roofNarrow / 2 + 4, -h / 2 + 8);
    graphics.closePath();
    graphics.fill();

    // Tail lights
    graphics.fillStyle(0xff0000);
    graphics.fillRect(-w / 2 + 2, h / 4, 8, h / 4 - 5);
    graphics.fillRect(w / 2 - 10, h / 4, 8, h / 4 - 5);

    // Wheel arches
    graphics.fillStyle(0x111111);
    graphics.beginPath();
    graphics.arc(-w / 3, h / 2, 6, Math.PI, 0, false);
    graphics.fill();
    graphics.beginPath();
    graphics.arc(w / 3, h / 2, 6, Math.PI, 0, false);
    graphics.fill();

    // Glowing border outline
    graphics.lineStyle(3, indicatorColor, 1);
    graphics.beginPath();
    graphics.moveTo(-w / 2 - 2, h / 2 + 2);
    graphics.lineTo(w / 2 + 2, h / 2 + 2);
    graphics.lineTo(w / 2 + 2, 0);
    graphics.lineTo(w * roofNarrow / 2 + 2, -h / 2 + 3);
    graphics.lineTo(-w * roofNarrow / 2 - 2, -h / 2 + 3);
    graphics.lineTo(-w / 2 - 2, 0);
    graphics.closePath();
    graphics.stroke();

    container.add(graphics);

    // Arrow pointing down at the car
    const arrow = this.add.graphics();
    arrow.fillStyle(indicatorColor, 1);
    // Arrow triangle pointing down
    arrow.beginPath();
    arrow.moveTo(0, -h / 2 - 10);      // bottom point (pointing at car)
    arrow.lineTo(-12, -h / 2 - 30);    // top-left
    arrow.lineTo(12, -h / 2 - 30);     // top-right
    arrow.closePath();
    arrow.fill();
    // Arrow stem
    arrow.fillRect(-5, -h / 2 - 50, 10, 22);

    container.add(arrow);

    // Player label above arrow
    const label = this.add.text(0, -h / 2 - 65, `P${playerNum}`, {
      fontSize: '16px',
      fontFamily: 'Arial Black',
      color: playerNum === 1 ? '#4488ff' : '#ff4444',
      stroke: '#000000',
      strokeThickness: 3
    }).setOrigin(0.5);

    container.add(label);

    // Add pulsing animation to the arrow
    this.tweens.add({
      targets: arrow,
      alpha: 0.5,
      duration: 400,
      yoyo: true,
      repeat: -1
    });

    container.setVisible(false);

    return container;
  }

  handleCrash(playerNum) {
    if (this.gameOver) return;

    this.gameOver = true;
    this.winner = playerNum === 1 ? 2 : 1;

    audioManager.playCollision();

    this.cameras.main.flash(500, 255, 0, 0);
    this.cameras.main.shake(500, 0.03);

    this.time.delayedCall(500, () => {
      this.showGameOver();
    });
  }

  showGameOver() {
    const overlay = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.85);
    overlay.setDepth(3000);

    const loserText = this.winner === 1 ? 'Player 2 crashed!' : 'Player 1 crashed!';
    const winnerColor = this.winner === 1 ? '#4488ff' : '#ff4444';

    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 100, loserText, {
      fontSize: '32px',
      fontFamily: 'Arial',
      color: '#ff4444'
    }).setOrigin(0.5).setDepth(3001);

    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 40, `PLAYER ${this.winner} WINS!`, {
      fontSize: '48px',
      fontFamily: 'Arial Black',
      color: winnerColor
    }).setOrigin(0.5).setDepth(3001);

    // Stats
    const p1Dist = Math.floor(this.players[1].worldY);
    const p2Dist = Math.floor(this.players[2].worldY);
    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 30, `P1: ${p1Dist}m | P2: ${p2Dist}m`, {
      fontSize: '20px',
      fontFamily: 'Arial',
      color: '#ffffff'
    }).setOrigin(0.5).setDepth(3001);

    // Buttons
    this.createEndButton(GAME_WIDTH / 2 - 110, GAME_HEIGHT / 2 + 100, 'REMATCH', 0x228b22, () => {
      this.scene.restart();
    });

    this.createEndButton(GAME_WIDTH / 2 + 110, GAME_HEIGHT / 2 + 100, 'MENU', 0x444444, () => {
      this.scene.start('MenuScene');
    });
  }

  createEndButton(x, y, text, color, callback) {
    const container = this.add.container(x, y);
    container.setDepth(3001);

    const bg = this.add.rectangle(0, 0, 150, 45, color);
    const label = this.add.text(0, 0, text, {
      fontSize: '20px',
      fontFamily: 'Arial',
      color: '#ffffff'
    }).setOrigin(0.5);

    container.add([bg, label]);
    container.setSize(150, 45);
    container.setInteractive({ useHandCursor: true });

    container.on('pointerover', () => bg.setFillStyle(0x666666));
    container.on('pointerout', () => bg.setFillStyle(color));
    container.on('pointerdown', callback);

    return container;
  }

  togglePause() {
    this.isPaused = !this.isPaused;

    if (this.isPaused) {
      this.pauseOverlay = this.add.container(0, 0);
      this.pauseOverlay.setDepth(3000);

      const bg = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.8);
      const text = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'PAUSED\nPress ESC to resume', {
        fontSize: '36px',
        fontFamily: 'Arial Black',
        color: '#ffffff',
        align: 'center'
      }).setOrigin(0.5);

      this.pauseOverlay.add([bg, text]);
    } else {
      if (this.pauseOverlay) {
        this.pauseOverlay.destroy();
        this.pauseOverlay = null;
      }
    }
  }

  updateUI() {
    const p1 = this.players[1];
    const p2 = this.players[2];

    // Player 1
    this.p1SpeedText.setText(`${Math.floor(p1.speed)} km/h`);
    this.p1SpeedText.setColor(p1.speed > 150 ? '#ff4444' : p1.speed > 100 ? '#ffaa00' : '#00ff00');
    this.p1DistText.setText(`${Math.floor(p1.worldY)} m`);

    // Player 2
    this.p2SpeedText.setText(`${Math.floor(p2.speed)} km/h`);
    this.p2SpeedText.setColor(p2.speed > 150 ? '#ff4444' : p2.speed > 100 ? '#ffaa00' : '#00ff00');
    this.p2DistText.setText(`${Math.floor(p2.worldY)} m`);

    // Position comparison
    const diff = p1.worldY - p2.worldY;
    if (Math.abs(diff) < 5) {
      this.positionText.setText('NECK AND NECK!');
    } else if (diff > 0) {
      this.positionText.setText(`P1 leads by ${Math.floor(diff)}m`);
    } else {
      this.positionText.setText(`P2 leads by ${Math.floor(-diff)}m`);
    }
  }
}
