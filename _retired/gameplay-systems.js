/**
 * GAMEPLAY ENHANCEMENTS - AAA Quality Feel
 * Screen shake, slow motion, camerasmoother controls, impact effects
 */

class GameplayEffects {
    constructor(engine) {
        this.engine = engine;
        this.shakeIntensity = 0;
        this.shakeDuration = 0;
        this.slowMotion = 1.0;
        this.cameraVelocity = 0;
        this.cameraSmoothing = 0.15;
        this.hitStopFrames = 0;
    }

    // Screen shake effect
    shake(intensity = 10, duration = 0.3) {
        this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
        this.shakeDuration = Math.max(this.shakeDuration, duration);
    }

    // Slow motion effect
    triggerSlowMo(speed = 0.3, duration = 0.5) {
        this.slowMotion = speed;
        setTimeout(() => {
            this.slowMotion = 1.0;
        }, duration * 1000);
    }

    // Hit stop (freeze frame)
    hitStop(frames = 3) {
        this.hitStopFrames = frames;
    }

    // Smooth camera follow
    updateCamera(targetX, currentCam, dt) {
        const targetCam = Math.max(0, targetX - 200);
        const smoothResult = PhysicsEngine.smoothDamp(
            currentCam,
            targetCam,
            this.cameraVelocity,
            this.cameraSmoothing,
            dt
        );

        this.cameraVelocity = smoothResult.velocity;
        return smoothResult.value;
    }

    update(dt) {
        // Update shake
        if (this.shakeDuration > 0) {
            this.shakeDuration -= dt;
            if (this.shakeDuration <= 0) {
                this.shakeIntensity = 0;
            }
        }

        // Update hit stop
        if (this.hitStopFrames > 0) {
            this.hitStopFrames--;
            return 0; // No delta time during hit stop
        }

        return dt * this.slowMotion;
    }

    getShakeOffset() {
        if (this.shakeIntensity <= 0) return { x: 0, y: 0 };

        return {
            x: (Math.random() - 0.5) * this.shakeIntensity,
            y: (Math.random() - 0.5) * this.shakeIntensity
        };
    }
}

/**
 * RANK SYSTEM - Player Skill Rating
 */
class RankSystem {
    constructor() {
        this.ranks = [
            { name: 'BRONZE', min: 0, color: '#CD7F32', icon: '🥉' },
            { name: 'SILVER', min: 1000, color: '#C0C0C0', icon: '🥈' },
            { name: 'GOLD', min: 3000, color: '#FFD700', icon: '🥇' },
            { name: 'DIAMOND', min: 7000, color: '#B9F2FF', icon: '💎' },
            { name: 'MASTER', min: 15000, color: '#FF00FF', icon: '👑' },
            { name: 'LEGEND', min: 30000, color: '#FF0000', icon: '⚡' }
        ];
    }

    calculateRankPoints(player) {
        const { level, totalScore, stats } = player;

        let points = 0;
        points += level * 100; // Level contribution
        points += Math.floor(totalScore / 10); // Score contribution
        points += stats.bossesDefeated * 500; // Boss kills
        points += stats.enemiesKilled * 5; // Enemy kills
        points += stats.coinsCollected * 2; // Coins

        // Accuracy bonus (if tracked)
        const accuracy = stats.shotsHit / (stats.shotsFired || 1);
        points += Math.floor(accuracy * 1000);

        return points;
    }

    getRank(points) {
        for (let i = this.ranks.length - 1; i >= 0; i--) {
            if (points >= this.ranks[i].min) {
                return this.ranks[i];
            }
        }
        return this.ranks[0];
    }

    getNextRank(points) {
        const currentRank = this.getRank(points);
        const currentIndex = this.ranks.indexOf(currentRank);

        if (currentIndex < this.ranks.length - 1) {
            return this.ranks[currentIndex + 1];
        }
        return null;
    }

    getProgress(points) {
        const current = this.getRank(points);
        const next = this.getNextRank(points);

        if (!next) return 100;

        const progress = ((points - current.min) / (next.min - current.min)) * 100;
        return Math.min(100, Math.max(0, progress));
    }
}

