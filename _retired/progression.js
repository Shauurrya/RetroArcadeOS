/** 
 * RETRO ARCADE HUB - PROFESSIONAL PROGRESSION SYSTEM
 * Level System | Global XP | Player Profile | Achievements
 */

// Global Progression Manager
class ProgressionManager {
    constructor() {
        this.player = this.loadOrCreate();
        this.achievements = this.initAchievements();
        this.updateUI();
    }

    loadOrCreate() {
        const saved = Storage.load('player_profile');
        if (saved) return saved;

        return {
            name: 'PLAYER 1',
            level: 1,
            xp: 0,
            xpToNext: 100,
            totalScore: 0,
            coins: 0,
            playTime: 0,
            gamesUnlocked: ['mario', 'snake', 'pong', 'contra', 'tetris', 'breakout', 'invaders'],
            gamesCompleted: {},
            currentLevel: {},
            achievements: [],
            stats: {
                totalGames: 0,
                totalDeaths: 0,
                enemiesKilled: 0,
                coinsCollected: 0,
                bossesDefeated: 0
            }
        };
    }

    save() {
        Storage.save('player_profile', this.player);
    }

    addXP(amount, source) {
        this.player.xp += amount;
        this.player.totalScore += amount;

        // Level up check
        while (this.player.xp >= this.player.xpToNext) {
            this.player.xp -= this.player.xpToNext;
            this.player.level++;
            this.player.xpToNext = Math.floor(this.player.xpToNext * 1.5);
            this.onLevelUp();
        }

        this.save();
        this.updateUI();

        // Show XP gain animation
        this.showXPGain(amount, source);
    }

    onLevelUp() {
        Sound.coin();
        Sound.coin();
        // Unlock new games at reasonable levels
        const unlockMap = {
            3: 'sonic',
            5: 'racer',
            8: 'flappy'
        };

        if (unlockMap[this.player.level]) {
            const newGame = unlockMap[this.player.level];
            if (!this.player.gamesUnlocked.includes(newGame)) {
                this.player.gamesUnlocked.push(newGame);
                this.showUnlockNotification(newGame);
            }
        }

        this.showLevelUpNotification();
    }

    addCoins(amount) {
        this.player.coins += amount;
        this.player.stats.coinsCollected += amount;
        this.save();
        this.updateUI();
    }

    saveGameProgress(gameId, level) {
        if (!this.player.currentLevel[gameId] || level > this.player.currentLevel[gameId]) {
            this.player.currentLevel[gameId] = level;
            this.save();
        }
    }

    getGameLevel(gameId) {
        return this.player.currentLevel[gameId] || 1;
    }

    completeGame(gameId) {
        if (!this.player.gamesCompleted[gameId]) {
            this.player.gamesCompleted[gameId] = true;
            this.addXP(1000, 'GAME COMPLETE');
            this.checkAchievement('complete_' + gameId);
            this.save();
        }
    }

    recordStat(statName, amount = 1) {
        if (this.player.stats[statName] !== undefined) {
            this.player.stats[statName] += amount;
            this.save();
        }
    }

    initAchievements() {
        return [
            { id: 'first_win', name: 'First Victory', desc: 'Win any game', unlocked: false, xp: 50 },
            { id: 'coin_collector', name: 'Coin Collector', desc: 'Collect 100 coins', unlocked: false, xp: 100 },
            { id: 'speed_demon', name: 'Speed Demon', desc: 'Reach level 10 in any game', unlocked: false, xp: 200 },
            { id: 'boss_slayer', name: 'Boss Slayer', desc: 'Defeat 5 bosses', unlocked: false, xp: 300 },
            { id: 'completionist', name: 'Completionist', desc: 'Complete all games', unlocked: false, xp: 1000 },
            { id: 'survivor', name: 'Survivor', desc: 'Die 50 times', unlocked: false, xp: 50 },
            { id: 'master_player', name: 'Master Player', desc: 'Reach player level 20', unlocked: false, xp: 500 }
        ];
    }

    checkAchievement(id) {
        const achievement = this.achievements.find(a => a.id === id);
        if (achievement && !achievement.unlocked) {
            achievement.unlocked = true;
            if (!this.player.achievements.includes(id)) {
                this.player.achievements.push(id);
                this.addXP(achievement.xp, 'ACHIEVEMENT');
                this.showAchievementNotification(achievement);
                this.save();
            }
        }

        // Auto-check stat-based achievements
        if (this.player.stats.coinsCollected >= 100) this.checkAchievement('coin_collector');
        if (this.player.stats.bossesDefeated >= 5) this.checkAchievement('boss_slayer');
        if (this.player.stats.totalDeaths >= 50) this.checkAchievement('survivor');
        if (this.player.level >= 20) this.checkAchievement('master_player');
    }

