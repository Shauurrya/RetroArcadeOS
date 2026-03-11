/**
 * ═══════════════════════════════════════════════════════════════════════
 * SHOP & UNLOCKS SYSTEM - AAA PROGRESSION
 * ═══════════════════════════════════════════════════════════════════════
 * Deep progression with XP, unlockable characters, skins, weapons, worlds
 */

class ShopSystem {
    constructor() {
        this.coins = 0;
        this.gems = 0;
        this.playerXP = 0;
        this.playerLevel = 1;
        this.unlockedCharacters = ['default'];
        this.unlockedSkins = ['red', 'blue'];
        this.unlockedWeapons = ['pistol'];
        this.unlockedWorlds = [1];
        this.achievements = [];
        this.currentCharacter = 'default';
        this.currentSkin = 'red';
        this.currentWeapon = 'pistol';

        this.loadProgress();
    }

    /**
     * ═══════════════════════════════════════════════════════════════════════
     * SHOP INVENTORY
     * ═══════════════════════════════════════════════════════════════════════
     */

    getShopItems() {
        return {
            characters: [
                { id: 'default', name: 'CLASSIC HERO', cost: 0, unlocked: true },
                { id: 'speedster', name: 'SPEEDSTER', cost: 500, speed: 1.3, unlocked: this.isUnlocked('character', 'speedster') },
                { id: 'tank', name: 'TANK', cost: 750, health: 2.0, unlocked: this.isUnlocked('character', 'tank') },
                { id: 'ninja', name: 'NINJA', cost: 1000, doubleJump: true, unlocked: this.isUnlocked('character', 'ninja') },
                { id: 'cyborg', name: 'CYBORG', cost: 1500, shields: true, unlocked: this.isUnlocked('character', 'cyborg') },
                { id: 'legend', name: 'LEGEND', cost: 3000, allBonus: true, requiresLevel: 20, unlocked: this.isUnlocked('character', 'legend') }
            ],

            skins: [
                { id: 'red', name: 'RED CLASSIC', cost: 0, color: '#FF4444', unlocked: true },
                { id: 'blue', name: 'BLUE CLASSIC', cost: 0, color: '#4444FF', unlocked: true },
                { id: 'green', name: 'GREEN RANGER', cost: 100, color: '#44FF44', unlocked: this.isUnlocked('skin', 'green') },
                { id: 'yellow', name: 'GOLDEN HERO', cost: 200, color: '#FFD700', unlocked: this.isUnlocked('skin', 'yellow') },
                { id: 'purple', name: 'SHADOW KNIGHT', cost: 300, color: '#AA44FF', unlocked: this.isUnlocked('skin', 'purple') },
                { id: 'cyan', name: 'ICE WARRIOR', cost: 400, color: '#00FFFF', unlocked: this.isUnlocked('skin', 'cyan') },
                { id: 'orange', name: 'FLAME LORD', cost: 500, color: '#FF8800', unlocked: this.isUnlocked('skin', 'orange') },
                { id: 'pink', name: 'NEON DREAM', cost: 600, color: '#FF69B4', unlocked: this.isUnlocked('skin', 'pink') },
                { id: 'black', name: 'DARK MASTER', cost: 1000, color: '#000000', requiresLevel: 15, unlocked: this.isUnlocked('skin', 'black') },
                { id: 'rainbow', name: 'RAINBOW GOD', cost: 2000, color: 'rainbow', requiresLevel: 25, unlocked: this.isUnlocked('skin', 'rainbow') }
            ],

            weapons: [
                { id: 'pistol', name: 'PISTOL', cost: 0, damage: 1, fireRate: 1.0, unlocked: true },
                { id: 'rapidfire', name: 'RAPID FIRE', cost: 300, damage: 1, fireRate: 2.0, unlocked: this.isUnlocked('weapon', 'rapidfire') },
                { id: 'shotgun', name: 'SHOTGUN', cost: 500, damage: 1, spread: 3, unlocked: this.isUnlocked('weapon', 'shotgun') },
                { id: 'laser', name: 'LASER BEAM', cost: 800, damage: 2, pierce: true, unlocked: this.isUnlocked('weapon', 'laser') },
                { id: 'rocket', name: 'ROCKET LAUNCHER', cost: 1200, damage: 5, explosive: true, unlocked: this.isUnlocked('weapon', 'rocket') },
                { id: 'plasma', name: 'PLASMA CANNON', cost: 2000, damage: 3, fireRate: 1.5, requiresLevel: 18, unlocked: this.isUnlocked('weapon', 'plasma') }
            ],

            worlds: [
                { id: 1, name: 'WORLD 1: GREEN HILLS', cost: 0, unlocked: true },
                { id: 2, name: 'WORLD 2: DARK CAVES', cost: 1000, requiresLevel: 5, unlocked: this.isUnlocked('world', 2) },
                { id: 3, name: 'WORLD 3: FROZEN PEAKS', cost: 2000, requiresLevel: 10, unlocked: this.isUnlocked('world', 3) },
                { id: 4, name: 'WORLD 4: VOLCANIC CASTLE', cost: 3000, requiresLevel: 15, unlocked: this.isUnlocked('world', 4) }
            ],

            powerups: [
                { id: 'extraLife', name: 'EXTRA LIFE', cost: 50, consumable: true },
                { id: 'shield', name: 'SHIELD (1 GAME)', cost: 100, consumable: true },
                { id: 'doubleCoins', name: '2X COINS (1 GAME)', cost: 150, consumable: true },
                { id: 'invincible', name: 'INVINCIBILITY (30s)', cost: 200, consumable: true }
            ]
        };
    }