/**
 * SHOP SYSTEM - Items & Inventory
 */
class ShopSystem {
    constructor() {
        this.inventory = this.loadInventory();
        this.shopItems = this.initializeShop();
    }

    initializeShop() {
        return [
            // Character Skins
            { id: 'skin_red', name: 'Red Hero', type: 'skin', price: 1000, equipped: true, owned: true, color: '#FF0000' },
            { id: 'skin_blue', name: 'Blue Warrior', type: 'skin', price: 1500, equipped: false, owned: false, color: '#0000FF' },
            { id: 'skin_green', name: 'Green Commander', type: 'skin', price: 2000, equipped: false, owned: false, color: '#00FF00' },
            { id: 'skin_gold', name: 'Golden Legend', type: 'skin', price: 5000, equipped: false, owned: false, color: '#FFD700' },

            // Power-ups
            { id: 'xp_boost', name: 'XP Boost x2', type: 'powerup', price: 500, duration: 3600, effect: 'xp_multiplier' },
            { id: 'coin_boost', name: 'Coin Magnet', type: 'powerup', price: 500, duration: 1800, effect: 'coin_multiplier' },
            { id: 'shield', name: 'Energy Shield', type: 'powerup', price: 800, duration: 900, effect: 'invincibility' },
            { id: 'rapid_fire', name: 'Rapid Fire', type: 'powerup', price: 600, duration: 600, effect: 'fire_rate' },

            // Permanent Upgrades
            { id: 'extra_life', name: 'Extra Life', type: 'upgrade', price: 2000, stackable: true, effect: 'max_lives' },
            { id: 'speed_boost', name: 'Speed Upgrade', type: 'upgrade', price: 1500, stackable: false, effect: 'move_speed' },
            { id: 'jump_boost', name: 'Jump Upgrade', type: 'upgrade', price: 1500, stackable: false, effect: 'jump_power' },
            { id: 'damage_boost', name: 'Damage+', type: 'upgrade', price: 2500, stackable: false, effect: 'damage' }
        ];
    }

    loadInventory() {
        return Storage.load('inventory') || {
            ownedSkins: ['skin_red'],
            equippedSkin: 'skin_red',
            activePowerups: [],
            permanentUpgrades: []
        };
    }

    save() {
        Storage.save('inventory', this.inventory);
    }

    buyItem(itemId, playerCoins) {
        const item = this.shopItems.find(i => i.id === itemId);
        if (!item) return { success: false, message: 'Item not found' };

        if (playerCoins < item.price) {
            return { success: false, message: 'Not enough coins!' };
        }

        if (item.owned && !item.stackable) {
            return { success: false, message: 'Already owned!' };
        }

        // Process purchase
        if (item.type === 'skin') {
            if (!this.inventory.ownedSkins.includes(itemId)) {
                this.inventory.ownedSkins.push(itemId);
            }
            item.owned = true;
        } else if (item.type === 'powerup') {
            this.inventory.activePowerups.push({
                id: itemId,
                expiresAt: Date.now() + (item.duration * 1000)
            });
        } else if (item.type === 'upgrade') {
            if (!this.inventory.permanentUpgrades.includes(itemId)) {
                this.inventory.permanentUpgrades.push(itemId);
            }
        }

        this.save();
        return { success: true, cost: item.price };
    }

    equipSkin(skinId) {
        if (this.inventory.ownedSkins.includes(skinId)) {
            this.inventory.equippedSkin = skinId;
            this.save();
            return true;
        }
        return false;
    }

    getActivePowerups() {
        // Remove expired powerups
        const now = Date.now();
        this.inventory.activePowerups = this.inventory.activePowerups.filter(p => p.expiresAt > now);
        return this.inventory.activePowerups;
    }

    hasUpgrade(upgradeId) {
        return this.inventory.permanentUpgrades.includes(upgradeId);
    }

    getEquippedSkinColor() {
        const skin = this.shopItems.find(i => i.id === this.inventory.equippedSkin);
        return skin ? skin.color : '#FF0000';
    }
}

/**
 * WORLD MAP SYSTEM
 */
