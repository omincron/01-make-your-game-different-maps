// InputHandler.js (FINAL VERSION)

class InputHandler {
    constructor() {
        this.keys = {};
        this.keyJustPressed = {};
        this.setupEventListeners();
    }
    
    setupEventListeners() {
        document.addEventListener('keydown', (e) => {
            // Map the space key (' ') to a consistent, named string 'spacebar'
            const key = e.key === ' ' ? 'spacebar' : e.key.toLowerCase();
            
            // Register a 'just pressed' event only if the key wasn't already down
            if (!this.keys[key]) {
                this.keyJustPressed[key] = true;
            }
            this.keys[key] = true;

            // Prevent default browser behavior (like scrolling for space/arrows)
            if (e.key === ' ' || e.key.includes('Arrow')) {
                e.preventDefault();
            }
        });
        
        document.addEventListener('keyup', (e) => {
            // Use the same mapping logic for consistency
            const key = e.key === ' ' ? 'spacebar' : e.key.toLowerCase();
            this.keys[key] = false;
            
            e.preventDefault();
        });
    }
    
    isKeyPressed(key) {
        return !!this.keys[key.toLowerCase()];
    }
    
    isLeftPressed() {
        return this.isKeyPressed('arrowleft') || this.isKeyPressed('a');
    }
    
    isRightPressed() {
        return this.isKeyPressed('arrowright') || this.isKeyPressed('d');
    }
    
    wasKeyJustPressed(key) {
        // This is correct as it checks the flag set in keydown
        return !!this.keyJustPressed[key.toLowerCase()];
    }
    
    isEscapeJustPressed() {
        return this.wasKeyJustPressed('escape');
    }
    
    isSpacebarJustPressed() {
        return this.wasKeyJustPressed('spacebar');
    }
    
    clearJustPressed() {
        // Called once per frame in the main game loop
        for (const key in this.keyJustPressed) {
            delete this.keyJustPressed[key];
        }
    }
}