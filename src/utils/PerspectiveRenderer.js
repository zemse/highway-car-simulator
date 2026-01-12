// Perspective rendering utilities for first-person driving view

export class PerspectiveRenderer {
  constructor(scene, config = {}) {
    this.scene = scene;

    // View configuration
    this.width = config.width || 800;
    this.height = config.height || 600;
    this.horizon = config.horizon || 0.35; // Horizon line at 35% from top
    this.vanishingPointX = this.width / 2;
    this.vanishingPointY = this.height * this.horizon;

    // Road configuration
    this.roadWidth = config.roadWidth || 600; // Width at bottom of screen
    this.numLanes = config.numLanes || 3;

    // Perspective settings
    this.fov = config.fov || 90; // Field of view in degrees
    this.drawDistance = config.drawDistance || 300; // How far we can see
    this.cameraHeight = config.cameraHeight || 1.2; // Camera height in "units"

    // Fish-eye effect strength (0 = none, 1 = strong)
    this.fishEyeStrength = config.fishEyeStrength || 0.3;

    // Graphics objects
    this.graphics = null;
    this.roadSegments = [];
  }

  init() {
    this.graphics = this.scene.add.graphics();
    this.createSky();
  }

  createSky() {
    // Gradient sky
    const skyGraphics = this.scene.add.graphics();

    for (let y = 0; y < this.vanishingPointY + 50; y++) {
      const ratio = y / (this.vanishingPointY + 50);
      const r = Math.floor(25 + ratio * 60);
      const g = Math.floor(25 + ratio * 100);
      const b = Math.floor(80 + ratio * 120);
      skyGraphics.lineStyle(1, Phaser.Display.Color.GetColor(r, g, b));
      skyGraphics.lineBetween(0, y, this.width, y);
    }

    skyGraphics.setDepth(-10);
  }

  // Convert world Z distance to screen Y position
  // z small (close) → bottom of screen (large Y)
  // z large (far) → horizon (small Y, near vanishingPointY)
  worldZToScreenY(z) {
    if (z <= 0) return this.height;

    // Perspective projection using exponential decay for natural look
    // t approaches 1 when z is small (close), approaches 0 when z is large (far)
    // Lower value = longer visible distance, more spread out perspective
    const perspectiveScale = 0.012;
    const t = 1 / (1 + z * perspectiveScale);

    const screenY = this.vanishingPointY + t * (this.height - this.vanishingPointY);

    return Math.max(this.vanishingPointY, Math.min(this.height, screenY));
  }

  // Convert world X position to screen X at given Z depth
  worldXToScreenX(worldX, z, applyFishEye = true) {
    if (z <= 0) z = 0.1;

    // Calculate perspective scale
    const scale = 50 / z;

    // Calculate screen position
    let screenX = this.vanishingPointX + worldX * scale;

    // Apply fish-eye distortion for nearby objects
    if (applyFishEye && z < 30) {
      const distFromCenter = screenX - this.vanishingPointX;
      const fishEyeFactor = 1 + this.fishEyeStrength * (1 - z / 30);
      screenX = this.vanishingPointX + distFromCenter * fishEyeFactor;
    }

    return screenX;
  }

  // Get the width of something at a given Z distance
  getScaledWidth(baseWidth, z) {
    if (z <= 0) z = 0.1;
    return baseWidth * (50 / z);
  }

  // Get the height of something at a given Z distance
  getScaledHeight(baseHeight, z) {
    if (z <= 0) z = 0.1;
    return baseHeight * (50 / z);
  }

