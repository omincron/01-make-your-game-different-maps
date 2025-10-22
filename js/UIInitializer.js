// js/UIInitializer.js

// js/UIInitializer.js

let _elements = {}; 
let _callbacks = {}; 

/**
 * Public function to set the references to functions outside this module.
 */
function setCallbacks(startGame, returnToHome) {
    _callbacks.startGame = startGame;
    _callbacks.returnToHome = returnToHome;
}

/**
 * Caches all necessary DOM elements and sets up event listeners.
 */
function initializeDOM(apiService, playerName) {
    // 1. Cache Level Complete Screen DOM references
    _elements.levelNumber = document.getElementById('levelNumber');
    _elements.levelTime = document.getElementById('levelTime');
    _elements.levelScore = document.getElementById('levelScore');
    _elements.timeBonus = document.getElementById('timeBonus');
    _elements.totalScore = document.getElementById('totalScore');
    _elements.nextLevelNumber = document.getElementById('nextLevelNumber');
    _elements.nextLevelBtn = document.getElementById('nextLevelBtn');
    _elements.gameBackground = document.getElementById('gameBackground');
    
    // 2. Cache Home Screen and Scoreboard DOM references
    const playBtn = document.getElementById('playBtn');
    const instructionsBtn = document.getElementById('instructionsBtn');

    // CRITICAL: Target the close icon specifically within the instructions modal
    const instructionsCloseIcon = document.querySelector('#instructionsModal .close'); 
    
    const scoreboardTableBody = document.getElementById('scoreboardTableBody');
    const scoreboardPagination = document.getElementById('scoreboardPagination');
    const scoreboardMessage = document.getElementById('scoreboardMessage');
    
    // 3. Initialize ScoreboardUI module
    if (window.ScoreboardUI) {
        window.ScoreboardUI.init(
            apiService, 
            playerName, 
            scoreboardTableBody, 
            scoreboardPagination, 
            scoreboardMessage
        );
    }

    // 4. Set up event listeners
    // Removed 'instructionsModalGotItBtn' from the check, and use the clean variable name
    if (playBtn && instructionsBtn && instructionsCloseIcon) {
        playBtn.addEventListener('click', () => _callbacks.startGame());
        instructionsBtn.addEventListener('click', showInstructions);
        
        // CLEANUP: Only one correct listener for the top-right X icon.
        instructionsCloseIcon.addEventListener('click', hideInstructions);
    } else {
        console.error("Required UI elements (buttons) not found!");
    }
}

/**
 * Shows the instructions modal.
 */
function showInstructions() {
    // Corrected to use classList
    document.getElementById('instructionsModal').classList.add('visible');
}

/**
 * Hides the instructions modal.
 */
function hideInstructions() {
    // Corrected to use classList
    document.getElementById('instructionsModal').classList.remove('visible');
}


/**
 * Controls screen visibility.
 * IMPORTANT: This is the primary screen switcher and needs to be globally available 
 * for other modules (like ScoreboardUI) to call it.
 * @param {string} screenId - The ID of the screen to activate.
 */
function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.remove('active');
    });
    const screenElement = document.getElementById(screenId);
    if (screenElement) {
        screenElement.classList.add('active');
    } else {
        console.error(`Screen ID '${screenId}' not found.`);
    }
}

/**
 * Updates the Level Complete screen with final data.
 * @param {object} completionData - Data structure containing level completion stats.
 * @param {Function} nextLevelCallback - The function to run when the 'next level' button is clicked.
 */
function updateLevelCompleteScreen(completionData, nextLevelCallback) {
    _elements.levelNumber.textContent = completionData.level;
    _elements.levelTime.textContent = completionData.timeSpent + ' seconds';
    _elements.levelScore.textContent = completionData.score + ' points';
    _elements.timeBonus.textContent = completionData.timeBonus + ' points';
    _elements.totalScore.textContent = completionData.totalScore + ' points';
    _elements.nextLevelNumber.textContent = completionData.nextLevel;

    // Set up the next level button click handler
    if (_elements.nextLevelBtn) {
        // Clear previous listeners to prevent duplicates
        _elements.nextLevelBtn.onclick = null; 
        _elements.nextLevelBtn.onclick = nextLevelCallback;
    }
    
    showScreen('levelComplete');
}

/**
 * Helper function to change the game background image.
 * @param {string} backgroundPath - The URL path to the background image.
 */
function updateGameBackground(backgroundPath) {
    if (_elements.gameBackground && backgroundPath) {
        _elements.gameBackground.style.backgroundImage = `url(${backgroundPath})`;
    } else if (_elements.gameBackground) {
        _elements.gameBackground.style.backgroundImage = 'none'; 
    }
}

// Expose the necessary functions globally/as a module interface
window.UIManager = {
    init: initializeDOM,
    setCallbacks: setCallbacks,
    showScreen: showScreen,
    updateLevelComplete: updateLevelCompleteScreen,
    updateGameBackground: updateGameBackground
};

// Make sure the critical screen switcher is a global function for other modules (like ScoreboardUI)
window.showScreen = showScreen;