    isGameUnlocked(gameId) {
        return this.player.gamesUnlocked.includes(gameId);
    }

    updateUI() {
        // Update player info in UI
        const levelBar = document.getElementById('player-level-bar');
        if (levelBar) {
            const progress = (this.player.xp / this.player.xpToNext) * 100;
            levelBar.style.width = progress + '%';
        }

        document.getElementById('player-name-display').textContent = this.player.name;
        document.getElementById('player-level-display').textContent = this.player.level;
        document.getElementById('player-xp-display').textContent = `${this.player.xp}/${this.player.xpToNext}`;
        document.getElementById('player-coins-display').textContent = this.player.coins;

        // Update game select to show locked/unlocked
        document.querySelectorAll('.game-card').forEach(card => {
            const gameId = card.dataset.game;
            if (!this.isGameUnlocked(gameId)) {
                card.classList.add('locked');
                card.querySelector('.game-card-name').textContent = 'LOCKED';
            } else {
                card.classList.remove('locked');
            }
        });
    }

    showXPGain(amount, source) {
        const notif = document.createElement('div');
        notif.className = 'xp-notification';
        notif.innerHTML = `+${amount} XP<br><span>${source}</span>`;
        document.body.appendChild(notif);
        setTimeout(() => notif.remove(), 2000);
    }

    showLevelUpNotification() {
        const notif = document.createElement('div');
        notif.className = 'level-up-notification';
        notif.innerHTML = `
            <div class="level-up-content">
                <h2>LEVEL UP!</h2>
                <div class="level-up-number">${this.player.level}</div>
                <p>NEW ABILITIES UNLOCKED</p>
            </div>
        `;
        document.body.appendChild(notif);
        setTimeout(() => notif.remove(), 3000);
    }

    showUnlockNotification(gameId) {
        const notif = document.createElement('div');
        notif.className = 'unlock-notification';
        notif.innerHTML = `
            <div class="unlock-content">
                <h2>GAME UNLOCKED!</h2>
                <p>${gameId.toUpperCase()}</p>
            </div>
        `;
        document.body.appendChild(notif);
        setTimeout(() => notif.remove(), 3000);
    }

    showAchievementNotification(achievement) {
        const notif = document.createElement('div');
        notif.className = 'achievement-notification';
        notif.innerHTML = `
            <div class="achievement-content">
                <div class="achievement-icon">🏆</div>
                <div class="achievement-text">
                    <h3>${achievement.name}</h3>
                    <p>${achievement.desc}</p>
                    <span>+${achievement.xp} XP</span>
                </div>
            </div>
        `;
        document.body.appendChild(notif);
        setTimeout(() => notif.remove(), 4000);
    }
}

// Level System for Games
class LevelSystem {
    constructor(game) {
        this.game = game;
        this.currentLevel = 1;
        this.levelGoal = null;
        this.levelComplete = false;
    }

    // Platformer Level Generator
    generatePlatformerLevel(levelNum) {
        const themes = ['jungle', 'desert', 'ice', 'night', 'castle'];
        const theme = themes[Math.floor((levelNum - 1) / 5) % themes.length];

        let map = [{ x: -100, y: 400, w: 15000, h: 80, t: 'floor' }];
        const difficulty = Math.min(levelNum, 10);

        // Add platforms
        for (let i = 0; i < 50 + levelNum * 2; i++) {
            let x = 300 + i * (250 - levelNum * 5);

            // Pipes
            if (i % 3 === 0) {
                const height = 60 + Math.random() * 40;
                map.push({ x: x, y: 400 - height, w: 40, h: height, t: 'pipe' });
            }

            // Floating platforms
            if (i % 2 !== 0) {
                const y = 250 - Math.random() * 80;
                map.push({ x: x, y: y, w: 100 + Math.random() * 50, h: 20, t: 'brick' });
            }

            // Question blocks
            if (i % 5 === 0) {
                map.push({ x: x + 40, y: 150 - Math.random() * 50, w: 30, h: 30, t: 'box' });
            }

            // Spikes (higher levels)
            if (levelNum >= 3 && i % 7 === 0) {
                map.push({ x: x + 20, y: 380, w: 30, h: 20, t: 'spike' });
            }
        }

        // Moving platforms (level 2+)
        const movingPlatforms = [];
        if (levelNum >= 2) {
            for (let i = 0; i < levelNum; i++) {
                movingPlatforms.push({
                    x: 800 + i * 400,
                    y: 200 + Math.random() * 100,
                    w: 80,
                    h: 20,
                    vx: 50 + levelNum * 10,
                    range: 100 + levelNum * 20,
                    startX: 800 + i * 400
                });
            }
        }

        // Checkpoint
        const checkpoint = { x: 7000, y: 300, reached: false };

        // Goal flag
        const goal = { x: 13000 + levelNum * 500, y: 300, w: 50, h: 100 };

        return { map, movingPlatforms, checkpoint, goal, theme };
    }

