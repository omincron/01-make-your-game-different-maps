// js/BrickPool.js (OPTIMIZED)

class BrickPool {
    /**
     * @param {GameScreen} gameScreen The screen element to append bricks to.
     * @param {number} maxBricks The maximum number of bricks to pre-create.
     */
    constructor(gameScreen, maxBricks) {
        this.freePool = []; // Stores available (isDestroyed = true) bricks
        this.activePool = []; // Stores currently active (isDestroyed = false) bricks
        
        this.gameScreen = gameScreen;
        this.maxBricks = maxBricks;
        
        this.initializePool(); 
    }

    // initializePool, getBrick, and resetPool methods remain the same (they are already O(1) or run only on load/reset).

    initializePool() {
        //console.log(`Pre-creating ${this.maxBricks} brick elements for the pool.`);
        
        for (let i = 0; i < this.maxBricks; i++) {
            const brick = new Brick(0, 0, 1); 
            this.gameScreen.appendChild(brick.element);
            brick.isDestroyed = true;
            brick.hide(); 
            this.freePool.push(brick);
        }
        this.activePool.length = 0; 
    }

    getBrick() {
        const availableBrick = this.freePool.pop(); 
        
        if (availableBrick) {
            this.activePool.push(availableBrick);
            availableBrick.isDestroyed = false; 
            return availableBrick;
        }

        //console.error("Brick pool is depleted! Cannot create a new brick dynamically. Increase MAX_BRICKS_IN_LEVEL.");
        return null; 
    }

    /**
     * CRITICAL PERFORMANCE FIX: Uses O(1) Swap-and-Pop technique to remove the brick
     * from the activePool, eliminating frame-dropping O(N) array shifts.
     * @param {Brick} brick The brick object to return to the pool.
     */
    returnBrick(brick) {
        // 1. Visually hide the brick element
        brick.hide(); 
        
        // 2. Mark as available
        brick.isDestroyed = true; 

        // Find and remove the brick from the active list
        const index = this.activePool.indexOf(brick); // Still O(N) lookup
        
        if (index > -1) {
            // Check if the brick is the last element (already O(1))
            if (index === this.activePool.length - 1) {
                this.activePool.pop();
            } else {
                // O(1) Swap-and-Pop: Replace the element at 'index' with the last element
                this.activePool[index] = this.activePool[this.activePool.length - 1];
                this.activePool.pop(); // Remove the now-duplicate last element
            }
        }
        
        // 4. Add the brick back to the free list stack (O(1))
        this.freePool.push(brick);
    }
    
    resetPool() {
        while (this.activePool.length > 0) {
            const brick = this.activePool.pop();
            brick.hide();
            brick.isDestroyed = true;
            this.freePool.push(brick);
        }
    }

    getActiveBricks() {
        return this.activePool;
    }
}