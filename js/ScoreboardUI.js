// js/ScoreboardUI.js

/**
 * Encapsulates all logic related to displaying and interacting
 * with the scoreboard and API after a game ends.
 */

// Global state variables needed for scoreboard
let currentPage = 1;
let _lastGameDidWin = true; 

// DOM references (will be passed in during initialization)
let apiService; 
let playerName; 
let scoreboardTableBody;
let scoreboardPagination;
let scoreboardMessage;

/**
 * Helper to control the visibility of the "Return to Level Summary" button.
 */
function _controlReturnButtonVisibility() {
    // Select the specific button you want to control.
    const returnToSummaryBtn = document.querySelector('#scoreboardScreen button[onclick*="levelComplete"]');
    
    if (returnToSummaryBtn) {
        // If the last game was LOST, HIDE the button. Otherwise, SHOW it.
        if (_lastGameDidWin === false) {
            returnToSummaryBtn.style.display = 'none';
        } else {
            // Use inline-block or whatever default display it needs
            returnToSummaryBtn.style.display = 'inline-block'; 
        }
    }
}

/**
 * Changes the scoreboard page and reloads the display.
 * @param {number} direction - 1 for next page, -1 for previous page.
 */
function changeScoreboardPage(direction) {
    currentPage += direction;
    // We pass null for rank/percent because we only care about pagination.
    // We use the global _lastGameDidWin state.
    showScoreboard(null, null, currentPage, _lastGameDidWin);
}


/**
 * Helper for rank suffix (1st, 2nd, 3rd, 4th, etc.)
 */
function getRankSuffix(rank) {
    if (rank > 3 && rank < 21) return 'th'; 
    switch (rank % 10) {
        case 1: return 'st';
        case 2: return 'nd';
        case 3: return 'rd';
        default: return 'th';
    }
}


// --- Exported Functions ---

/**
 * Initializes the ScoreboardUI module with necessary dependencies and DOM elements.
 */
function initScoreboardUI(service, playerRef, tableBody, pagination, message) {
    apiService = service;
    playerName = playerRef; // Note: playerRef is mutable (let playerName) in main.js
    scoreboardTableBody = tableBody;
    scoreboardPagination = pagination;
    scoreboardMessage = message;
    
    // Make the changeScoreboardPage function globally accessible for HTML onclicks
    window.changeScoreboardPage = changeScoreboardPage;
}


/**
 * Fetches and displays a page of the scoreboard.
 * @param {number} playerRank - The rank of the score just submitted (if called post-game).
 * @param {string} playerPercent - The percentile message (e.g., "6.0").
 * @param {number} page - The page number to fetch.
 * @param {boolean} didWin - CRITICAL: True if the player won the game/level, false if Game Over.
 */
async function showScoreboard(playerRank, playerPercent, page, didWin = true) {
    // Requires main.js function: showScreen('scoreboardScreen');
    window.showScreen('scoreboardScreen');
    _lastGameDidWin = didWin;
    _controlReturnButtonVisibility(); // Run the check here
    
    // 🚨 CRITICAL FIX: Select the specific button you want to control. 
    // This button is on the scoreboardScreen and its click action is to show 'levelComplete'.
    const returnToSummaryBtn = document.querySelector('#scoreboardScreen button[onclick*="levelComplete"]');
    
    if (returnToSummaryBtn) {
        // If the player LOST (didWin === false), HIDE the return button.
        // Otherwise (didWin === true, for manual view or win), SHOW the button.
        if (didWin === false) {
            returnToSummaryBtn.style.display = 'none';
        } else {
            returnToSummaryBtn.style.display = 'inline-block'; // Use inline-block or whatever default display it needs
        }
    }
    
    try {
        const data = await apiService.getScores(page);
        
        // --- 1. Display Personal Message ---
        const player = playerName || 'Player';
        if (playerRank !== null) {
            scoreboardMessage.innerHTML = `
                Congrats ${player}! 
                You are in the **top ${playerPercent}%**, 
                on the **${playerRank}${getRankSuffix(playerRank)}** position.
            `;
        } else {
             // Display only page status if not a post-game submission view
             scoreboardMessage.innerHTML = `Viewing page ${data.currentPage} of ${data.totalPages}`;
        }

        // --- 2. Render Score Table ---
        scoreboardTableBody.innerHTML = ''; // Clear previous entries
        data.scores.forEach(entry => {
            const row = scoreboardTableBody.insertRow();
            row.innerHTML = `
                <td>${entry.rank}${getRankSuffix(entry.rank)}</td>
                <td>${entry.name}</td>
                <td>${entry.score}</td>
                <td>${entry.time}</td>
            `;
            // Highlight the current player's score (only if we have the rank/name from submission)
            if (playerRank !== null && entry.name === playerName && entry.rank === playerRank) {
                row.style.fontWeight = 'bold';
                row.style.backgroundColor = 'rgba(76, 175, 80, 0.3)'; // Highlight color
            }
        });

        // --- 3. Render Pagination Controls ---
        scoreboardPagination.innerHTML = `
            <button onclick="changeScoreboardPage(-1)" ${data.currentPage <= 1 ? 'disabled' : ''}>&lt;-</button>
            Page ${data.currentPage}/${data.totalPages}
            <button onclick="changeScoreboardPage(1)" ${data.currentPage >= data.totalPages ? 'disabled' : ''}>-></button>
        `;
        
    } catch (error) {
        console.error("Failed to fetch scoreboard:", error);
        scoreboardTableBody.innerHTML = `<tr><td colspan="4">Error loading scores: ${error.message}</td></tr>`;
        scoreboardMessage.textContent = "Could not connect to the Scoreboard API.";
    }
}


