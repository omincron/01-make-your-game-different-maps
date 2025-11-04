// Game Constants
const GAME_CONSTANTS = {

   BACKGROUNDS: {
        1: 'assets/images/background_level1.jpg',
        2: 'assets/images/background_level2.jpg',
        3: 'assets/images/background_level2.jpg', // Fallback to level 2 background
        4: 'assets/images/background_level1.jpg', // Fallback to level 1 background
        5: 'assets/images/background_level2.jpg', // Fallback to level 2 background
    },
  // Game Screen
  SCREEN_WIDTH: 800,
  SCREEN_HEIGHT: 600,
  SCREEN_BORDER_WIDTH: 2,
  SCREEN_BORDER_COLOR: "#16213e",
  SCREEN_BOX_SHADOW: "0 0 20px rgba(0, 0, 0, 0.5)",

  // Performance settings
  TARGET_FPS: 60,
  MIN_ACCEPTABLE_FPS: 60,
  FRAME_TIME: 1000 / 60, // Target 60 FPS
  MAX_DELTA_TIME: 16.67, // Cap at ~60 FPS
  FPS_LOG_INTERVAL: 60,  // Log FPS every second at 60fps

  // Paddle
  PADDLE_SPEEDS: {
    DEFAULT: 300,
  },

  PADDLE_SPRITE_POSITIONS: {
    SMALL: { x: 192, y: 116, width: 80, height: 16 },
    NORMAL: { x: 160, y: 84, width: 112, height: 16 },
    BIG: { x: 4, y: 116, width: 154, height: 16 },
  },

  PADDLE_DEFAULT_POSITION: {
    X: 350,
    Y: 560,
  },

  // Ball
  BALL_SIZE: 20,
  BALL_DEFAULT_VELOCITY: {
    X: 200,
    Y: -200,
  },
 BALL_DEFAULT_POSITION: {
    X: 390, // Center of screen - half ball size (800/2 - 20/2)
    Y: 540, // Above the paddle
  },
  BALL_SPEED_INCREASE_INTERVAL: 30000, // Increase speed every 30 seconds (in ms)
  BALL_SPEED_INCREASE_FACTOR: 1.2,     // Increase speed by 10% (x1.1)
  BALL_MAX_SPEED: 800,
  BALL_SPRITE_POSITION: { x: 2, y: 82 },

  // Assets
  ASSETS: {
    SPRITE_SHEET: "assets/images/BasicArkanoidPack.png",
  },

  // Game Loop
  FPS_LOG_INTERVAL: 60,

  // Bricks
  BRICK_WIDTH: 65,
  BRICK_HEIGHT: 32,
  BRICK_ROWS: 8,
  BRICK_COLS: 10,
  BRICK_PADDING: 3,
  BRICK_OFFSET_TOP: 20,
  BRICK_OFFSET_LEFT: 25,

  BRICK_COLORS: [
    { sprite: { x: 0, y: 0 } }, // Orange
    { sprite: { x: 72, y: 0 } }, // Red
    { sprite: { x: 144, y: 0 } }, // Green
    { sprite: { x: 216, y: 0 } }, // Blue
    { sprite: { x: 0, y: 40 } }, // Pink
    { sprite: { x: 72, y: 40 } }, // Cyan
    { sprite: { x: 144, y: 40 } }, // Yellow
    { sprite: { x: 216, y: 40 } }, // Purple
  ],

  // States
  PADDLE_STATES: {
    SMALL: "small",
    NORMAL: "normal",
    BIG: "big",
  },
};
