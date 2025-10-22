class ScoreManager {
    constructor() {
        this.score = 0;
        this.lives = 3;
        this.startTime = null;
        this.timeBonus = 0;
        
        this.pausedTime = 0;
        this.pauseStartTime = null;

        // Performance: Update time display only 10 times per second (instead of 60)
        this.timeUpdateCounter = 0;
        this.timeUpdateRate = 6; 

        this.createScoreDisplay();
    }

    createScoreDisplay() {
        this.scoreElement = document.createElement('div');
        this.scoreElement.className = 'score-display';
        this.scoreElement.style.position = 'absolute';
        this.scoreElement.style.top = '10px';
        this.scoreElement.style.right = '10px';
        this.scoreElement.style.color = 'white';
        this.scoreElement.style.fontFamily = 'Arial, sans-serif';
        this.scoreElement.style.fontSize = '20px';
        this.scoreElement.style.zIndex = '1000';
        
        this.timeElement = document.createElement('div');
        this.timeElement.className = 'time-display';
        this.timeElement.style.position = 'absolute';
        this.timeElement.style.top = '40px';
        this.timeElement.style.right = '10px';
        this.timeElement.style.color = 'white';
        this.timeElement.style.fontFamily = 'Arial, sans-serif';
        this.timeElement.style.fontSize = '20px';
        this.timeElement.style.zIndex = '1000';

        this.livesElement = document.createElement('div');
        this.livesElement.className = 'lives-display';
        this.livesElement.style.position = 'absolute';
        this.livesElement.style.top = '70px';
        this.livesElement.style.right = '10px';
        this.livesElement.style.color = 'white';
        this.livesElement.style.fontFamily = 'Arial, sans-serif';
        this.livesElement.style.fontSize = '20px';
        this.livesElement.style.zIndex = '1000';

        this.updateScoreDisplay(); 
        this.updateTimeDisplay();
    }

    /**
     * Reinstated: Stops time calculation and clears the current time.
     * This method is called by main.js when the game ends or a level completes.
     */
    stopTimeUpdate() {
        // Clear the start time, effectively stopping the timer
        this.startTime = null; 
        this.pauseStartTime = null; 
        this.updateTimeDisplay(); 
    }

    startLevel() {
        this.startTime = Date.now();
    }

    addBrickPoints(brickType) {
        const points = brickType * 100;
        this.score += points;
        this.updateScoreDisplay(); 
        return points;
    }

    pause() {
        if (this.startTime && !this.pauseStartTime) {
            this.pauseStartTime = Date.now();
            // The time display will naturally freeze because render() logic uses getElapsedTime()
        }
    }

    resume() {
        if (this.pauseStartTime) {
            this.pausedTime += Date.now() - this.pauseStartTime;
            this.pauseStartTime = null;
        }
    }

    getElapsedTime() {
        if (!this.startTime) return 0;
        const now = Date.now();
        const totalTime = now - this.startTime;
        const currentPausedTime = this.pauseStartTime ? (now - this.pauseStartTime) : 0;
        return (totalTime - this.pausedTime - currentPausedTime) / 1000;
    }

     /**
     * Converts total seconds into the 'MM:SS' format for API submission and display.
     * @param {number} totalSeconds The total elapsed time in seconds.
     * @returns {string} Time formatted as "MM:SS".
     */
    _formatTime(totalSeconds) {
        if (totalSeconds < 0) totalSeconds = 0;
        
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = Math.floor(totalSeconds % 60);
        
        // Pad with leading zeros (e.g., 5 becomes 05)
        const paddedMinutes = String(minutes).padStart(2, '0');
        const paddedSeconds = String(seconds).padStart(2, '0');
        
        return `${paddedMinutes}:${paddedSeconds}`;
    }

    /**
     * Returns the current total game time in milliseconds, which is correctly
     * tracked in the main game loop's global 'gameTimeElapsed' variable.
     * @returns {number} Total accumulated time in milliseconds.
     */
    getTimeForSubmission() {
        // 🚨 CRITICAL FIX: Use the method injected by main.js to retrieve 
        // the total, accumulated time in milliseconds.
        if (typeof this.getTotalGameTimeMs === 'function') {
            return this.getTotalGameTimeMs();
        }
        
        // Fallback: If the getter wasn't injected, return 0.
        console.warn("ScoreManager: getTotalGameTimeMs getter is missing. Game time submission will be 0.");
        return 0; 
    }

    reset() {
        this.stopTimeUpdate();
        
        this.score = 0;
        this.lives = 3; // ✅ Ensure lives are reset to the starting value
        this.timeBonus = 0;
        this.pausedTime = 0;
        
        this.updateScoreDisplay();
        this.updateTimeDisplay();
    }
    
    updateScoreDisplay() {
        this.scoreElement.textContent = `Score: ${this.score}`;
        this.livesElement.textContent = `Lives: ${this.lives}`;
    }

    // js/ScoreManager.js (Updated updateTimeDisplay method)

    updateTimeDisplay() {
        const elapsedSeconds = this.getElapsedTime();
        
        if (this.startTime) {
            // Display seconds with one decimal point for a smooth in-game timer look
            // OR use _formatTime for cleaner MM:SS:
            const formattedTime = this._formatTime(elapsedSeconds);
            this.timeElement.textContent = `Time: ${formattedTime}`;
        } else {
            // When stopped, display the calculated time or 00:00
            const formattedTime = this._formatTime(elapsedSeconds);
            this.timeElement.textContent = `Time: ${formattedTime}`;
        }
    }
    
    /**
     * Performance: Called by the main game loop every frame, but only updates the DOM 10 times per second.
     */
    render() {
        // Only run the throttle logic if the game time is currently running (i.e., not stopped or paused)
        if (this.startTime && !this.pauseStartTime) { 
            this.timeUpdateCounter++;

            if (this.timeUpdateCounter >= this.timeUpdateRate) {
                this.updateTimeDisplay();
                this.timeUpdateCounter = 0;
            }
        }
    }

    reset() {
        this.stopTimeUpdate(); // Stop time and clear startTime
        
        this.score = 0;
        this.lives = 3;
        this.timeBonus = 0;
        this.pausedTime = 0;
        
        this.updateScoreDisplay();
        this.updateTimeDisplay(); // Display 0.0s after reset
    }

    // js/ScoreManager.js (Updated calculateTimeBonus method)

    calculateTimeBonus() {
        if (!this.startTime) return 0;
        const timeTaken = this.getElapsedTime(); // This is in seconds
        
        // Time bonus logic remains the same (just ensuring context is seconds)
        if (timeTaken <= 100) {
            this.timeBonus = Math.max(1000 - Math.floor(timeTaken * 10), 100);
        } else {
            this.timeBonus = Math.max(100 - Math.floor((timeTaken - 100) * 2), 10);
        }
        return this.timeBonus;
    }

    getFinalScore() {
        return this.score + this.calculateTimeBonus();
    }

    /**
     * Correct: Returns true if the game should enter the 'gameOver' state.
     */
    loseLife() {
        this.lives--;
        this.updateScoreDisplay(); 
        return this.lives <= 0; // CRITICAL: Returns true to trigger gameOver in main.js
    }

    addToGameScreen(gameScreen) {
        gameScreen.element.appendChild(this.scoreElement);
        gameScreen.element.appendChild(this.timeElement);
        gameScreen.element.appendChild(this.livesElement);
    }
}