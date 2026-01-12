// Game configuration
export const GAME_WIDTH = 800;
export const GAME_HEIGHT = 600;
export const LANE_WIDTH = 80;
export const ROAD_WIDTH = LANE_WIDTH * 3;

// Lane positions (center of each lane)
export const LANES = {
  LEFT: -LANE_WIDTH,    // Lane 3 - slow lane
  MIDDLE: 0,            // Lane 2 - middle lane
  RIGHT: LANE_WIDTH     // Lane 1 - fast lane
};

// Speed conversion: 1 pixel/frame at 60fps = some kmph
// We'll use a scale factor for visual feel
export const SPEED_SCALE = 0.5;

// Player cars with stats
export const PLAYER_CARS = {
  BUGATTI_VEYRON: {
    name: 'Bugatti Veyron',
    acceleration: 20,      // Highest acceleration
    topSpeed: 400,         // Top speed 400 km/h
    handling: 8,
    color: 0x1e90ff,       // Blue
    width: 40,
    height: 80
  },
  HONDA_CIVIC: {
    name: 'Honda Civic',
    acceleration: 8,       // Mid acceleration
    topSpeed: 180,         // Mid top speed
    handling: 7,
    color: 0x32cd32,       // Green
    width: 38,
    height: 75
  },
  AUDI_R8: {
    name: 'Audi R8',
    acceleration: 14,      // High acceleration
    topSpeed: 250,         // Top speed 250 km/h
    handling: 9,
    color: 0xff4500,       // Red-orange
    width: 40,
    height: 78
  },
  BMW_M5: {
    name: 'BMW M5',
    acceleration: 16,      // High acceleration
    topSpeed: 300,         // Top speed 300 km/h
    handling: 8,
    color: 0x4b0082,       // Indigo
    width: 40,
    height: 78
  }
};

// Color options for player cars
export const CAR_COLORS = [
  { name: 'Blue', hex: 0x1e90ff },
  { name: 'Red', hex: 0xff4444 },
  { name: 'Green', hex: 0x32cd32 },
  { name: 'Yellow', hex: 0xffd700 },
  { name: 'Purple', hex: 0x9932cc },
  { name: 'Orange', hex: 0xff8c00 },
  { name: 'White', hex: 0xffffff },
  { name: 'Black', hex: 0x333333 }
];

// Civilian vehicles
export const CIVILIAN_VEHICLES = {
  TRUCK: {
    name: 'Truck',
    minSpeed: 40,
    maxSpeed: 60,
    allowedLanes: ['LEFT', 'MIDDLE'],
    width: 50,
    height: 120,
    color: 0x8b4513
  },
  BUS: {
    name: 'Bus',
    minSpeed: 60,
    maxSpeed: 80,
    allowedLanes: ['LEFT', 'MIDDLE'],
    width: 45,
    height: 110,
    color: 0xffa500
  },
  BUS_SHIVNERI: {
    name: 'Shivneri Bus',
    minSpeed: 80,
    maxSpeed: 100,
    allowedLanes: ['LEFT', 'MIDDLE', 'RIGHT'],
    width: 45,
    height: 110,
    color: 0x800080  // Purple tint for Shivneri
  },
  SUV: {
    name: 'SUV',
    minSpeed: 80,
    maxSpeed: 100,
    allowedLanes: ['LEFT', 'MIDDLE', 'RIGHT'],
    width: 42,
    height: 85,
    color: 0x2f4f4f
  },
  HATCHBACK: {
    name: 'Hatchback',
    minSpeed: 60,
    maxSpeed: 80,
    allowedLanes: ['LEFT', 'MIDDLE', 'RIGHT'],
    width: 36,
    height: 65,
    color: 0x87ceeb
  },
  SEDAN: {
    name: 'Sedan',
    minSpeed: 60,
    maxSpeed: 100,
    allowedLanes: ['LEFT', 'MIDDLE', 'RIGHT'],
    width: 38,
    height: 75,
    color: 0xc0c0c0
  }
};

// Physics settings
export const FRICTION = 0.98;
export const LANE_CHANGE_SPEED = 200;

// Audio keys
export const AUDIO = {
  ENGINE: 'engine',
  COLLISION: 'collision',
  COUNTDOWN: 'countdown',
  HORN: 'horn'
};

// Local storage keys
export const STORAGE_KEYS = {
  HIGH_SCORES: 'highway_car_high_scores',
  SETTINGS: 'highway_car_settings'
};
