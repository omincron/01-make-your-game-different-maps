// js/APIService.js

class APIService {
    constructor(baseUrl) {
        this.baseUrl = baseUrl;
    }

    /**
     * Sends a new score record to the Go API.
     * @param {string} name - Player's name.
     * @param {number} score - Final score.
     * @param {string} time - Time in "MM:SS" format.
     * @returns {Promise<{rank: number, topPercent: string}>}
     */
    async submitScore(name, score, time) {
        const url = `${this.baseUrl}/scores`;
        
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                name: name,
                score: score,
                time: time,
            }),
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Score submission failed: ${response.status} - ${errorText}`);
        }

        return response.json();
    }

    /**
     * Retrieves paginated scores from the Go API.
     * @param {number} page - The requested page number.
     * @returns {Promise<object>} - Contains scores, currentPage, and totalPages.
     */
    async getScores(page = 1) {
        const url = `${this.baseUrl}/scores?page=${page}`;
        
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(`Failed to fetch scores: ${response.status}`);
        }

        return response.json();
    }
}