🧱 Arkanoid Game (DOM & Go API Version)
=======================================

This project is a modern, web-based implementation of the classic arcade game Arkanoid. It is built with pure HTML, CSS, and vanilla JavaScript, following an object-oriented and modular architecture. The game features a client-server integration with a real-time global scoreboard powered by a Go backend, a robust physics loop using a fixed time step, and performance optimization through object pooling.

🚀 Key Features
---------------

-   **Consistent Physics (Fixed Time Step):** Employs the **Fixed Time Step with Accumulator** pattern to ensure a stable and consistent physics simulation, independent of the user's frame rate.

-   **Optimized Performance (Object Pooling):** Uses a `BrickPool` manager to reuse brick DOM elements, minimizing garbage collection and DOM manipulation overhead for a smoother experience.

-   **Story & Asset Pipeline:** Complete manifest-driven story system with cutscenes, asset organization, lazy loading, and optimization tools. Easily add new story scenes through JSON configuration without code changes.

-   **Modular & Maintainable Code:** The frontend is organized into dedicated ES Modules (`Paddle.js`, `ScoreManager.js`, `APIService.js`, `StoryManager.js`, etc.) for a clean **separation of concerns**.

-   **Global Scoreboard:** Integrates with a local Go API server for submitting final scores and displaying a paginated global leaderboard.

-   **Clean Architecture:** The core game loop (`main.js`) is cleanly separated from UI initialization, state management, API communication, and story management logic.

🛠️ Setup and Installation
--------------------------

This project uses **ES Modules** and a separate **Go API server**, so it **must be run from a local web server** (`http://`) and not by opening `index.html` directly (`file:///`).

**⚡ Quick Start:** See [QUICK_START.md](QUICK_START.md) for the fastest way to get running!

### Prerequisites

1.  **Go:** Required to compile and run the backend scoreboard service.

2.  **A Local Web Server:** You can use Python's built-in module or Node.js with the `serve` package.

3.  **A Unix-like Shell:** (e.g., WSL, Git Bash, macOS Terminal, or any Linux shell).

4.  **Optional - Node.js:** For image optimization and build tools (only if using `build-optimizer.js`).

### Running the Application

1.  **Start the Backend Go Server:** Open a terminal and run the following command from the project root:

    ```
    go run main.go

    ```

    The API server will start on `http://localhost:8080`.

2.  **Start the Frontend Web Server:** Open a *second* terminal and serve the frontend files. Choose one of the following options:

    -   **Using Python:**

        ```
        python3 -m http.server 8000

        ```

    -   **Using Node.js** (requires `serve`: `npm install -g serve`):

        ```
        serve . -l 8000

        ```

3.  **Access the Game:** Open your browser and navigate to **`http://localhost:8000`**.

### ⚠️ Important: Web Server Required

**The game MUST be run from a web server** (`http://`) and NOT by double-clicking `index.html`.

If you see CORS errors, you're using `file://` protocol. See [TROUBLESHOOTING.md](TROUBLESHOOTING.md) for solutions.

**Note:** The game now has graceful fallbacks if manifests fail to load - it will continue to work!

📂 Project Structure
--------------------

```
.
├── assets/
│   ├── css/              # Game styling (style.css)
│   ├── images/           # Level backgrounds, sprites, and story images
│   │   └── manifest.json # Asset organization and paths
│   └── story/            # Story configuration
│       ├── cutscenes.json         # Story scenes manifest
│       └── cutscenes.schema.json  # JSON Schema for validation
├── js/
│   ├── APIService.js       # Handles all communication with the Go backend
│   ├── ScoreManager.js     # Manages score, lives, and time
│   ├── ScoreboardUI.js     # Controls the scoreboard display and interaction
│   ├── StoryManager.js     # Manages story scenes and cutscenes
│   ├── UIInitializer.js    # Initializes DOM elements and event listeners
│   ├── imageLoader.js      # Enhanced image loading with manifest support
│   ├── LevelManager.js     # Handles level configuration and progression
│   ├── GameState.js        # Manages game state machine
│   └── main.js             # Game entry point: manages the game loop and state
├── scoreboardService/      # Go backend API server
│   ├── main.go
│   └── go.mod
├── build-optimizer.js          # Image optimization and build tools
├── QUICK_START.md              # Fast setup guide
├── TROUBLESHOOTING.md          # Common issues and solutions
├── IMPLEMENTATION_SUMMARY.md   # Complete implementation details
├── index.html                  # Game entry HTML
└── README.md

```

📐 Architecture Highlights
--------------------------

### 1\. The Game Loop (Fixed Time Step)

The `gameLoop` in `main.js` implements a **Fixed Time Step (FTS)** pattern. This decouples the physics simulation from the rendering framerate, preventing inconsistent behavior on different monitors or under heavy CPU load.

-   **`updateGame()`:** Runs at a fixed frequency (e.g., 60 times per second) for deterministic physics.

