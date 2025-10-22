// js/main.js (Final Code with Fixed Time Step and Pooling)

let gameScreen;
let paddle;
let ball;
let inputHandler;
let gameState;
let menu;
let levelManager;
let scoreManager;
let gameBackgroundElement;

// NEW: API and Scoreboard UI elements
let scoreboardScreen; 

// NEW: Use BrickPool and store the list of actively visible bricks
let brickPool;

// Game Loop and Performance Variables
let lastTime = 0;
let frameCount = 0;
let fps = 0;

// CRITICAL: Global variable for Fixed Time Step
let timeAccumulator = 0; 
let gameTimeElapsed = 0; // Tracks total playing time in milliseconds
let nextSpeedIncreaseTime = GAME_CONSTANTS.BALL_SPEED_INCREASE_INTERVAL;


function gameLoop(currentTime) {
    // 1. Schedule next frame UNCONDITIONALLY
    requestAnimationFrame(gameLoop);

    // 2. Calculate elapsed time since last frame
    const deltaTime = currentTime - lastTime;
    lastTime = currentTime;

    // 3. Cap deltaTime to prevent the "spiral of death"
    const cappedDeltaTime = Math.min(deltaTime, GAME_CONSTANTS.MAX_DELTA_TIME); 

    // Handle input for pause/unpause (Runs every frame, even when paused)
    if (inputHandler.isEscapeJustPressed()) {
        if (gameState.isPlaying()) {
            pauseGame();
        } else if (gameState.isPaused()) {
            resumeGame();
        }
    }
    let interpolationFactor = 0;
    // 4. Fixed Time Step Logic (Only runs if playing)
    if (gameState.isPlaying()) {
        timeAccumulator += cappedDeltaTime;
        
        // --- NEW BALL SPEED INCREASE LOGIC (Updates based on real time) ---
        gameTimeElapsed += cappedDeltaTime;
        
        if (gameTimeElapsed >= nextSpeedIncreaseTime) {
            if (ball) { 
                ball.increaseSpeed(); 
                // Set the next trigger time for the following interval
                nextSpeedIncreaseTime += GAME_CONSTANTS.BALL_SPEED_INCREASE_INTERVAL; 
            }
        }
        // -------------------------------------------------------------------
        
        // Define the fixed physics step
        const fixedStep = GAME_CONSTANTS.FRAME_TIME;

        // Run physics/logic updates in fixed steps
        while (timeAccumulator >= fixedStep) {
            updateGame(fixedStep); // Pass the FIXED step size to game logic
            timeAccumulator -= fixedStep;
        }
        interpolationFactor = timeAccumulator / fixedStep; 

    } else if (gameState.isPaused()) {
        // CRITICAL PAUSE FIX: Clear accumulator to prevent game logic from "catching up" on unpause
        timeAccumulator = 0; 
        
        // NEW: Also prevent the ball speed timer from advancing while paused
        // Subtract the time that elapsed during the paused frame.
        gameTimeElapsed -= cappedDeltaTime; 
        // Ensure it doesn't drop below the previous interval
        if (gameTimeElapsed < nextSpeedIncreaseTime - GAME_CONSTANTS.BALL_SPEED_INCREASE_INTERVAL) {
             gameTimeElapsed = nextSpeedIncreaseTime - GAME_CONSTANTS.BALL_SPEED_INCREASE_INTERVAL;
        }
        interpolationFactor = 0;
    }

    // --- Rendering Step (Runs once per requestAnimationFrame call) ---
    // Render is typically only needed if we are playing or paused and want to show the pause screen overlay
    if (gameState.isPlaying() || gameState.isPaused()) {
        // 🚨 CRITICAL FIX: Pass the interpolation factor to the visual renderer
        renderVisuals(interpolationFactor);
    }
    
    // 5. FPS monitoring (tracks the actual render FPS)
    frameCount++;
    if (frameCount % GAME_CONSTANTS.FPS_LOG_INTERVAL === 0) {
        const currentFPS = Math.round(1000 / deltaTime); 
        fps = currentFPS;
        
        if (currentFPS < GAME_CONSTANTS.MIN_ACCEPTABLE_FPS) {
            //console.warn(`FPS Drop Detected: ${currentFPS} FPS at ${new Date().toISOString()}`);
        }
    }
    
    // 🚨 CRITICAL FIX: Clear the "just pressed" state ONLY after ALL game logic has checked it.
    inputHandler.clearJustPressed(); 
}

