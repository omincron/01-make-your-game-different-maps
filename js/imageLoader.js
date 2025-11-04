/**
 * @fileoverview Enhanced ImageLoader with manifest support and batch loading
 * Supports loading single images, batch loading from manifest, and asset caching
 */

class ImageLoader {
    constructor() {
        this.spriteSheet = null;
        this.isLoaded = false;
        this.assetManifest = null;
        this.assetCache = new Map();
        this.basePath = '';
    }

    /**
     * Load asset manifest
     * @param {string} manifestPath - Path to manifest.json
     * @returns {Promise<void>}
     */
    async loadManifest(manifestPath) {
        try {
            const response = await fetch(manifestPath);
            if (!response.ok) {
                throw new Error(`Failed to load manifest: ${response.statusText}`);
            }
            this.assetManifest = await response.json();
            this.basePath = this.assetManifest.basePath || '';
            console.log('✅ Asset manifest loaded');
        } catch (error) {
            console.warn('⚠️ Failed to load asset manifest (using fallback):', error.message);
            // Fallback: create default manifest structure with known assets
            this.assetManifest = {
                basePath: 'assets/images/',
                backgrounds: {
                    level_1: 'background_level1.jpg',
                    level_2: 'background_level2.jpg',
                    level_3: null,
                    level_4: null,
                    level_5: null
                },
                story: {
                    intro_level_1: 'intro_level_1.jpeg',
                    after_level_1: 'after_level_1.png',
                    intro_level_2: 'intro_level_2.png',
                    after_level_2: 'after_level_2.png',
                    intro_level_3: 'intro_level_3.png',
                    after_level_3: 'after_level_3.png',
                    intro_level_4: 'intro_level_4.png',
                    after_level_4: 'after_level_4.png',
                    intro_level_5: 'intro_level_5.jpeg',
                    ending_win: 'ending_win.jpeg',
                    ending_lose: 'game_over.jpeg',
                    intro_arcade: 'intro_arcade.jpeg',
                    milestone_1: 'milestone_1.jpeg',
                    milestone_2: 'milestone_2.jpeg'
                },
                ui: {
                    game_over: 'game_over.jpeg',
                    sprite_sheet: 'BasicArkanoidPack.png'
                }
            };
            this.basePath = 'assets/images/';
            console.log('✅ Using fallback asset manifest with embedded assets');
        }
    }

    /**
     * Resolve asset path from manifest key or use direct path
     * @param {string} key - Asset key or direct path
     * @param {string} category - Category (backgrounds, story, ui)
     * @returns {string} Resolved path
     */
    resolvePath(key, category = null) {
        // If already a full path, return as-is
        if (key.startsWith('assets/') || key.startsWith('http')) {
            return key;
        }

        // Try to resolve from manifest
        if (this.assetManifest) {
            if (category && this.assetManifest[category]) {
                const resolved = this.assetManifest[category][key];
                if (resolved) {
                    return this.basePath + resolved;
                }
            } else {
                // Search all categories
                for (const cat of ['backgrounds', 'story', 'ui']) {
                    if (this.assetManifest[cat] && this.assetManifest[cat][key]) {
                        return this.basePath + this.assetManifest[cat][key];
                    }
                }
            }
        }

        // Fallback: assume it's in assets/images
        return 'assets/images/' + key;
    }

    /**
     * Loads a single image.
     * @param {string} url The URL path to the sprite sheet file.
     * @returns {Promise<Image>} A promise that resolves with the loaded image.
     */
    loadImage(url) {
        return new Promise((resolve, reject) => {
            // Check cache
            if (this.assetCache.has(url)) {
                resolve(this.assetCache.get(url));
                return;
            }

            const img = new Image();
            img.onload = () => {
                this.assetCache.set(url, img);
                // Keep spriteSheet reference for backward compatibility
                this.spriteSheet = img;
                this.isLoaded = true;
                resolve(img);
            };
            img.onerror = () => {
                reject(new Error(`Failed to load image at ${url}`));
            };
            img.src = url;
        });
    }

    /**
     * Load multiple images by keys from manifest
     * @param {string[]} keys - Array of asset keys
     * @param {string} category - Optional category to limit search
     * @returns {Promise<Map<string, Image>>} Map of key -> Image
     */
    async loadMany(keys, category = null) {
        const results = new Map();

        const loadPromises = keys.map(async (key) => {
            const path = this.resolvePath(key, category);
            try {
                const img = await this.loadImage(path);
                results.set(key, img);
            } catch (error) {
                console.warn(`⚠️ Failed to load asset: ${key} (${path})`);
                results.set(key, null);
            }
        });

        await Promise.all(loadPromises);
        return results;
    }

    /**
     * Get cached image by key or URL
     * @param {string} key - Asset key or URL
     * @param {string} category - Optional category
     * @returns {Image|null} Cached image or null
     */
    get(key, category = null) {
        const path = this.resolvePath(key, category);
        return this.assetCache.get(path) || null;
    }

    /**
     * Check if asset is cached
     * @param {string} key - Asset key or URL
     * @param {string} category - Optional category
     * @returns {boolean}
     */
    has(key, category = null) {
        const path = this.resolvePath(key, category);
        return this.assetCache.has(path);
    }

    /**
     * Preload critical assets for immediate use
     * @param {string[]} assetKeys - Keys to preload
     * @param {string} category - Optional category
     * @returns {Promise<void>}
     */
    async preloadCritical(assetKeys, category = null) {
        console.log(`📦 Preloading ${assetKeys.length} critical assets...`);
        await this.loadMany(assetKeys, category);
        console.log('✅ Critical assets preloaded');
    }

    /**
     * Clear asset cache
     */
    clearCache() {
        this.assetCache.clear();
        console.log('🗑️ Asset cache cleared');
    }

    /**
     * Get cache statistics
     * @returns {Object} Cache stats
     */
    getCacheStats() {
        return {
            size: this.assetCache.size,
            keys: Array.from(this.assetCache.keys())
        };
    }
}