    /**
     * ═══════════════════════════════════════════════════════════════════════
     * PURCHASE SYSTEM
     * ═══════════════════════════════════════════════════════════════════════
     */

    purchaseItem(category, itemId) {
        const items = this.getShopItems()[category];
        const item = items.find(i => i.id === itemId);

        if (!item) {
            return { success: false, message: 'ITEM NOT FOUND' };
        }

        if (item.unlocked) {
            return { success: false, message: 'ALREADY UNLOCKED' };
        }

        if (item.requiresLevel && this.playerLevel < item.requiresLevel) {
            return { success: false, message: `REQUIRES LEVEL ${item.requiresLevel}` };
        }

        if (this.coins < item.cost) {
            return { success: false, message: 'NOT ENOUGH COINS' };
        }

        // Purchase successful
        this.coins -= item.cost;

        switch (category) {
            case 'characters':
                this.unlockedCharacters.push(itemId);
                break;
            case 'skins':
                this.unlockedSkins.push(itemId);
                break;
            case 'weapons':
                this.unlockedWeapons.push(itemId);
                break;
            case 'worlds':
                this.unlockedWorlds.push(itemId);
                break;
        }

        this.saveProgress();

        if (window.SoundSystem) {
            window.SoundSystem.play('powerup');
        }

        return { success: true, message: 'PURCHASED!' };
    }

    equipItem(category, itemId) {
        switch (category) {
            case 'characters':
                if (this.isUnlocked('character', itemId)) {
                    this.currentCharacter = itemId;
                    this.saveProgress();
                    return true;
                }
                break;
            case 'skins':
                if (this.isUnlocked('skin', itemId)) {
                    this.currentSkin = itemId;
                    this.saveProgress();
                    return true;
                }
                break;
            case 'weapons':
                if (this.isUnlocked('weapon', itemId)) {
                    this.currentWeapon = itemId;
                    this.saveProgress();
                    return true;
                }
                break;
        }
        return false;
    }

    isUnlocked(category, itemId) {
        switch (category) {
            case 'character':
                return this.unlockedCharacters.includes(itemId);
            case 'skin':
                return this.unlockedSkins.includes(itemId);
            case 'weapon':
                return this.unlockedWeapons.includes(itemId);
            case 'world':
                return this.unlockedWorlds.includes(itemId);
        }
        return false;
    }

    /**
     * ═══════════════════════════════════════════════════════════════════════
     * XP & LEVELING SYSTEM
     * ═══════════════════════════════════════════════════════════════════════
     */

    addXP(amount) {
        this.playerXP += amount;

        const xpNeeded = this.getXPForNextLevel();

        while (this.playerXP >= xpNeeded) {
            this.playerXP -= xpNeeded;
            this.playerLevel++;

            // Level up rewards
            this.coins += this.playerLevel * 10;

            if (window.SoundSystem) {
                window.SoundSystem.play('levelComplete');
            }

            this.showLevelUpNotification();
        }

        this.saveProgress();
        this.updateUI();
    }

    getXPForNextLevel() {
        return Math.floor(100 * Math.pow(1.15, this.playerLevel - 1));
    }

    getCurrentXPProgress() {
        const needed = this.getXPForNextLevel();
        return {
            current: this.playerXP,
            needed: needed,
            percentage: (this.playerXP / needed) * 100
        };
    }

