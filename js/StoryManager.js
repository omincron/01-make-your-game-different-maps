/**
 * @fileoverview StoryManager - Handles story scenes/cutscenes with manifest-driven configuration
 * Supports loading scenes from JSON manifest, playing scenes with image/text/audio,
 * and managing scene transitions with next links.
 */

class StoryManager {
    constructor() {
        this.storyManifest = null;
        this.assetManifest = null;
        this.currentScene = null;
        this.assetCache = new Map(); // Cache loaded images
        this.sceneCompleteCallback = null;
        this.sceneElements = null; // DOM elements for scene display
        this.isPlaying = false;
    }

    /**
     * Load story manifest from JSON file
     * @param {string} manifestPath - Path to cutscenes.json
     * @returns {Promise<void>}
     */
    async loadStory(manifestPath) {
        try {
            const response = await fetch(manifestPath);
            if (!response.ok) {
                throw new Error(`Failed to load story manifest: ${response.statusText}`);
            }
            this.storyManifest = await response.json();
            console.log('✅ Story manifest loaded:', Object.keys(this.storyManifest.scenes || {}).length, 'scenes');
        } catch (error) {
            console.warn('⚠️ Failed to load story manifest (using fallback):', error.message);
            // Fallback: create embedded story manifest
            this.storyManifest = {
                scenes: {
                    intro_level_1: {
                        image: 'intro_level_1.jpeg',
                        text: 'Welcome to Arkanoid!\n\nYour mission: Destroy all bricks and save the galaxy.\nUse ARROW KEYS or A/D to move.\nPress SPACEBAR to launch the ball.',
                        next: 'level_1',
                        timeout: 5000,
                        skipAvailable: true
                    },
                    after_level_1: {
                        image: 'after_level_1.png',
                        text: 'Well done, pilot!\nYou\'ve cleared the first sector.\nPrepare for the next challenge...',
                        next: 'intro_level_2',
                        timeout: 4000
                    },
                    intro_level_2: {
                        image: 'intro_level_2.png',
                        text: 'Level 2: The walls are getting stronger.\nStay focused and maintain your speed!',
                        next: 'level_2'
                    },
                    after_level_2: {
                        image: 'after_level_2.png',
                        text: 'Excellent work!\nYour skills are improving.\nThe galaxy thanks you.',
                        next: 'intro_level_3'
                    },
                    intro_level_3: {
                        image: 'intro_level_3.png',
                        text: 'Level 3: Entering hostile territory.\nThe final boss awaits...\nGood luck, warrior.',
                        next: 'level_3'
                    },
                    after_level_3: {
                        image: 'after_level_3.png',
                        text: 'Incredible!\nYou\'re a true Arkanoid champion.\nOne more challenge remains...',
                        next: 'intro_level_4'
                    },
                    intro_level_4: {
                        image: 'intro_level_4.png',
                        text: 'Level 4: The strongest enemies yet.\nProve your mastery!',
                        next: 'level_4'
                    },
                    after_level_4: {
                        image: 'after_level_4.png',
                        text: 'Almost there!\nThe galaxy\'s fate hangs in the balance.\nPrepare for the ultimate challenge.',
                        next: 'intro_level_5'
                    },
                    intro_level_5: {
                        image: 'intro_level_5.jpeg',
                        text: 'FINAL LEVEL: The Last Stand\n\nDefeat the enemy forces and save us all!',
                        next: 'level_5'
                    },
                    ending_win: {
                        image: 'ending_win.jpeg',
                        text: '🌟 VICTORY! 🌟\n\nYou\'ve defeated all enemies and saved the galaxy!\nYour name will be remembered forever.\nThank you for playing!',
                        timeout: 6000,
                        skipAvailable: true
                    },
                    ending_lose: {
                        image: 'game_over.jpeg',
                        text: 'Mission Failed\n\nThe galaxy remains under threat...\nBut your courage inspires hope.\nTry again, hero!',
                        timeout: 5000,
                        skipAvailable: true
                    }
                }
            };
            console.log('✅ Using embedded story manifest');
        }
    }

