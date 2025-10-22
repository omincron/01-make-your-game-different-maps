// js/Ball.js (Corrected and Consolidated)

class Ball {
  constructor() {
    this.element = null;
    
    // Initialize position properties
    this.x = GAME_CONSTANTS.BALL_DEFAULT_POSITION.X;
    this.y = GAME_CONSTANTS.BALL_DEFAULT_POSITION.Y;
    
    // vx and vy are set properly in launch()
    this.vx = 0; 
    this.vy = 0;

    // Interpolation properties
    this.prevX = this.x;
    this.prevY = this.y;
        
    this.size = GAME_CONSTANTS.BALL_SIZE;
    this.gameScreenWidth = GAME_CONSTANTS.SCREEN_WIDTH;
    this.gameScreenHeight = GAME_CONSTANTS.SCREEN_HEIGHT;
    this.bounds = { left: 0, right: 0, top: 0, bottom: 0 };

    this.isAttached = true; 

    // Initialize persistent speed magnitude from default velocity
    const defaultVx = GAME_CONSTANTS.BALL_DEFAULT_VELOCITY.X;
    const defaultVy = GAME_CONSTANTS.BALL_DEFAULT_VELOCITY.Y;
    this.currentSpeedMagnitude = Math.sqrt(defaultVx * defaultVx + defaultVy * defaultVy);

    this.createBallElement();
  }

  // CRITICAL: Used by the physics loop to set the ball's calculated position
  setPhysicsPosition() {
    this.element.style.transform = `translate3d(${Math.floor(this.x)}px, ${Math.floor(this.y)}px, 0)`;
  }

  // CRITICAL: Used by the renderVisuals loop to draw the interpolated position
  render(alpha) {
      if (this.isAttached) {
          this.setPhysicsPosition(); // If attached, render the current position
          return;
      }
      
      // Interpolate the visual position: P_visual = P_prev + (P_current - P_prev) * alpha
      const visualX = this.prevX + (this.x - this.prevX) * alpha;
      const visualY = this.prevY + (this.y - this.prevY) * alpha;
      
      this.element.style.transform = `translate3d(${Math.floor(visualX)}px, ${Math.floor(visualY)}px, 0)`;
  }

  // CRITICAL: Runs in the fixed time step loop for physics updates
  update(deltaTime) {
    if (this.isAttached) {
        return;
    }
    
    // 1. Store current position as previous before calculating the next one
    this.prevX = this.x;
    this.prevY = this.y;
    
    const deltaSeconds = deltaTime / 1000;

    // 2. Calculate the next physical position
    this.x += this.vx * deltaSeconds;
    this.y += this.vy * deltaSeconds;

    // 3. Boundary checks
    if (this.x <= 0) {
      this.x = 0;
      this.vx = Math.abs(this.vx);
    }const max_x = this.gameScreenWidth - this.size - (2 * GAME_CONSTANTS.SCREEN_BORDER_WIDTH) - 1;
    if (this.x >= max_x) {
      this.x = max_x;
      this.vx = -Math.abs(this.vx);
    }

    if (this.y <= 0) {
      this.y = 0;
      this.vy = Math.abs(this.vy);
    }
    
    // NOTE: setPhysicsPosition is NOT called here. Rendering is handled by render().
  }

  increaseSpeed() {
    const factor = GAME_CONSTANTS.BALL_SPEED_INCREASE_FACTOR;
    const maxSpeed = GAME_CONSTANTS.BALL_MAX_SPEED;

    const currentSpeedSquared = this.vx * this.vx + this.vy * this.vy;
    const currentSpeed = Math.sqrt(currentSpeedSquared);

    let newSpeed = currentSpeed * factor;

    if (newSpeed > maxSpeed) {
      newSpeed = maxSpeed;
    }

    if (newSpeed > currentSpeed) {
        const ratio = newSpeed / currentSpeed;

        this.vx *= ratio;
        this.vy *= ratio;
        
        this.currentSpeedMagnitude = newSpeed;
    }
  }