    // Shooter Level Generator
    generateShooterLevel(levelNum) {
        const themes = ['jungle', 'base', 'snow', 'lava', 'space'];
        const theme = themes[(levelNum - 1) % themes.length];

        const enemies = [];
        const enemyCount = 15 + levelNum * 3;

        for (let i = 0; i < enemyCount; i++) {
            // Different enemy types based on level
            const type = levelNum >= 3 ? ['grunt', 'soldier', 'tank'][Math.floor(Math.random() * 3)] : 'grunt';
            const hp = type === 'tank' ? 5 + levelNum : type === 'soldier' ? 3 : 2;

            enemies.push({
                x: 500 + i * (200 - levelNum * 5),
                y: 350 - Math.random() * 50,
                w: type === 'tank' ? 40 : 24,
                h: type === 'tank' ? 60 : 48,
                hp: hp,
                maxHP: hp,
                fireT: 0,
                type: type,
                vx: type === 'soldier' ? -30 : 0 // Soldiers move
            });
        }

        // Boss every 3 levels
        let boss = null;
        if (levelNum % 3 === 0) {
            const bossHP = 30 + levelNum * 10;
            boss = {
                x: 2500 + levelNum * 200,
                y: 200,
                w: 120 + levelNum * 10,
                h: 200,
                hp: bossHP,
                maxHP: bossHP,
                active: false,
                phase: 1,
                pattern: 0,
                attackTimer: 0
            };
        }

        // Power-ups
        const powerups = [];
        for (let i = 0; i < 5; i++) {
            powerups.push({
                x: 1000 + i * 600,
                y: 300,
                type: ['rapidfire', 'spread', 'laser'][i % 3],
                active: true
            });
        }

        return { enemies, boss, powerups, theme, goalX: 3000 + levelNum * 500 };
    }

    // Snake Level Config
    getSnakeLevel(levelNum) {
        const speed = Math.max(0.05, 0.1 - levelNum * 0.005); // Faster each level
        const obstacles = [];

        // Add obstacles from level 3+
        if (levelNum >= 3) {
            const count = (levelNum - 2) * 3;
            for (let i = 0; i < count; i++) {
                obstacles.push({
                    x: Math.floor(Math.random() * 32),
                    y: Math.floor(Math.random() * 24)
                });
            }
        }

        // Portals from level 5+
        const portals = [];
        if (levelNum >= 5) {
            portals.push(
                { x: 5, y: 5, target: { x: 26, y: 18 } },
                { x: 26, y: 5, target: { x: 5, y: 18 } }
            );
        }

        // Score goals
        const goalScore = levelNum * 50;

        return { speed, obstacles, portals, goalScore };
    }

    // Racer Level Config
    getRacerLevel(levelNum) {
        const baseSpeed = 300 + levelNum * 30;
        const spawnRate = Math.max(0.01, 0.02 - levelNum * 0.001);
        const nightMode = levelNum >= 5 && levelNum % 2 === 0;
        const rainMode = levelNum >= 8 && levelNum % 3 === 0;

        // Boss truck every 5 levels
        const bossTruck = levelNum % 5 === 0 ? {
            x: 300,
            y: -100,
            w: 60,
            h: 120,
            hp: 5,
            aggressive: true
        } : null;

        const goalDistance = 1000 + levelNum * 500;

        return { baseSpeed, spawnRate, nightMode, rainMode, bossTruck, goalDistance };
    }

    checkLevelComplete(game) {
        // Platformer: reach goal
        if (game.name === 'SUPER PIPER' && game.goal) {
            if (game.p1 && game.p1.x > game.goal.x) {
                return true;
            }
        }

        // Shooter: defeat boss or reach goalX
        if (game.name === 'CONTRA FORCE') {
            if (game.boss && game.boss.hp <= 0) return true;
            if (game.p1 && game.p1.x > game.goalX) return true;
        }

        // Snake: reach goal score
        if (game.name === 'NEON SNAKE') {
            if (game.score.p1 >= game.goalScore) return true;
        }

        // Racer: reach goal distance
        if (game.name === 'RACER') {
            if (game.score.p1 >= game.goalDistance) return true;
        }

        return false;
    }