/**
 * NEW FUNCTION: Handles all DOM/visual updates once per RAF call.
 * This separates costly visual operations from the physics loop.
 */
function renderVisuals(interpolationFactor) { // NEW parameter
    scoreManager.render(); 
    
    // NEW: Tell the ball to render its interpolated position
    if (ball) {
        ball.render(interpolationFactor);
    }
}

// inside main.js

function updateGame(deltaTime) {
    // deltaTime is the fixed step (e.g., 16.67ms)
    
    // 1. Update the paddle
    paddle.update(deltaTime, inputHandler);
    
    // 2. Handle Ball State
    if (ball.getIsAttached()) {
        ball.positionOnPaddle(paddle);
        if (inputHandler.isSpacebarJustPressed()) {
            ball.launch(0); 
        }
    } else {
        ball.update(deltaTime); 
        ball.checkPaddleCollision(paddle);
    }
    
    // Check brick collisions
    // CRITICAL FIX: These are correctly initialized to null/false
    let hitBrick = null;
    let brickDestroyed = false; 

    // --- Use the authoritative O(1) list from the pool ---
    const activeBricksList = brickPool.getActiveBricks(); 

    // Iterate through activeBricks for collision checks
    for (let i = 0; i < activeBricksList.length; i++) {
        const brick = activeBricksList[i];
        if (brick.checkCollision(ball)) {
            hitBrick = brick;
            // The hit() method correctly sets the state of the brick
            brickDestroyed = hitBrick.hit(); 
            break; // Only process one collision per fixed step
        }
    }
    
    // 🚨 CRITICAL: Collision Response and Level Check
    // This entire block safely runs ONLY if hitBrick is not null.
    if (hitBrick) {
        // Simple collision response - reverse ball's Y velocity
        ball.vy = -ball.vy;
        
        if (brickDestroyed) {
            // Return the brick to the pool manager.
            brickPool.returnBrick(hitBrick); 
            
            // CRITICAL FIX: The check for level completion MUST happen 
            // AFTER the brick is returned to the pool, updating the list length.
            if (activeBricksList.length === 0) {
                 levelComplete();
            }
        }
    }

    // Check if ball is out of bounds (lose life condition)
    if (ball.isOutOfBounds()) {
        // The loseLife() function now handles the entire loss logic internally:
        // - It checks if the game is over.
        // - If yes, it calls endGame(false).
        // - If no, it calls ball.reset(paddle).
        loseLife();
    }
}

function pauseGame() {
    gameState.setState("paused");
    scoreManager.pause();
    timeAccumulator = 0; // Ensure accumulator is zeroed
    menu.show("pause");
    //console.log("Game paused");
}

function resumeGame() {
    gameState.setState("playing");
    scoreManager.resume();
    menu.hide();
    //console.log("Game resumed");
}

/**
 * Handles the logic for losing a single life.
 * @returns {void}
 */
function loseLife() {
    // 1. Ask ScoreManager to decrement life and check if game is over
    const isGameOver = scoreManager.loseLife(); // This calls scoreManager.lives--
    
    if (isGameOver) {
        // 2. If game is over, INITIATE GAME OVER STATE AND SCORE SUBMISSION
        // Call gameOver() to immediately show the menu and stop the game loop from acting.
        gameOver(); 
        // 3. Then, initiate the score submission process
        endGame(false); // Calls ScoreboardUI.endGameLogic
    } else {
        // 4. If lives remain, reset the ball for the next launch
        ball.reset(paddle);
        gameState.setState('playing'); // Ensure the game state is 'playing'
    }
}

function gameOver() {
    gameState.setState("gameOver");
    menu.show("gameOver");
    //console.log("Game over - ball out of bounds");
}

