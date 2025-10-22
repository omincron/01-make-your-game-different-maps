// js/Menu.js (Final Corrected Version for Performance and Visibility)

class Menu {
    constructor() {
        this.element = null;
        this.isVisible = false;
        this.callbacks = {
            resume: null,
            restart: null,
            returnHome: null
        };

        this.titleElement = null;
        this.resumeButton = null;
        this.restartButton = null;
        this.homeButton = null;

        this.createMenuElement();
    }

    createMenuElement() {
        this.element = document.createElement("div");
        this.element.id = "gameMenu";
        this.element.className = ""; // Ensure no conflicting class is used

        // CRITICAL FIX: The element.style properties for position, width, height, 
        // background, and display are REMOVED. These must be defined in style.css 
        // under #gameMenu so the visibility class can override them.
        this.element.style.zIndex = "1000"; // Keep z-index to ensure it sits on top

        // --- Content Wrapper ---
        const content = document.createElement("div");
        content.style.textAlign = "center";
        
        this.titleElement = document.createElement("h2");
        this.titleElement.textContent = "PAUSED";
        content.appendChild(this.titleElement);
        
        const buttonContainer = document.createElement("div");
        buttonContainer.style.marginTop = "20px";
        
        // --- Buttons ---
        this.resumeButton = this.createButton("RESUME GAME", this.resumeGame.bind(this), "primary-btn");
        this.restartButton = this.createButton("RESTART LEVEL", this.restartGame.bind(this), "secondary-btn");
        this.homeButton = this.createButton("RETURN TO HOME", this.returnHome.bind(this), "secondary-btn");

        buttonContainer.appendChild(this.resumeButton);
        buttonContainer.appendChild(this.restartButton);
        buttonContainer.appendChild(this.homeButton);
        
        content.appendChild(buttonContainer);
        this.element.appendChild(content);

        // NOTE: The element must be appended to the gameScreen element in main.js's initialization code!
    }
    
    // Helper function to create standardized buttons
    createButton(text, callback, className) {
        const button = document.createElement("button");
        button.textContent = text;
        button.className = className; // Use the global button classes from style.css
        button.addEventListener("click", callback);
        return button;
    }

    setCallbacks(resume, restart, returnHome) {
        this.callbacks.resume = resume;
        this.callbacks.restart = restart;
        this.callbacks.returnHome = returnHome;
    }

    resumeGame() {
        if (this.callbacks.resume) {
            this.callbacks.resume();
        }
        this.hide();
    }
    
    restartGame() {
        if (this.callbacks.restart) {
            this.callbacks.restart();
        }
        this.hide();
    }

    updateContent(type) {
        // --- CRITICAL VISIBILITY LOGIC ---
        // We use element.style.display for buttons, as it doesn't cause a major reflow 
        // when only applied to a few small elements inside an already hidden container.

        // Ensure restart button is always present for game over/paused states
        this.restartButton.style.display = "block";

        if (type === 'gameOver') {
            this.titleElement.textContent = "GAME OVER";
            this.resumeButton.style.display = "none";
            this.homeButton.style.display = "block";
        } else if (type === 'levelComplete') {
             // NOTE: Level Complete Screen is handled by UIInitializer, this should not run.
            this.titleElement.textContent = "LEVEL COMPLETE";
            this.resumeButton.style.display = "none";
            this.homeButton.style.display = "block"; 
        } else { // 'paused' is the default
            this.titleElement.textContent = "PAUSED";
            this.resumeButton.style.display = "block";
            this.homeButton.style.display = "block";
        }
    }

    /**
     * CRITICAL PERFORMANCE FIX: Uses CSS class 'visible' to toggle visibility
     * using GPU-accelerated opacity/visibility properties, avoiding reflow.
     */
    show(type = 'paused') {
        this.updateContent(type);
        this.element.classList.add('visible'); 
        this.isVisible = true;
    }

    /**
     * CRITICAL PERFORMANCE FIX: Removes CSS class 'visible'.
     */
    hide() {
        this.element.classList.remove('visible'); 
        this.isVisible = false;
    }
    
    returnHome() {
        if (this.callbacks.returnHome) {
            this.callbacks.returnHome();
        }
        this.hide();
    }
}