/**
 * Handles the logic for displaying the name entry modal and waiting for input.
 * @param {string} contextLabel - The title text to show in the modal (e.g., "Game Over" or "Level Completed!")
 * @returns {Promise<string>} A promise that resolves with the player's name.
 */
function requestPlayerName(contextLabel = "Game Over!") {
    console.log("🟢 requestPlayerName triggered — showing modal");

    return new Promise(resolve => {
        const modal = document.getElementById('nameEntryModal');
        const input = document.getElementById('playerNameInput');
        const submitBtn = document.getElementById('submitScoreBtn');
        const cancelBtn = document.getElementById('cancelScoreBtn');
        const closeBtn = document.getElementById('closeNameModal');
        const titleElement = modal.querySelector('h2'); // <h2> inside modal
        const messageElement = document.getElementById('nameEntryMessage');

        // ✅ Set dynamic title and message
        if (titleElement) titleElement.textContent = contextLabel;
        if (messageElement) {
            if (contextLabel.toLowerCase().includes("level")) {
                messageElement.textContent = "Great job! Enter your name to record your level score:";
            } else {
                messageElement.textContent = "Enter your name for the Global Scoreboard:";
            }
        }

        // Clear input field and show modal
        input.value = '';
        modal.classList.add('visible');
        modal.style.opacity = 1;
        modal.style.visibility = 'visible';
        input.focus();

        const handleSubmit = () => {
            let name = input.value.trim().substring(0, 15);
            if (name === "") {
                name = "Anonymous";
            }
            cleanup();
            resolve(name);
        };

        const handleCancel = () => {
            cleanup();
            resolve("Anonymous");
        };

        const cleanup = () => {
            modal.style.opacity = 0;
            modal.style.visibility = 'hidden';
            modal.classList.remove('visible');

            submitBtn.removeEventListener('click', handleSubmit);
            cancelBtn.removeEventListener('click', handleCancel);
            closeBtn.removeEventListener('click', handleCancel);
            input.removeEventListener('keyup', handleKeyup);
        };

        const handleKeyup = (event) => {
            if (event.key === 'Enter') handleSubmit();
            if (event.key === 'Escape') handleCancel();
        };

        submitBtn.addEventListener('click', handleSubmit);
        cancelBtn.addEventListener('click', handleCancel);
        closeBtn.addEventListener('click', handleCancel);
        input.addEventListener('keyup', handleKeyup);
    });
}


/**
 * Converts time in milliseconds to the MM:SS string format.
 * Includes a check for invalid input to prevent NaN errors.
 * * @param {number} ms - Time in milliseconds.
 * @returns {string} Formatted time string (e.g., "01:30").
 */
function formatTimeForSubmission(ms) {
    // 🚨 CRITICAL FIX: Check if ms is a valid, non-negative number
    if (typeof ms !== 'number' || ms < 0 || isNaN(ms)) {
        // Return a default, valid time string
        return "00:00"; 
    }
    
    // 1. Convert milliseconds to total seconds
    const totalSeconds = Math.round(ms / 1000); 

    // 2. Calculate minutes and remaining seconds
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;

    // 3. Format with leading zeros
    const formattedMinutes = String(minutes).padStart(2, '0');
    const formattedSeconds = String(seconds).padStart(2, '0');

    return `${formattedMinutes}:${formattedSeconds}`;
}


/**
 * Central function to handle game end (win or lose).
 * This manages score submission and displaying the final scoreboard.
 * @param {boolean} didWin - True if the player won all levels.
 * @param {object} scoreManager - Reference to the main ScoreManager object.
 * @param {object} gameState - Reference to the main GameState object.
 * @param {Function} returnToHomeCallback - Callback to return to home screen.
 */
async function endGameLogic(didWin, scoreManager, gameState, returnToHomeCallback) {
    console.log("✅ endGameLogic called. didWin =", didWin);
    // 1. CAPTURE FINAL DATA FIRST
    const finalScore = scoreManager.getFinalScore();
    const totalGameTimeMs = scoreManager.getTimeForSubmission(); 
    const finalTime = formatTimeForSubmission(totalGameTimeMs); 
    
    // 2. NOW STOP THE TIMER
    scoreManager.stopTimeUpdate(); 
    gameState.setState("postGame"); 
    _lastGameDidWin = didWin; 
    // 3. Request player's name using the new modal
    let name = await requestPlayerName(didWin ? "Congratulations!" : "Game Over");
    playerName = name;

    // 4. Submit score and then show scoreboard
    apiService.submitScore(playerName, finalScore, finalTime)
        .then(response => {
            currentPage = 1; 
            // Pass the state to the initial show
            return showScoreboard(response.rank, response.topPercent, 1, _lastGameDidWin); 
        })
        .catch(error => {
            console.error("Failed to submit score or load scoreboard:", error);
            // Fallback: Show home screen if API fails
            returnToHomeCallback();
        });
}

// Expose the core functions globally for main.js and HTML
window.ScoreboardUI = {
    init: initScoreboardUI,
    endGameLogic: endGameLogic,
    showScoreboard: showScoreboard, // Expose for initial load if needed
    requestPlayerName: requestPlayerName, // 👈 Add this line
    formatTimeForSubmission: formatTimeForSubmission // 👈 And this one, for convenience
};