class WorldMapSystem {
    constructor() {
        this.worlds = this.initializeWorlds();
        this.currentWorld = 1;
        this.currentLevel = 1;
        this.progress = this.loadProgress();
    }

    initializeWorlds() {
        return {
            1: { name: 'GRASSLAND', levels: 5, boss: 'Green Dragon', theme: 'grass', unlocked: true },
            2: { name: 'DESERT', levels: 5, boss: 'Sand Worm', theme: 'desert', unlocked: false },
            3: { name: 'ICE PEAKS', levels: 5, boss: 'Frost Giant', theme: 'ice', unlocked: false },
            4: { name: 'VOLCANO', levels: 5, boss: 'Lava Titan', theme: 'lava', unlocked: false },
            5: { name: 'CYBER CITY', levels: 5, boss: 'AI Overlord', theme: 'cyber', unlocked: false }
        };
    }

    loadProgress() {
        return Storage.load('world_progress') || {
            completedWorlds: [],
            completedLevels: {},
            highestWorld: 1,
            highestLevel: 1
        };
    }

    save() {
        Storage.save('world_progress', this.progress);
    }

    completeLevel(worldId, levelId) {
        const key = `${worldId}-${levelId}`;
        if (!this.progress.completedLevels[key]) {
            this.progress.completedLevels[key] = true;

            // Check if world complete
            const world = this.worlds[worldId];
            if (levelId === world.levels) {
                this.completeWorld(worldId);
            }

            // Update highest
            if (worldId > this.progress.highestWorld ||
                (worldId === this.progress.highestWorld && levelId >= this.progress.highestLevel)) {
                this.progress.highestWorld = worldId;
                this.progress.highestLevel = levelId + 1;
            }

            this.save();
        }
    }

    completeWorld(worldId) {
        if (!this.progress.completedWorlds.includes(worldId)) {
            this.progress.completedWorlds.push(worldId);

            // Unlock next world
            const nextWorld = worldId + 1;
            if (this.worlds[nextWorld]) {
                this.worlds[nextWorld].unlocked = true;
            }

            this.save();
        }
    }

    isLevelUnlocked(worldId, levelId) {
        if (worldId < this.progress.highestWorld) return true;
        if (worldId === this.progress.highestWorld && levelId <= this.progress.highestLevel) return true;
        return false;
    }

    getCompletionPercentage() {
        const totalLevels = Object.values(this.worlds).reduce((sum, w) => sum + w.levels, 0);
        const completedCount = Object.keys(this.progress.completedLevels).length;
        return Math.floor((completedCount / totalLevels) * 100);
    }
}

/**
 * LEADERBOARD SYSTEM (Local)
 */
class LeaderboardSystem {
    constructor() {
        this.boards = {
            highScores: this.load('highScores') || [],
            playerLevels: this.load('playerLevels') || [],
            bossKills: this.load('bossKills') || [],
            speedRuns: this.load('speedRuns') || []
        };
    }

    load(type) {
        return Storage.load(`leaderboard_${type}`);
    }

    save(type) {
        Storage.save(`leaderboard_${type}`, this.boards[type]);
    }

    addEntry(type, playerName, value, extra = {}) {
        const entry = {
            playerName,
            value,
            timestamp: Date.now(),
            ...extra
        };

        this.boards[type].push(entry);
        this.boards[type].sort((a, b) => b.value - a.value);
        this.boards[type] = this.boards[type].slice(0, 100); // Keep top 100

        this.save(type);
    }

    getTop(type, count = 10) {
        return this.boards[type].slice(0, count);
    }

    getPlayerRank(type, playerName) {
        const index = this.boards[type].findIndex(e => e.playerName === playerName);
        return index >= 0 ? index + 1 : null;
    }
}

// Initialize global systems
if (typeof window !== 'undefined') {
    window.GameEffects = null; // Initialized per engine instance
    window.RankManager = new RankSystem();
    window.ShopManager = new ShopSystem();
    window.WorldMap = new WorldMapSystem();
    window.Leaderboards = new LeaderboardSystem();
}

console.log('🎮 Gameplay Systems loaded!');