    getRank() {
        if (this.playerLevel >= 50) return 'LEGEND';
        if (this.playerLevel >= 40) return 'MASTER';
        if (this.playerLevel >= 30) return 'DIAMOND';
        if (this.playerLevel >= 20) return 'PLATINUM';
        if (this.playerLevel >= 15) return 'GOLD';
        if (this.playerLevel >= 10) return 'SILVER';
        if (this.playerLevel >= 5) return 'BRONZE';
        return 'ROOKIE';
    }

    /**
     * ═══════════════════════════════════════════════════════════════════════
     * ACHIEVEMENTS SYSTEM
     * ═══════════════════════════════════════════════════════════════════════
     */

    getAchievements() {
        return [
            { id: 'first_kill', name: 'FIRST BLOOD', description: 'Defeat your first enemy', reward: 50, unlocked: false },
            { id: 'coin_collector', name: 'COIN COLLECTOR', description: 'Collect 100 coins', reward: 100, unlocked: false },
            { id: 'speedrun', name: 'SPEED DEMON', description: 'Complete a level in under 60s', reward: 150, unlocked: false },
            { id: 'no_damage', name: 'UNTOUCHABLE', description: 'Beat a level without taking damage', reward: 200, unlocked: false },
            { id: 'boss_slayer', name: 'BOSS SLAYER', description: 'Defeat your first boss', reward: 250, unlocked: false },
            { id: 'all_coins', name: 'COMPLETIONIST', description: 'Collect all coins in a level', reward: 300, unlocked: false },
            { id: 'secret_finder', name: 'SECRET HUNTER', description: 'Find a secret room', reward: 200, unlocked: false },
            { id: 'world_1', name: 'GRASSLAND HERO', description: 'Complete World 1', reward: 500, unlocked: false },
            { id: 'world_2', name: 'CAVE EXPLORER', description: 'Complete World 2', reward: 750, unlocked: false },
            { id: 'world_3', name: 'ICE MASTER', description: 'Complete World 3', reward: 1000, unlocked: false },
            { id: 'world_4', name: 'LAVA CHAMPION', description: 'Complete World 4', reward: 1500, unlocked: false },
            { id: 'all_worlds', name: 'GAME MASTER', description: 'Complete all worlds', reward: 3000, unlocked: false },
            { id: 'level_10', name: 'VETERAN', description: 'Reach level 10', reward: 500, unlocked: false },
            { id: 'level_25', name: 'ELITE', description: 'Reach level 25', reward: 1000, unlocked: false },
            { id: 'level_50', name: 'LEGENDARY', description: 'Reach level 50', reward: 5000, unlocked: false }
        ];
    }

    unlockAchievement(achievementId) {
        if (this.achievements.includes(achievementId)) return;

        const achievement = this.getAchievements().find(a => a.id === achievementId);
        if (!achievement) return;

        this.achievements.push(achievementId);
        this.coins += achievement.reward;

        this.showAchievementNotification(achievement);
        this.saveProgress();

        if (window.SoundSystem) {
            window.SoundSystem.play('secretFound');
        }
    }

    /**
     * ═══════════════════════════════════════════════════════════════════════
     * CURRENCY MANAGEMENT
     * ═══════════════════════════════════════════════════════════════════════
     */

    addCoins(amount) {
        this.coins += amount;
        this.saveProgress();
        this.updateUI();

        // Check coin collector achievement
        if (this.coins >= 100 && !this.achievements.includes('coin_collector')) {
            this.unlockAchievement('coin_collector');
        }
    }

    addGems(amount) {
        this.gems += amount;
        this.saveProgress();
        this.updateUI();
    }

    /**
     * ═══════════════════════════════════════════════════════════════════════
     * UI NOTIFICATIONS
     * ═══════════════════════════════════════════════════════════════════════
     */

