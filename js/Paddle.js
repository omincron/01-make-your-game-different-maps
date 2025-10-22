class Paddle {
  constructor() {
    this.element = null;
    this.gameScreenWidth = GAME_CONSTANTS.SCREEN_WIDTH; 
    // Sprite positions for different paddle sizes (from sprite sheet bottom row)
    this.spritePositions = GAME_CONSTANTS.PADDLE_SPRITE_POSITIONS;

    this.currentState = GAME_CONSTANTS.PADDLE_STATES.NORMAL;
    this.x = GAME_CONSTANTS.PADDLE_DEFAULT_POSITION.X;
    this.y = GAME_CONSTANTS.PADDLE_DEFAULT_POSITION.Y;
    this.speed = GAME_CONSTANTS.PADDLE_SPEEDS.DEFAULT;
    this.bounds = {
      left: 0, right: 0, top: 0, bottom: 0,
    };

    this.createPaddleElement();
    this.updateSize();
  }

  createPaddleElement() {
    this.element = document.createElement("div");
    this.element.id = "paddle";
    this.element.className = this.currentState;

    // Set positioning
    this.element.style.position = "absolute";
    this.element.style.zIndex = "100";

    // Set up sprite background
    this.element.style.backgroundImage = `url(${GAME_CONSTANTS.ASSETS.SPRITE_SHEET})`;
    this.element.style.backgroundRepeat = "no-repeat";
    this.element.style.imageRendering = "pixelated";
  }

  setState(newState) {
    if (GAME_CONSTANTS.PADDLE_STATES[newState.toUpperCase()]) {
      this.currentState = GAME_CONSTANTS.PADDLE_STATES[newState.toUpperCase()];
      this.element.className = this.currentState;
      this.updateSize();
    }
  }

  updateSize() {
    const sprite = this.spritePositions[this.currentState.toUpperCase()];

    // Set element dimensions
    this.element.style.width = sprite.width + "px";
    this.element.style.height = sprite.height + "px";

    // Set sprite background position
    this.element.style.backgroundPosition = `-${sprite.x}px -${sprite.y}px`;

    this.updatePosition();
  }

  updatePosition() {
    // 1. Use CSS transform: translate() for high-performance updates.
    // This property only triggers the cheapest 'Composite' step in the
    // browser's rendering pipeline (GPU-accelerated).
    this.element.style.transform = `translate(${Math.floor(this.x)}px, ${this.y}px)`;

    
    // 2. Add will-change to promote the element to its own rendering layer.
    // This is a hint to the browser to prepare for animation.
    if (!this.element.dataset.willChangeSet) {
        this.element.style.willChange = 'transform';
        this.element.dataset.willChangeSet = 'true'; // Set a flag to do this only once
    }
}

  getWidth() {
    return this.spritePositions[this.currentState.toUpperCase()].width;
  }

  getHeight() {
    return this.spritePositions[this.currentState.toUpperCase()].height;
  }

  update(deltaTime, inputHandler) {
    const deltaSeconds = deltaTime / 1000;

    if (inputHandler.isLeftPressed()) {
      this.x -= this.speed * deltaSeconds;
    }

    if (inputHandler.isRightPressed()) {
      this.x += this.speed * deltaSeconds;
    }

    this.x = Math.max(0, Math.min(this.x, this.gameScreenWidth - this.getWidth() - (2 * GAME_CONSTANTS.SCREEN_BORDER_WIDTH)));

    this.updatePosition();
  }

  setGameScreenWidth(width) {
    this.gameScreenWidth = width;
  }

  

  getBounds() {
    // OPTIMIZATION: Update the pre-allocated object instead of creating a new one
    this.bounds.left = this.x;
    this.bounds.right = this.x + this.getWidth(); 
    this.bounds.top = this.y;
    this.bounds.bottom = this.y + this.getHeight();
    
    return this.bounds;
}

  getCenterX() {
    return this.x + this.getWidth() / 2;
  }
}