-   **`renderVisuals()`:** Runs as fast as possible (`requestAnimationFrame`) for the smoothest visual updates.

### 2\. Performance: O(1) Brick Management (Object Pooling) ⚡

The `BrickPool` manager is optimized for **constant-time operations (O(1))** when bricks are destroyed. This avoids the performance cost of methods like `Array.splice()`, which is an O(n) operation.

| **Operation** | **Standard Array (Array.splice)** | **BrickPool (Swap-and-Pop)** | | **Removing a Brick** | O(n) | **O(1)** (Superior) | | **Retrieving Active Bricks** | O(n) (Filtering) | **O(1)** (Direct Access) |

This is achieved using a **swap-and-pop** technique: the destroyed brick is swapped with the last active brick in the array, and the array length is decremented. This is a highly efficient way to manage a dynamic collection of objects.

API Documentation & Usage
-------------------------

The backend is a simple Go service that provides endpoints for managing the scoreboard.

**Base URL**: `http://localhost:8080`

### Endpoints

#### 1\. Get Scores

Retrieves a paginated and sorted list of scores.

-   **Endpoint**: `/scores`

-   **Method**: `GET`

-   **Query Parameters**:

    -   `page` (optional, number): The page number to retrieve. Defaults to `1`.

-   **Success Response (200 OK)**:

    ```
    {
      "currentPage": 1,
      "scores": [
        {
          "name": "Player1",
          "rank": 1,
          "score": 5500,
          "time": "02:15"
        }
      ],
      "totalPages": 10
    }

    ```

#### 2\. Submit Score

Adds a new score to the scoreboard.

-   **Endpoint**: `/scores`

-   **Method**: `POST`

-   **Request Body** (`application/json`):

    ```
    {
      "name": "Gemini",
      "score": 7500,
      "time": "01:45"
    }

    ```

-   **Success Response (201 Created)**:

    ```
    {
      "rank": 1,
      "status": "success",
      "topPercent": "5.3"
    }

    ```

-   **Error Responses**:

    -   `400 Bad Request`: Invalid or missing fields.

    -   `405 Method Not Allowed`: Incorrect HTTP method used.

### API Usage Examples (cURL)

#### Check API Health

```
curl http://localhost:8080/health

```

**Expected Output:**  `API is running!`

#### Submit a New Score

```
curl -X POST http://localhost:8080/scores -H "Content-Type: application/json" -d '{"name": "DemoPlayer", "score": 9999, "time": "01:23"}'

```

#### Get the Scoreboard (Page 1)

```
curl -X GET "http://localhost:8080/scores"
curl -X GET "http://localhost:8080/scores?page=1"

```

#### Get Page 2 of the Scoreboard

```
curl -X GET "http://localhost:8080/scores?page=2"

```

## Story & Asset Pipeline 🎬
---------------------------------

Το project περιλαμβάνει ένα πλήρες **Story System** με manifest-driven configuration, asset organization, και optimization tools.

### Βασικές Λειτουργίες

- **StoryManager:** Handles story scenes και cutscenes με manifest support
- **ImageLoader:** Enhanced με batch loading, caching, και manifest resolution
- **Manifest-based Configuration:** Προσθήκη νέων scenes χωρίς code changes
- **Lazy Loading:** Intelligent preloading για καλύτερη performance
- **Build Tools:** Image optimization και hash generation για cache busting

### Προσθήκη Νέας Scene

1. Προσθέστε την εικόνα στο `assets/images/` (π.χ. `intro_level_3.jpg`)
2. Update το `assets/images/manifest.json`:
```json
{
  "story": {
    "intro_level_3": "intro_level_3.jpg"
  }
}
```
3. Προσθέστε τη scene στο `assets/story/cutscenes.json`:
```json
{
  "scenes": {
    "intro_level_3": {
      "image": "intro_level_3.jpg",
      "text": "Welcome to Level 3!",
      "next": "level_3",
      "timeout": 3000
    }
  }
}
```

**Αυτό είναι!** Δεν χρειάζεται αλλαγή κώδικα.

### Optimization & Build

Για production builds με optimized images:

```bash
# Install dependencies
npm install sharp

# Run optimizer
node build-optimizer.js --optimize --hash
```

### Documentation

Το Story System documentation:
- 📖 **This README** - Overview και quick start
- 📝 **IMPLEMENTATION_SUMMARY.md** - Complete implementation details
- 🔧 **QUICK_START.md** - Step-by-step setup guide
- 🐛 **TROUBLESHOOTING.md** - Common issues και solutions
- 🎨 **assets/story/README_PLACEHOLDER_IMAGES.md** - Image requirements

Key Topics Covered:
- 📖 Complete API reference
- 🎨 Naming conventions
- 🚀 Performance optimization tips
- 🔧 Build tools και deployment
- 🧪 Testing και troubleshooting