function levelComplete() {
    if (levelManager.isLastLevel()) {
        endGame(true);
    } else {
        gameState.setState("levelComplete");

        const completionData = levelManager.getLevelCompletionData(scoreManager); 
        scoreManager.stopTimeUpdate();

        // 🧠 NEW: Ask for name and submit to scoreboard after each level
       ScoreboardUI.requestPlayerName("Level Completed! 🎉").then(name => {
            window.playerName = name;
            const totalGameTimeMs = scoreManager.getTimeForSubmission();
            const formattedTime = ScoreboardUI.formatTimeForSubmission(totalGameTimeMs);

            apiService.submitScore(name, scoreManager.getFinalScore(), formattedTime)
                .then(() => console.log(`✅ Level score saved for ${name}`))
                .catch(err => console.error("❌ Failed to save level score:", err));
        });


        // Continue showing the level complete summary
        UIManager.updateLevelComplete(completionData, nextLevelClicked);
    }
}


/**
 * Handles the logic when the 'Next Level' button is clicked.
 */
function nextLevelClicked() {
    // 1. Advance Level and Update Speed
    levelManager.nextLevel();
    levelManager.updateGameSpeed(ball, paddle);
    
    // 2. Reset Ball
    ball.reset(paddle); 

    // 3. Generate Bricks for the New Level
    levelManager.generateLevel(levelManager.getCurrentLevel()); 
    
    // 4. Update Background
    UIManager.updateGameBackground(levelManager.getBackgroundPath(levelManager.getCurrentLevel()));
    
    // 🚨 CRITICAL FIX: START THE TIMER FOR THE NEW LEVEL
    scoreManager.startLevel(); // <--- THIS WAS PREVIOUSLY IN THE WRONG ORDER

    // 5. Start Playing
    gameState.setState("playing");
    UIManager.showScreen('gameScreen');
}


function restartGame() {
    // Reset all game objects
    ball.reset(paddle);
    
    // Reset level manager to level 1 and get speed config
    levelManager.reset();
    levelManager.updateGameSpeed(ball, paddle);
    scoreManager.reset();

    // Use the new LevelManager.generateLevel method
    levelManager.generateLevel(levelManager.getCurrentLevel()); // No longer need to store return value
    
    scoreManager.startLevel();
    gameState.setState("playing");
    menu.hide();
    //console.log("Game restarted from level 1");
}

window.addEventListener("load", () => {
    try {
        // --- 1. Initialize API Service ---
        apiService = new APIService('http://localhost:8080');

        // --- 2. Initialize UIManager ---
        UIManager.setCallbacks(startGame, returnToHome);
        UIManager.init(apiService, playerName);

        // --- 3. Initialize ScoreboardUI (CRITICAL) ---
        const tableBody = document.getElementById("scoreboardTableBody");
        const pagination = document.getElementById("scoreboardPagination");
        const message = document.getElementById("scoreboardMessage");

        if (!tableBody || !pagination || !message) {
            console.error("ScoreboardUI initialization failed: missing DOM elements");
        } else {
            ScoreboardUI.init(apiService, playerName, tableBody, pagination, message);
            console.log("✅ ScoreboardUI initialized successfully");
        }

        // --- 4. Initialize core game components ---
        gameState = new GameState();
        menu = new Menu();
        gameScreen = new GameScreen();

        console.log("✅ Game initialized successfully");

    } catch (error) {
        console.error("❌ Failed to initialize game:", error);
        document.body.innerHTML =
            "<div style='color: white; text-align: center; padding: 50px;'>Game failed to load. Please check console for details.</div>";
    }
});



function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.remove('active');
    });
    document.getElementById(screenId).classList.add('active');
}

// js/main.js (Corrected startGame function)

