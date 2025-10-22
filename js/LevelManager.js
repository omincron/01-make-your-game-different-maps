// js/LevelManager.js (Updated)

class LevelManager {
    constructor() {
        this.currentLevel = 1;
        this.maxLevels = 5;
        this.brickPatterns = {
            1: [
                [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
                [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
                [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
                [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
                [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
                [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
            ],
            2: [
                [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
                [2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2],
                [2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2],
                [2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2],
                [2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2],
                [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
            ],
            3: [
                [3, 1, 3, 3, 3, 3, 3, 3, 1, 1, 3],
                [1, 2, 2, 2, 2, 2, 2, 2, 2, 3, 1],
                [3, 2, 1, 1, 1, 1, 1, 1, 2, 1, 3],
                [3, 2, 1, 1, 1, 1, 1, 1, 2, 3, 1],
                [1, 2, 2, 2, 2, 2, 2, 2, 2, 1, 3],
                [3, 1, 3, 3, 3, 3, 3, 3, 1, 3, 1],
            ],
            4: [
                [1, 1, 3, 3, 3, 3, 3, 3, 1, 3, 1],
                [1, 3, 2, 2, 2, 2, 2, 2, 3, 3, 1],
                [3, 2, 1, 1, 1, 1, 1, 1, 2, 2, 3],
                [3, 2, 1, 1, 1, 1, 1, 1, 2, 2, 3],
                [1, 3, 2, 2, 2, 2, 2, 2, 3, 3, 1],
                [1, 1, 3, 3, 3, 3, 3, 3, 1, 3, 1],
            ],
            5: [
                [3, 2, 1, 1, 1, 1, 1, 1, 2, 3, 1],
                [2, 2, 1, 1, 1, 1, 1, 1, 2, 2, 2],
                [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
                [2, 1, 3, 3, 3, 3, 3, 3, 1, 2, 2],
                [2, 1, 3, 3, 3, 3, 3, 3, 1, 2, 2],
                [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
                [2, 2, 1, 1, 1, 1, 1, 1, 2, 2, 2],
                [3, 2, 1, 1, 1, 1, 1, 1, 2, 3, 1],  
            ]
        };

        this.levelConfigs = {
            1: { ballSpeed: 200, paddleSpeed: 400 },
            2: { ballSpeed: 240, paddleSpeed: 430 },
            3: { ballSpeed: 280, paddleSpeed: 460 },
            4: { ballSpeed: 320, paddleSpeed: 490 },
            5: { ballSpeed: 360, paddleSpeed: 520 }
        };
        this.brickPool = null;
    }

    getCurrentLevel() {
        return this.currentLevel;
    }

    isLastLevel() {
        return this.currentLevel === this.maxLevels;
    }

    nextLevel() {
        if (this.isLastLevel()) {
            return null;
        }
        this.currentLevel++;
        return this.getLevelConfig();
    }

    getLevelConfig(level = null) {
        const targetLevel = level || this.currentLevel;
        return this.levelConfigs[targetLevel];
    }

    /**
     * Set the BrickPool instance from the main game loop.
     */
    setBrickPool(brickPool) {
        this.brickPool = brickPool;
    }

    /**
     * Generates a level by reusing bricks from the BrickPool.
     * @param {number} level The level number to generate.
     * @returns {Brick[]} An array of currently active bricks.
     */
    generateLevel(level) {
        if (!this.brickPool) {
            //console.error("BrickPool is not set. Cannot generate level.");
            return [];
        }

        // 1. Reset the pool: hides all bricks and marks them for reuse
        this.brickPool.resetPool();

        const pattern = this.brickPatterns[level];

        for (let row = 0; row < pattern.length; row++) {
            for (let col = 0; col < pattern[row].length; col++) {
                const colorIndex = pattern[row][col];
                
                if (colorIndex > 0) {
                    const x = GAME_CONSTANTS.BRICK_OFFSET_LEFT + col * (GAME_CONSTANTS.BRICK_WIDTH + GAME_CONSTANTS.BRICK_PADDING);
                    const y = GAME_CONSTANTS.BRICK_OFFSET_TOP + row * (GAME_CONSTANTS.BRICK_HEIGHT + GAME_CONSTANTS.BRICK_PADDING);

                    // 2. Get a brick from the pool
                    const brick = this.brickPool.getBrick(); 
                    
                    // 3. Reuse it for the new position and type
                    brick.reuse(x, y, colorIndex); 
                }
            }
        }
        
        // Return the list of all currently active bricks for the Game loop's reference
        return this.brickPool.getActiveBricks();
    }
    
    /**
     * Clears all bricks by resetting the pool.
     */
    clearBricks() {
        if (this.brickPool) {
            this.brickPool.resetPool();
        }
    }
    
    // The obsolete 'createBricksProgressively' method has been removed.

    updateGameSpeed(ball, paddle) {
        const config = this.getLevelConfig();
        // Assuming the Game loop will use these values to update Ball and Paddle properties
        ball.speed = config.ballSpeed;
        paddle.speed = config.paddleSpeed;
    }

    reset() {
        this.currentLevel = 1;
        return this.getLevelConfig(1);
    }

    getLevelCompletionData(scoreManager) {
        return {
            level: this.currentLevel,
            timeSpent: scoreManager.getElapsedTime().toFixed(1),
            score: scoreManager.score,
            timeBonus: scoreManager.calculateTimeBonus(),
            totalScore: scoreManager.getFinalScore(),
            nextLevel: this.currentLevel + 1
        };
    }

    getBackgroundPath = (level = null) => {
        const targetLevel = level || this.currentLevel;
        return GAME_CONSTANTS.BACKGROUNDS[targetLevel];
    }
}