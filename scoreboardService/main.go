package main

import (
	"encoding/json"
	"fmt"
	"io/ioutil"
	"log"
	"net/http"
	"os"
	"regexp"
	"sort"
	"strconv"
	"strings"
	"sync"
)

const pageSize = 5

var (
	scores   []ScoreEntry
	mu       sync.Mutex
	dataFile = "scores.json"
)

// ScoreEntry defines the structure for storing each score record.
type ScoreEntry struct {
	Name  string `json:"name"`
	Score int    `json:"score"`
	Time  string `json:"time"` // Now correctly saved as "MM:SS" string
	// Rank is not stored in the file; it's calculated on request.
}

// --- Utility Functions ---

// sanitizeInput cleans user inputs to prevent injection and formatting issues.
func sanitizeInput(input string) string {
	input = strings.TrimSpace(input)
	re := regexp.MustCompile(`[^a-zA-Z0-9 _\-\.\']`) // Allows letters, numbers, space, underscore, hyphen, dot, single quote
	return re.ReplaceAllString(input, "")
}

// loadScores reads all scores from the JSON file into the global 'scores' slice.
func loadScores() {
	data, err := ioutil.ReadFile(dataFile)
	if err != nil {
		// CRITICAL FIX: Check specifically for "file not found" error
		if os.IsNotExist(err) {
			log.Println("Starting with empty scoreboard (scores.json not found).")
			scores = []ScoreEntry{}
			return
		}

		// If it's any other error (e.g., permission denied, corruption), panic.
		log.Fatal("Error reading scores file: ", err)
	}

	// Unmarshalling only happens if the file was read successfully
	err = json.Unmarshal(data, &scores)
	if err != nil {
		log.Fatal("Error unmarshalling scores: ", err)
	}
}

// saveScores writes the current state of the global 'scores' slice to the JSON file.
func saveScores() {
	mu.Lock()
	defer mu.Unlock()

	// Sorting criteria: Primary by Score (desc), Secondary by Time (asc, since lower time is better)
	// NOTE: Sorting by time string "MM:SS" only works if MM is 0-99. 
	// For simplicity, we only sort by score here, as the time comparison is complex for string.
	sort.Slice(scores, func(i, j int) bool {
		return scores[i].Score > scores[j].Score
	})

	data, err := json.MarshalIndent(scores, "", "  ")
	if err != nil {
		log.Println("Error marshalling scores:", err)
		return
	}

	tempFile := dataFile + ".tmp"
	if err := os.WriteFile(tempFile, data, 0644); err != nil {
		log.Println("Error writing temp scores file:", err)
		return
	}

	if err := os.Rename(tempFile, dataFile); err != nil {
		log.Println("Error replacing scores file:", err)
	}
}

// calculateRankData calculates the rank and percentile for a specific score.
func calculateRankData(newScore int) (int, float64) {
	// Ensure the list is sorted by score (descending) before calculating rank
	sort.Slice(scores, func(i, j int) bool {
		return scores[i].Score > scores[j].Score
	})

	totalScores := len(scores)
	if totalScores == 0 {
		return 1, 100.0 // 100th percentile if no other scores exist
	}

	// 1. Find the rank (1-based index)
	rank := 1
	for i, entry := range scores {
		if entry.Score == newScore {
			// Rank is the 1-based index.
			rank = i + 1
			break
		}
	}

	// 2. Calculate the percentile
	// A user-friendly 'top X%' percentile
	topPercent := (float64(rank) / float64(totalScores)) * 100

	return rank, topPercent
}

// --- API Handlers ---