function startGame() {
    UIManager.showScreen('gameScreen');
    
    try {
        // Initialize game objects
        inputHandler = new InputHandler();
        paddle = new Paddle();
        ball = new Ball();
        levelManager = new LevelManager();
        
        // **CORRECTED:** Only use the delegated function from UIManager
        UIManager.updateGameBackground(levelManager.getBackgroundPath(levelManager.getCurrentLevel()));


        // Initialize BrickPool (Max bricks: 8 rows * 10 columns * 2 for safety)
        const MAX_BRICKS_IN_POOL = 8 * 10 * 2;
        brickPool = new BrickPool(gameScreen, MAX_BRICKS_IN_POOL);
        levelManager.setBrickPool(brickPool);

        // Configure game screen
        paddle.setGameScreenWidth(gameScreen.width);
        ball.setGameScreenDimensions(gameScreen.width, gameScreen.height);
        ball.positionOnPaddle(paddle);

        // Add objects to game screen
        gameScreen.addGameObject(paddle); 
        gameScreen.addGameObject(ball);   

        // Initialize score manager
        scoreManager = new ScoreManager();
        scoreManager.getTotalGameTimeMs = () => gameTimeElapsed;
        scoreManager.addToGameScreen(gameScreen);

        // Set up menu
        menu.setCallbacks(resumeGame, restartGame, returnToHome);
        gameScreen.element.appendChild(menu.element);

        // Initialize fixed time step variables
        lastTime = performance.now(); // Initialize lastTime to current timestamp
        timeAccumulator = 0;
        
        // Generate bricks
        levelManager.generateLevel(levelManager.getCurrentLevel()); 

        // Start game after bricks are set up
        scoreManager.startLevel();
        gameState.setState("playing");
        requestAnimationFrame(gameLoop);

    } catch (error) {
        console.error("Failed to initialize game:", error);
        document.body.innerHTML = "<div style='color: white; text-align: center; padding: 50px;'>Game failed to load. Please check console for details.</div>";
    }
}


function returnToHome() {
    scoreManager.stopTimeUpdate();

    gameState.setState("menu");
    
    // --- CRITICAL FIXES: Remove DOM elements for the old game session ---
    
    // 1. Remove Paddle and Ball elements
    if (paddle && paddle.element && paddle.element.parentElement) {
        paddle.element.parentElement.removeChild(paddle.element);
    }
    if (ball && ball.element && ball.element.parentElement) {
        ball.element.parentElement.removeChild(ball.element);
    }
    
    // 2. NEW FIX: Remove ScoreManager's UI elements (CRITICAL FOR THIS BUG)
    if (scoreManager) {
        // The elements were added to the gameScreen, so remove them from the gameScreen element.
        gameScreen.removeChild(scoreManager.scoreElement);
        gameScreen.removeChild(scoreManager.timeElement);
        gameScreen.removeChild(scoreManager.livesElement);
    }
    // --------------------------------------------------------------------
    
    // Reset game logic state
    levelManager.clearBricks(); 
    levelManager.reset();
    scoreManager.reset(); 

    // NEW: Reset time tracking for speed-up logic
    gameTimeElapsed = 0;
    nextSpeedIncreaseTime = GAME_CONSTANTS.BALL_SPEED_INCREASE_INTERVAL;

    if (ball) {
        const defaultVx = GAME_CONSTANTS.BALL_DEFAULT_VELOCITY.X;
        const defaultVy = GAME_CONSTANTS.BALL_DEFAULT_VELOCITY.Y;
        ball.currentSpeedMagnitude = Math.sqrt(defaultVx * defaultVx + defaultVy * defaultVy);
    }
    
    // Hide menus and show home screen
    menu.hide();
    UIManager.showScreen('homepage'); 
}

/**
 * Handles switching to the scoreboard screen and triggering data load.
 */
function viewScoreboard() {
    // 1. Call the ScoreboardUI method to fetch and display the first page of scores
    if (window.ScoreboardUI && typeof window.ScoreboardUI.showScoreboard === 'function') {
        // This is safe now, as showScoreboard defaults the fourth argument (didWin) to true
        window.ScoreboardUI.showScoreboard(null, null, 1); 
    } else {
        console.error("ScoreboardUI module error: showScoreboard function is not defined or exposed.");
        // Fallback to just showing the screen if the module is broken
        UIManager.showScreen('scoreboardScreen');
    }
}

// js/main.js (UPDATED endGame function)

/**
 * Central function to handle game end (win or lose).
 * Delegates score submission and UI display to the ScoreboardUI module.
 * @param {boolean} didWin - True if the player won all levels.
 */
function endGame(didWin) {
    try {
        ScoreboardUI.endGameLogic(didWin, scoreManager, gameState, returnToHome);
    } catch (error) {
        console.error("Error during endGame:", error);
    }
}