  // Draw the road with perspective
  drawRoad(playerLaneOffset = 0) {
    this.graphics.clear();

    const segments = 50;
    const segmentLength = this.drawDistance / segments;

    for (let i = 0; i < segments; i++) {
      const z1 = (i + 1) * segmentLength;
      const z2 = (i + 2) * segmentLength;

      const y1 = this.worldZToScreenY(z1);
      const y2 = this.worldZToScreenY(z2);

      // Skip if segment is too small or off screen
      if (y1 <= this.vanishingPointY || y2 >= y1) continue;

      // Road width at this depth
      const roadHalfWidth = 150; // World units

      const x1Left = this.worldXToScreenX(-roadHalfWidth - playerLaneOffset, z1, false);
      const x1Right = this.worldXToScreenX(roadHalfWidth - playerLaneOffset, z1, false);
      const x2Left = this.worldXToScreenX(-roadHalfWidth - playerLaneOffset, z2, false);
      const x2Right = this.worldXToScreenX(roadHalfWidth - playerLaneOffset, z2, false);

      // Alternate road colors for depth perception
      const colorIndex = Math.floor(i / 2) % 2;
      const roadColor = colorIndex === 0 ? 0x333333 : 0x2a2a2a;

      // Draw road segment
      this.graphics.fillStyle(roadColor);
      this.graphics.beginPath();
      this.graphics.moveTo(x1Left, y1);
      this.graphics.lineTo(x1Right, y1);
      this.graphics.lineTo(x2Right, y2);
      this.graphics.lineTo(x2Left, y2);
      this.graphics.closePath();
      this.graphics.fill();

      // Draw grass/shoulders
      this.graphics.fillStyle(0x1a4d1a);
      // Left grass
      this.graphics.beginPath();
      this.graphics.moveTo(0, y1);
      this.graphics.lineTo(x1Left, y1);
      this.graphics.lineTo(x2Left, y2);
      this.graphics.lineTo(0, y2);
      this.graphics.closePath();
      this.graphics.fill();

      // Right grass
      this.graphics.beginPath();
      this.graphics.moveTo(x1Right, y1);
      this.graphics.lineTo(this.width, y1);
      this.graphics.lineTo(this.width, y2);
      this.graphics.lineTo(x2Right, y2);
      this.graphics.closePath();
      this.graphics.fill();

      // Draw red barriers on edges
      const barrierWidth = 5;
      this.graphics.fillStyle(0xcc0000);
      // Left barrier
      this.graphics.fillRect(x1Left - barrierWidth, y2, barrierWidth, y1 - y2);
      // Right barrier
      this.graphics.fillRect(x1Right, y2, barrierWidth, y1 - y2);
    }

    this.graphics.setDepth(-5);
  }

  // Draw lane markings
  drawLaneMarkings(offset = 0, playerLaneOffset = 0) {
    const segments = 30;
    const segmentLength = this.drawDistance / segments;
    const dashLength = 4;
    const gapLength = 4;

    // Lane positions in world space
    const laneLines = [-50, 50]; // Two dividing lines for 3 lanes

    for (const laneLine of laneLines) {
      for (let i = 0; i < segments; i++) {
        // Offset for animation - subtract to make lines come towards player
        const adjustedI = i - (offset % (dashLength + gapLength));
        const isDash = Math.floor(adjustedI / dashLength) % 2 === 0;

        if (!isDash) continue;

        const z1 = (i + 1) * segmentLength;
        const z2 = Math.min((i + 1 + dashLength * 0.3) * segmentLength, (i + 2) * segmentLength);

        const y1 = this.worldZToScreenY(z1);
        const y2 = this.worldZToScreenY(z2);

        if (y1 <= this.vanishingPointY) continue;

        const x1 = this.worldXToScreenX(laneLine - playerLaneOffset, z1, false);
        const x2 = this.worldXToScreenX(laneLine - playerLaneOffset, z2, false);

        const lineWidth = Math.max(1, this.getScaledWidth(3, z1));

        this.graphics.lineStyle(lineWidth, 0xffffff);
        this.graphics.beginPath();
        this.graphics.moveTo(x1, y1);
        this.graphics.lineTo(x2, y2);
        this.graphics.stroke();
      }
    }
  }

  // Draw a vehicle in perspective
  drawVehicle(container, worldX, worldZ, vehicleWidth, vehicleHeight, color, isPlayer = false) {
    if (worldZ <= 0) {
      container.setVisible(false);
      return;
    }

    const screenY = this.worldZToScreenY(worldZ);
    const screenX = this.worldXToScreenX(worldX, worldZ, worldZ < 30);

    // If off screen, hide
    if (screenY <= this.vanishingPointY || screenY >= this.height ||
        screenX < -100 || screenX > this.width + 100) {
      container.setVisible(false);
      return;
    }

    const scaledWidth = this.getScaledWidth(vehicleWidth, worldZ);
    const scaledHeight = this.getScaledHeight(vehicleHeight, worldZ);

    // Scale and position the container
    const scale = Math.max(0.1, Math.min(3, 50 / worldZ));
    container.setScale(scale);
    container.setPosition(screenX, screenY - scaledHeight / 2);
    container.setVisible(true);

    // Depth sorting - closer objects on top
    container.setDepth(1000 - worldZ);

    return { screenX, screenY, scale };
  }
}

// Export singleton factory
export function createPerspectiveRenderer(scene, config) {
  return new PerspectiveRenderer(scene, config);
}