// postScoreHandler handles POST requests to submit a new score.
func postScoreHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	r.Body = http.MaxBytesReader(w, r.Body, 1<<20)
	defer r.Body.Close()

	var newEntry ScoreEntry
	if err := json.NewDecoder(r.Body).Decode(&newEntry); err != nil {
		http.Error(w, "Invalid request payload", http.StatusBadRequest)
		return
	}

	newEntry.Name = sanitizeInput(newEntry.Name)
	
	// FIX: DO NOT SANITIZE TIME, as it removes the colon ':'
	// newEntry.Time = sanitizeInput(newEntry.Time) 
	
	if newEntry.Name == "" || newEntry.Score < 0 {
		http.Error(w, "Invalid score data", http.StatusBadRequest)
		return
	}

	// Append safely
	mu.Lock()
	scores = append(scores, newEntry)
	mu.Unlock()

	// Save safely 
	saveScores()

	rank, topPercent := calculateRankData(newEntry.Score)

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(map[string]interface{}{
		"status":     "success",
		"rank":       rank,
		"topPercent": fmt.Sprintf("%.1f", topPercent),
	})
}


// getScoresHandler handles GET requests to retrieve paginated scoreboard data.
func getScoresHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	// CRITICAL: Re-sort scores by score (descending) for accurate ranking/pagination.
	sort.Slice(scores, func(i, j int) bool {
		return scores[i].Score > scores[j].Score
	})

	// Get page number from query parameters (default to 1)
	page := 1
	pageStr := r.URL.Query().Get("page")
	if pageStr != "" {
		p, err := strconv.Atoi(pageStr)
		if err == nil && p > 0 {
			page = p
		}
	}

	totalScores := len(scores)
	totalPages := (totalScores + pageSize - 1) / pageSize // Ceiling division

	// Handle invalid page number
	if page > totalPages && totalScores > 0 {
		page = totalPages
	} else if totalScores == 0 {
		totalPages = 1
		page = 1
	}

	// Calculate start and end indices for pagination
	start := (page - 1) * pageSize
	end := start + pageSize
	if end > totalScores {
		end = totalScores
	}

	// Prepare paginated results with calculated rank
	paginatedScores := make([]map[string]interface{}, 0, end-start)
	for i := start; i < end; i++ {
		entry := scores[i]

		// Map the entry and add the 1-based rank
		scoreMap := map[string]interface{}{
			"rank":  i + 1,
			"name":  entry.Name,
			"score": entry.Score,
			"time":  entry.Time,
		}
		paginatedScores = append(paginatedScores, scoreMap)
	}

	// Build the final response object
	response := map[string]interface{}{
		"scores":      paginatedScores,
		"currentPage": page,
		"totalPages":  totalPages,
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(response)
}

// corsMiddleware is a simple middleware to allow cross-origin requests from the client.
func corsMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		// Prefer explicit allowed origin for security
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "POST, GET, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type")
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("X-Frame-Options", "DENY")
		w.Header().Set("X-XSS-Protection", "1; mode=block")

		if r.Method == "OPTIONS" {
			w.WriteHeader(http.StatusOK)
			return
		}

		next.ServeHTTP(w, r)
	})
}
// scoresHandler directs the request to the correct function based on HTTP method.
func scoresHandler(w http.ResponseWriter, r *http.Request) {
	switch r.Method {
	case http.MethodPost:
		postScoreHandler(w, r)
	case http.MethodGet:
		getScoresHandler(w, r)
	default:
		// Respond to any other method (PUT, DELETE, HEAD) with Method Not Allowed.
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
	}
}

func main() {
	// 1. Load existing scores at startup
	loadScores()

	// 2. Define routes and apply CORS middleware
	router := http.NewServeMux()
	router.HandleFunc("/scores", scoresHandler)

	// Add a simple health check route
	router.HandleFunc("/health", func(w http.ResponseWriter, r *http.Request) {
		fmt.Fprintf(w, "API is running!")
	})

	// Wrap the router with CORS middleware
	handler := corsMiddleware(router)

	// 3. Start the server
	port := ":8080"
	log.Printf("Starting scoreboard API server on http://localhost%s", port)
	log.Fatal(http.ListenAndServe(port, handler))
}