  launch(initialDirectionX) {
      this.isAttached = false;
      
      const defaultVx = GAME_CONSTANTS.BALL_DEFAULT_VELOCITY.X;
      const defaultVy = GAME_CONSTANTS.BALL_DEFAULT_VELOCITY.Y;
      const defaultMagnitude = Math.sqrt(defaultVx * defaultVx + defaultVy * defaultVy);
      
      const scaleFactor = this.currentSpeedMagnitude / defaultMagnitude;

      // Vertical launch logic (initialDirectionX is 0)
      if (initialDirectionX === 0) {
          this.vx = 0;
      } else {
          // Fallback for angled launch
          this.vx = (initialDirectionX > 0 ? defaultVx : -defaultVx) * scaleFactor;
      }
      this.vy = defaultVy * scaleFactor; // Will be negative (upward)
  }

  reset(paddle) {
    // Speed (currentSpeedMagnitude) is intentionally preserved across lives
    this.isAttached = true;
    
    if (paddle) {
        this.positionOnPaddle(paddle);
      } else {
        this.x = GAME_CONSTANTS.BALL_DEFAULT_POSITION.X;
        this.y = GAME_CONSTANTS.BALL_DEFAULT_POSITION.Y;
        this.setPhysicsPosition();
      }
  }

  positionOnPaddle(paddle) {
    // The ball's X position tracks the paddle's X position.
    this.x = paddle.getCenterX() - this.size / 2;
    this.y = paddle.getBounds().top - this.size;
    
    // Ensure prev position also tracks the paddle when attached (for interpolation reset)
    this.prevX = this.x;
    this.prevY = this.y;
  }

  checkPaddleCollision(paddle) {
    if (this.isAttached) {
        return;
    }

    const ballBounds = this.getBounds();
    const paddleBounds = paddle.getBounds();

    if (
      ballBounds.right >= paddleBounds.left &&
      ballBounds.left <= paddleBounds.right &&
      ballBounds.bottom >= paddleBounds.top &&
      ballBounds.top <= paddleBounds.bottom
    ) {
      if (this.vy > 0) {
        this.vy = -Math.abs(this.vy);
        this.y = paddleBounds.top - this.size;

        const paddleCenter =
          paddleBounds.left + (paddleBounds.right - paddleBounds.left) / 2;
        const ballCenter = this.x + this.size / 2;
        const hitOffset =
          (ballCenter - paddleCenter) /
          ((paddleBounds.right - paddleBounds.left) / 2);

        // Angle the reflection based on the hit offset
        this.vx = hitOffset * this.currentSpeedMagnitude * 0.7; 
      }
    }
  }

  createBallElement() {
    this.element = document.createElement("div");
    this.element.id = "ball";
    this.element.className = "ball";

    this.element.style.position = "absolute";
    this.element.style.width = this.size + "px";
    this.element.style.height = this.size + "px";
    this.element.style.borderRadius = "50%";

    this.element.style.zIndex = "1000";

    this.element.style.transform = "translate3d(0, 0, 0)"; 
    
    this.element.style.backgroundImage = `url(${GAME_CONSTANTS.ASSETS.SPRITE_SHEET})`;
    this.element.style.backgroundRepeat = "no-repeat";

    const spritePos = GAME_CONSTANTS.BALL_SPRITE_POSITION;
    this.element.style.backgroundPosition = `-${spritePos.x}px -${spritePos.y}px`;
    
    this.element.style.width = this.size + "px";
    this.element.style.height = this.size + "px";
  }

  getIsAttached() {
      return this.isAttached;
  }

  getBounds() {
    this.bounds.left = this.x;
    this.bounds.right = this.x + this.size;
    this.bounds.top = this.y;
    this.bounds.bottom = this.y + this.size;
        
    return this.bounds;
  }

  isOutOfBounds() {
    return this.y > this.gameScreenHeight;
  }
  
  setGameScreenDimensions(width, height) {
    this.gameScreenWidth = width;
    this.gameScreenHeight = height;
  }
}