// js/Brick.js (Updated)

class Brick {
  constructor(x, y, colorIndex) {
    this.element = null;
    this.x = x;
    this.y = y;
    this.width = GAME_CONSTANTS.BRICK_WIDTH;
    this.height = GAME_CONSTANTS.BRICK_HEIGHT;
    this.colorIndex = colorIndex;
    this.maxHits = colorIndex; 
    this.currentHits = 0;
    // Note: colorIndex 1 is the first *breakable* brick, corresponding to array index 0.
    this.sprite = GAME_CONSTANTS.BRICK_COLORS[colorIndex - 1].sprite; 
    this.isDestroyed = false;
    this.bounds = {
      left: 0,
      right: 0,
      top: 0,
      bottom: 0,
    };

    this.createBrickElement();
  }

  createBrickElement() {
    this.element = document.createElement("div");
    this.element.className = "brick";
    this.element.style.position = "absolute";
    this.element.style.zIndex = "10";
    this.element.style.width = this.width + "px";
    this.element.style.height = this.height + "px";
    this.element.style.backgroundImage = `url(${GAME_CONSTANTS.ASSETS.SPRITE_SHEET})`;
    this.element.style.backgroundRepeat = "no-repeat";
    this.element.style.imageRendering = "pixelated";
    
    // CRITICAL FIX: Add translate3d(0, 0, 0) to force GPU layer promotion
    this.element.style.transform = "translate3d(0, 0, 0)"; 
  }

  /**
   * CRITICAL PERFORMANCE CHANGE: Use CSS transform for GPU-accelerated placement.
   */
  updatePosition() {
    this.element.style.transform = `translate3d(${this.x}px, ${this.y}px, 0)`;
  }

  show() {
      this.updatePosition(); 
      this.element.style.visibility = 'visible';
      this.isDestroyed = false;
  }
  
  updateSprite() {
    this.element.style.backgroundPosition = `-${this.sprite.x}px -${this.sprite.y}px`;
  }
  
  /**
   * NEW: Hides the brick by moving it far off-screen for reuse.
   */
  hide() {
    this.element.style.transform = `translate(-9999px, -9999px)`;
  }

  /**
   * NEW: Resets and prepares the brick object for use in a new level.
   */
  reuse(x, y, colorIndex) {
    this.x = x;
    this.y = y;
    this.colorIndex = colorIndex;
    this.maxHits = colorIndex; 
    this.currentHits = 0;
    this.isDestroyed = false;
    this.sprite = GAME_CONSTANTS.BRICK_COLORS[colorIndex - 1].sprite;
    
    this.updateSprite();
    this.updatePosition(); // Place it at the new, visible location
    this.element.style.opacity = 1; // Reset opacity
  }

  getBounds() {
    this.bounds.left = this.x;
    this.bounds.right = this.x + this.width;
    this.bounds.top = this.y;
    this.bounds.bottom = this.y + this.height;

    // Return the pre-allocated object
    return this.bounds; 
  }

  /**
   * Modified hit method for pooling. It hides the element instead of deleting it.
   */
  hit() {
    this.currentHits++;
    
    if (this.currentHits >= this.maxHits) {
        this.isDestroyed = true;
        // CRITICAL POOLING CHANGE: Hide the element instead of destroying it
        this.hide(); 
        if (typeof scoreManager !== 'undefined') {
            scoreManager.addBrickPoints(this.colorIndex + 1);
        }
        return true; // Brick was destroyed
    }

    this.updateAppearance();
    
    // Update sprite to the next damage state
    const newColorIndex = this.maxHits - this.currentHits;
    this.sprite = GAME_CONSTANTS.BRICK_COLORS[newColorIndex - 1].sprite;
    this.updateSprite();

    if (typeof scoreManager !== 'undefined') {
        scoreManager.addBrickPoints(Math.floor((this.colorIndex + 1) / 2));
    }
    
    return false; // Brick was not destroyed
  }

  updateAppearance() {
    // Make brick slightly transparent to show it's been hit
    const opacity = 1 - (this.currentHits / this.maxHits) * 0.3;
    this.element.style.opacity = opacity;
  }

  // The 'destroy' method is now obsolete and removed for pooling.

  checkCollision(ball) {
    if (this.isDestroyed) return false;

    const ballBounds = ball.getBounds();
    const brickBounds = this.getBounds();

    return (
      ballBounds.right >= brickBounds.left &&
      ballBounds.left <= brickBounds.right &&
      ballBounds.bottom >= brickBounds.top &&
      ballBounds.top <= brickBounds.bottom
    );
  }
}

// The obsolete BrickManager class has been removed entirely.