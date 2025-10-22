🧱 Arkanoid Game (DOM & Go API Version)
=======================================

This project is a modern, web-based implementation of the classic arcade game Arkanoid. It is built with pure HTML, CSS, and vanilla JavaScript, following an object-oriented and modular architecture. The game features a client-server integration with a real-time global scoreboard powered by a Go backend, a robust physics loop using a fixed time step, and performance optimization through object pooling.

🚀 Key Features
---------------

-   **Consistent Physics (Fixed Time Step):** Employs the **Fixed Time Step with Accumulator** pattern to ensure a stable and consistent physics simulation, independent of the user's frame rate.

-   **Optimized Performance (Object Pooling):** Uses a `BrickPool` manager to reuse brick DOM elements, minimizing garbage collection and DOM manipulation overhead for a smoother experience.

-   **Modular & Maintainable Code:** The frontend is organized into dedicated ES Modules (`Paddle.js`, `ScoreManager.js`, `APIService.js`, etc.) for a clean **separation of concerns**.

-   **Global Scoreboard:** Integrates with a local Go API server for submitting final scores and displaying a paginated global leaderboard.

-   **Clean Architecture:** The core game loop (`main.js`) is cleanly separated from UI initialization, state management, and API communication logic.

🛠️ Setup and Installation
--------------------------

This project uses **ES Modules** and a separate **Go API server**, so it **must be run from a local web server** (`http://`) and not by opening `index.html` directly (`file:///`).

### Prerequisites

1.  **Go:** Required to compile and run the backend scoreboard service.

2.  **A Local Web Server:** You can use Python's built-in module or Node.js with the `serve` package.

3.  **A Unix-like Shell:** (e.g., WSL, Git Bash, macOS Terminal, or any Linux shell).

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

📂 Project Structure
--------------------

```
.
├── assets/
│   ├── css/          # Game styling (style.css)
│   └── images/       # Level backgrounds and sprites
├── js/
│   ├── APIService.js       # Handles all communication with the Go backend
│   ├── ScoreManager.js     # Manages score, lives, and time
│   ├── ScoreboardUI.js     # Controls the scoreboard display and interaction
│   ├── UIInitializer.js    # Initializes DOM elements and event listeners
│   └── main.js             # Game entry point: manages the game loop and state
├── main.go                 # Go backend API server logic
├── index.html              # Game entry HTML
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