    /**
     * Load asset manifest from JSON file
     * @param {string} manifestPath - Path to images/manifest.json
     * @returns {Promise<void>}
     */
    async loadAssetManifest(manifestPath) {
        try {
            const response = await fetch(manifestPath);
            if (!response.ok) {
                throw new Error(`Failed to load asset manifest: ${response.statusText}`);
            }
            this.assetManifest = await response.json();
            console.log('✅ Asset manifest loaded');
        } catch (error) {
            console.warn('⚠️ Failed to load asset manifest (using fallback):', error.message);
            // Fallback: create default manifest structure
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
                    intro_level_5: null,
                    ending_win: 'ending_win.jpeg',
                    ending_lose: null,
                    intro_arcade: 'intro_arcade.jpeg',
                    milestone_1: 'milestone_1.jpeg',
                    milestone_2: 'milestone_2.jpeg'
                },
                ui: {
                    game_over: 'game_over.jpeg',
                    sprite_sheet: 'BasicArkanoidPack.png'
                }
            };
            console.log('✅ Using fallback asset manifest with embedded assets');
        }
    }

    /**
     * Initialize the scene DOM elements (call once on game init)
     * @param {HTMLElement} sceneContainer - Container element for scene overlay
     */
    initSceneElements(sceneContainer) {
        if (this.sceneElements) return; // Already initialized

        this.sceneElements = {
            container: sceneContainer,
            image: document.createElement('img'),
            text: document.createElement('div'),
            skipButton: document.createElement('button'),
            continueButton: document.createElement('button'),
            controlPanel: document.createElement('div')
        };

        // Setup image element
        this.sceneElements.image.className = 'story-image';
        this.sceneElements.image.alt = 'Story scene';

        // Setup text container
        this.sceneElements.text.className = 'story-text';

        // Setup buttons
        this.sceneElements.skipButton.textContent = 'Skip';
        this.sceneElements.skipButton.className = 'story-button secondary-btn';
        this.sceneElements.skipButton.onclick = () => this.skip();

        this.sceneElements.continueButton.textContent = 'Continue';
        this.sceneElements.continueButton.className = 'story-button primary-btn';
        this.sceneElements.continueButton.onclick = () => this.next();

        // Setup control panel
        this.sceneElements.controlPanel.className = 'story-controls';
        this.sceneElements.controlPanel.appendChild(this.sceneElements.continueButton);
        this.sceneElements.controlPanel.appendChild(this.sceneElements.skipButton);

        // Append to container
        this.sceneElements.container.appendChild(this.sceneElements.image);
        this.sceneElements.container.appendChild(this.sceneElements.text);
        this.sceneElements.container.appendChild(this.sceneElements.controlPanel);

        console.log('✅ Story scene elements initialized');
    }

    /**
     * Get scene configuration by key
     * @param {string} sceneKey - Key of the scene
     * @returns {Object|null} Scene configuration or null if not found
     */
    getScene(sceneKey) {
        if (!this.storyManifest || !this.storyManifest.scenes) {
            console.warn('⚠️ Story manifest not loaded');
            return null;
        }
        return this.storyManifest.scenes[sceneKey] || null;
    }

    /**
     * Resolve asset path from manifest or use as-is
     * @param {string} assetKey - Asset key or direct path
     * @param {string} category - Category (story, backgrounds, etc.)
     * @returns {string} Resolved asset path
     */
    resolveAssetPath(assetKey, category = 'story') {
        // If it's already a full path, return it
        if (assetKey.startsWith('assets/') || assetKey.startsWith('http')) {
            return assetKey;
        }

        // Try to resolve from asset manifest
        if (this.assetManifest && this.assetManifest[category]) {
            const resolved = this.assetManifest[category][assetKey];
            if (resolved) {
                const basePath = this.assetManifest.basePath || 'assets/images/';
                return basePath + resolved;
            }
        }

        // Fallback: assume it's in assets/images
        return `assets/images/${assetKey}`;
    }

    /**
     * Preload an image asset
     * @param {string} imagePath - Path to image
     * @returns {Promise<Image>}
     */
    preloadImage(imagePath) {
        return new Promise((resolve, reject) => {
            // Check cache first
            if (this.assetCache.has(imagePath)) {
                resolve(this.assetCache.get(imagePath));
                return;
            }

            const img = new Image();
            img.onload = () => {
                this.assetCache.set(imagePath, img);
                resolve(img);
            };
            img.onerror = () => {
                console.warn(`⚠️ Failed to load image: ${imagePath}`);
                resolve(null); // Non-fatal, continue without image
            };
            img.src = imagePath;
        });
    }

    /**
     * Preload multiple assets for a scene
     * @param {string[]} assetKeys - Array of asset keys
     * @param {string} category - Category for manifest lookup
     * @returns {Promise<void>}
     */
    async preloadAssets(assetKeys, category = 'story') {
        const promises = assetKeys
            .filter(key => key) // Filter out null/undefined
            .map(key => this.resolveAssetPath(key, category))
            .map(path => this.preloadImage(path));

        await Promise.all(promises);
    }

    /**
     * Play a scene by key
     * @param {string} sceneKey - Key of the scene to play
     * @param {Object} options - Additional options
     * @param {boolean} options.skipAvailable - Show skip button
     * @param {Function} options.onComplete - Callback when scene completes
     * @returns {Promise<void>}
     */
    async playScene(sceneKey, options = {}) {
        const scene = this.getScene(sceneKey);
        if (!scene) {
            console.warn(`⚠️ Scene not found: ${sceneKey}`);
            if (options.onComplete) options.onComplete();
            return;
        }

        this.currentScene = scene;
        this.isPlaying = true;

        // Preload assets
        const imagePath = scene.image ? this.resolveAssetPath(scene.image, 'story') : null;
        if (imagePath) {
            await this.preloadImage(imagePath);
        }

        // Display the scene
        this.displayScene(scene, options.skipAvailable !== false);

        // Handle auto-advance if timeout is specified
        if (scene.timeout && !options.skipTimeout) {
            setTimeout(() => {
                if (this.isPlaying && this.currentScene === scene) {
                    this.next();
                }
            }, scene.timeout);
        }
    }

    /**
     * Display scene content in DOM
     * @param {Object} scene - Scene configuration
     * @param {boolean} skipAvailable - Show skip button
     */
    displayScene(scene, skipAvailable = true) {
        if (!this.sceneElements) {
            console.error('❌ Scene elements not initialized');
            return;
        }

        const { container } = this.sceneElements;
        const imgEl = this.sceneElements.image;
        const textEl = this.sceneElements.text;
        const skipButton = this.sceneElements.skipButton;

        // Set image
        if (scene.image) {
            const imagePath = this.resolveAssetPath(scene.image, 'story');
            imgEl.src = imagePath;
            imgEl.style.display = 'block';
        } else {
            imgEl.style.display = 'none';
        }

        // Set text
        if (scene.text) {
            textEl.textContent = scene.text;
            textEl.style.display = 'block';
        } else {
            textEl.style.display = 'none';
        }

        // Show/hide skip button
        skipButton.style.display = skipAvailable ? 'inline-block' : 'none';

        // Show container by adding 'active' class
        container.classList.add('active');
    }

    /**
     * Skip current scene and call completion callback
     */
    skip() {
        if (!this.isPlaying) return;
        this.isPlaying = false;
        this.currentScene = null;
        this.hideScene();
        if (this.sceneCompleteCallback) {
            this.sceneCompleteCallback();
        }
    }

    /**
     * Advance to next scene or complete
     */
    next() {
        if (!this.isPlaying || !this.currentScene) return;

        const nextKey = this.currentScene.next;
        this.hideScene();

        if (nextKey && this.sceneCompleteCallback) {
            this.sceneCompleteCallback(nextKey);
        } else if (this.sceneCompleteCallback) {
            this.sceneCompleteCallback();
        }
    }

    /**
     * Hide scene overlay
     */
    hideScene() {
        if (!this.sceneElements) return;
        this.sceneElements.container.classList.remove('active');
        this.isPlaying = false;
    }

    /**
     * Set callback for when scene completes
     * @param {Function} callback - Callback function
     */
    onSceneComplete(callback) {
        this.sceneCompleteCallback = callback;
    }

    /**
     * Check if currently playing a scene
     * @returns {boolean}
     */
    isScenePlaying() {
        return this.isPlaying;
    }

    /**
     * Get list of all scene keys
     * @returns {string[]}
     */
    getAllSceneKeys() {
        if (!this.storyManifest || !this.storyManifest.scenes) return [];
        return Object.keys(this.storyManifest.scenes);
    }

    /**
     * Preload all story assets (for immediate display during gameplay)
     * @returns {Promise<void>}
     */
    async preloadAllStoryAssets() {
        if (!this.storyManifest || !this.storyManifest.scenes) return;

        const scenes = Object.values(this.storyManifest.scenes);
        const imageKeys = scenes.map(s => s.image).filter(Boolean);
        await this.preloadAssets(imageKeys, 'story');
        console.log(`✅ Preloaded ${imageKeys.length} story assets`);
    }
}

// Export globally
window.StoryManager = StoryManager;