    showLevelUpNotification() {
        const notification = document.createElement('div');
        notification.className = 'level-up-notification';
        notification.innerHTML = `
            <div class="notification-content">
                <div class="notification-title">LEVEL UP!</div>
                <div class="notification-level">LEVEL ${this.playerLevel}</div>
                <div class="notification-rank">${this.getRank()}</div>
                <div class="notification-reward">+${this.playerLevel * 10} COINS</div>
            </div>
        `;
        document.body.appendChild(notification);

        setTimeout(() => {
            notification.classList.add('show');
        }, 100);

        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => notification.remove(), 500);
        }, 3000);
    }

    showAchievementNotification(achievement) {
        const notification = document.createElement('div');
        notification.className = 'achievement-notification';
        notification.innerHTML = `
            <div class="notification-content">
                <div class="notification-icon">🏆</div>
                <div class="notification-title">ACHIEVEMENT UNLOCKED!</div>
                <div class="notification-name">${achievement.name}</div>
                <div class="notification-desc">${achievement.description}</div>
                <div class="notification-reward">+${achievement.reward} COINS</div>
            </div>
        `;
        document.body.appendChild(notification);

        setTimeout(() => {
            notification.classList.add('show');
        }, 100);

        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => notification.remove(), 500);
        }, 4000);
    }

    /**
     * ═══════════════════════════════════════════════════════════════════════
     * SAVE/LOAD SYSTEM
     * ═══════════════════════════════════════════════════════════════════════
     */

    saveProgress() {
        const data = {
            coins: this.coins,
            gems: this.gems,
            playerXP: this.playerXP,
            playerLevel: this.playerLevel,
            unlockedCharacters: this.unlockedCharacters,
            unlockedSkins: this.unlockedSkins,
            unlockedWeapons: this.unlockedWeapons,
            unlockedWorlds: this.unlockedWorlds,
            achievements: this.achievements,
            currentCharacter: this.currentCharacter,
            currentSkin: this.currentSkin,
            currentWeapon: this.currentWeapon
        };

        localStorage.setItem('retroArcade_shopData', JSON.stringify(data));
    }

    loadProgress() {
        const saved = localStorage.getItem('retroArcade_shopData');
        if (!saved) return;

        try {
            const data = JSON.parse(saved);
            this.coins = data.coins || 0;
            this.gems = data.gems || 0;
            this.playerXP = data.playerXP || 0;
            this.playerLevel = data.playerLevel || 1;
            this.unlockedCharacters = data.unlockedCharacters || ['default'];
            this.unlockedSkins = data.unlockedSkins || ['red', 'blue'];
            this.unlockedWeapons = data.unlockedWeapons || ['pistol'];
            this.unlockedWorlds = data.unlockedWorlds || [1];
            this.achievements = data.achievements || [];
            this.currentCharacter = data.currentCharacter || 'default';
            this.currentSkin = data.currentSkin || 'red';
            this.currentWeapon = data.currentWeapon || 'pistol';
        } catch (e) {
            console.error('Failed to load shop data:', e);
        }
    }

    resetProgress() {
        if (confirm('Are you sure you want to reset ALL progress? This cannot be undone!')) {
            localStorage.removeItem('retroArcade_shopData');
            window.location.reload();
        }
    }

    /**
     * ═══════════════════════════════════════════════════════════════════════
     * UI UPDATE
     * ═══════════════════════════════════════════════════════════════════════
     */

    updateUI() {
        // Update player profile bar
        const coinsDisplay = document.getElementById('player-coins-display');
        if (coinsDisplay) {
            coinsDisplay.textContent = this.coins;
        }

        const levelDisplay = document.getElementById('player-level-display');
        if (levelDisplay) {
            levelDisplay.textContent = this.playerLevel;
        }

        const xpProgress = this.getCurrentXPProgress();
        const xpBar = document.getElementById('player-level-bar');
        if (xpBar) {
            xpBar.style.width = xpProgress.percentage + '%';
        }

        const xpText = document.getElementById('player-xp-display');
        if (xpText) {
            xpText.textContent = `${xpProgress.current}/${xpProgress.needed}`;
        }
    }

    /**
     * ═══════════════════════════════════════════════════════════════════════
     * CHARACTER BONUSES
     * ═══════════════════════════════════════════════════════════════════════
     */

    getCharacterBonuses() {
        const characters = this.getShopItems().characters;
        const current = characters.find(c => c.id === this.currentCharacter);

        return {
            speed: current?.speed || 1.0,
            health: current?.health || 1.0,
            doubleJump: current?.doubleJump || false,
            shields: current?.shields || false,
            allBonus: current?.allBonus || false
        };
    }

    getSkinColor() {
        const skins = this.getShopItems().skins;
        const current = skins.find(s => s.id === this.currentSkin);
        return current?.color || '#FF4444';
    }

    getWeaponStats() {
        const weapons = this.getShopItems().weapons;
        const current = weapons.find(w => w.id === this.currentWeapon);

        return {
            damage: current?.damage || 1,
            fireRate: current?.fireRate || 1.0,
            spread: current?.spread || 1,
            pierce: current?.pierce || false,
            explosive: current?.explosive || false
        };
    }
}

// Global instance
window.ShopSystem = new ShopSystem();

console.log('🛒 Shop System loaded! Unlocks and progression active.');