    onLevelComplete(engine) {
        this.levelComplete = true;
        Sound.coin();
        Sound.coin();

        // Show level complete screen
        engine.showOverlay(
            `LEVEL ${this.currentLevel} COMPLETE!`,
            `SCORE: ${Math.max(engine.activeGame.score.p1, engine.activeGame.score.p2)}<br>PRESS SPACE FOR NEXT LEVEL`
        );

        // Award XP
        if (window.PlayerProgress) {
            const xp = 100 + this.currentLevel * 20;
            PlayerProgress.addXP(xp, `LEVEL ${this.currentLevel} COMPLETE`);
            PlayerProgress.saveGameProgress(engine.activeId, this.currentLevel + 1);
        }

        this.currentLevel++;
    }
}

// Boss AI System
class BossAI {
    constructor(boss, level) {
        this.boss = boss;
        this.level = level;
        this.patterns = ['sweep', 'rapid', 'circle', 'charge'];
        this.currentPattern = 0;
        this.patternTimer = 0;
        this.patternDuration = 5;
    }

    update(dt, player, bullets) {
        if (!this.boss.active || this.boss.hp <= 0) return;

        this.patternTimer += dt;

        // Change pattern
        if (this.patternTimer > this.patternDuration) {
            this.patternTimer = 0;
            this.currentPattern = (this.currentPattern + 1) % this.patterns.length;
        }

        // Execute pattern
        const pattern = this.patterns[this.currentPattern];

        if (pattern === 'sweep') {
            // Move horizontally and shoot
            this.boss.x += Math.sin(this.patternTimer * 2) * 100 * dt;
            if (Math.random() < 0.05) {
                bullets.push({
                    x: this.boss.x,
                    y: this.boss.y + this.boss.h / 2,
                    vx: -400,
                    vy: 0,
                    own: 0
                });
            }
        } else if (pattern === 'rapid') {
            // Rapid fire
            if (Math.random() < 0.15) {
                const angle = Math.atan2(player.y - this.boss.y, player.x - this.boss.x);
                bullets.push({
                    x: this.boss.x,
                    y: this.boss.y + this.boss.h / 2,
                    vx: Math.cos(angle) * 500,
                    vy: Math.sin(angle) * 500,
                    own: 0
                });
            }
        } else if (pattern === 'circle') {
            // Shoot in circle
            if (Math.random() < 0.03) {
                for (let i = 0; i < 8; i++) {
                    const angle = (Math.PI * 2 / 8) * i;
                    bullets.push({
                        x: this.boss.x + this.boss.w / 2,
                        y: this.boss.y + this.boss.h / 2,
                        vx: Math.cos(angle) * 300,
                        vy: Math.sin(angle) * 300,
                        own: 0
                    });
                }
            }
        } else if (pattern === 'charge') {
            // Move toward player
            const dx = player.x - this.boss.x;
            this.boss.x += Math.sign(dx) * 150 * dt;
        }

        // Phase changes based on HP
        if (this.boss.hp < this.boss.maxHP * 0.5 && this.boss.phase === 1) {
            this.boss.phase = 2;
            this.patternDuration = 3; // Faster patterns
        }
        if (this.boss.hp < this.boss.maxHP * 0.25 && this.boss.phase === 2) {
            this.boss.phase = 3;
            this.patternDuration = 2; // Even faster
        }
    }

    drawHealthBar(ctx, camX) {
        if (!this.boss.active || this.boss.hp <= 0) return;

        const barW = 200;
        const barH = 20;
        const x = camX + 220;
        const y = 30;

        // Background
        ctx.fillStyle = '#000';
        ctx.fillRect(x, y, barW, barH);

        // Health
        const healthPercent = this.boss.hp / this.boss.maxHP;
        ctx.fillStyle = healthPercent > 0.5 ? CFG.COLORS.GREEN : healthPercent > 0.25 ? CFG.COLORS.YELLOW : CFG.COLORS.RED;
        ctx.fillRect(x + 2, y + 2, (barW - 4) * healthPercent, barH - 4);

        // Border
        ctx.strokeStyle = CFG.COLORS.WHITE;
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, barW, barH);

        // Text
        ctx.fillStyle = CFG.COLORS.WHITE;
        ctx.font = '12px "Press Start 2P"';
        ctx.fillText('BOSS', x, y - 10);
    }
}

// Initialize global progression
let PlayerProgress;
window.addEventListener('load', () => {
    PlayerProgress = new ProgressionManager();
});
