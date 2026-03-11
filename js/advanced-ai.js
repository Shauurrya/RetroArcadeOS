/**
 * ═══════════════════════════════════════════════════════════════════════
 * ADVANCED AI SYSTEM - SMART ENEMIES & BOSS AI
 * ═══════════════════════════════════════════════════════════════════════
 * Intelligent enemy behavior with pathfinding, attack patterns,
 * and adaptive difficulty
 */

class AdvancedAI {
    constructor() {
        this.enemies = [];
        this.difficultyLevel = 1;
        this.playerDeaths = 0;
        this.playerKills = 0;
    }

    /**
     * ═══════════════════════════════════════════════════════════════════════
     * BASE ENEMY AI
     * ═══════════════════════════════════════════════════════════════════════
     */

    createEnemy(x, y, type, patrol = null) {
        const enemy = {
            x, y,
            type,
            vx: 0,
            vy: 0,
            width: 32,
            height: 32,
            health: this.getEnemyBaseHealth(type),
            maxHealth: this.getEnemyBaseHealth(type),
            speed: this.getEnemyBaseSpeed(type),
            damage: this.getEnemyBaseDamage(type),
            patrol,
            patrolDirection: 1,
            state: 'patrol',
            attackCooldown: 0,
            stunned: false,
            canJump: false,
            jumpCooldown: 0,
            detectionRange: this.getDetectionRange(type),
            attackRange: this.getAttackRange(type),
            aiTimer: 0,
            lastSeenPlayerX: 0,
            lastSeenPlayerY: 0,
            bullets: []
        };

        return enemy;
    }

    getEnemyBaseHealth(type) {
        const health = {
            'grunt': 2,
            'runner': 1,
            'shooter': 3,
            'tank': 5,
            'boss': 10
        };
        return (health[type] || 2) * this.difficultyLevel;
    }

    getEnemyBaseSpeed(type) {
        const speed = {
            'grunt': 60,
            'runner': 120,
            'shooter': 40,
            'tank': 30,
            'boss': 50
        };
        return (speed[type] || 60) * (0.8 + this.difficultyLevel * 0.2);
    }

    getEnemyBaseDamage(type) {
        const damage = {
            'grunt': 1,
            'runner': 1,
            'shooter': 2,
            'tank': 3,
            'boss': 5
        };
        return damage[type] || 1;
    }

    getDetectionRange(type) {
        const range = {
            'grunt': 150,
            'runner': 200,
            'shooter': 300,
            'tank': 120,
            'boss': 400
        };
        return range[type] || 150;
    }

    getAttackRange(type) {
        const range = {
            'grunt': 40,
            'runner': 40,
            'shooter': 250,
            'tank': 60,
            'boss': 300
        };
        return range[type] || 40;
    }

    /**
     * ═══════════════════════════════════════════════════════════════════════
     * ENEMY AI UPDATE - SMART BEHAVIOR
     * ═══════════════════════════════════════════════════════════════════════
     */

    updateEnemy(enemy, player, platforms, dt) {
        if (enemy.stunned) {
            enemy.vx *= 0.9;
            return;
        }

        enemy.aiTimer += dt;

        // Distance to player
        const dx = player.x - enemy.x;
        const dy = player.y - enemy.y;
        const distanceToPlayer = Math.sqrt(dx * dx + dy * dy);

        // Check if player is in detection range
        const canSeePlayer = this.hasLineOfSight(enemy, player, platforms);

        if (canSeePlayer && distanceToPlayer < enemy.detectionRange) {
            enemy.lastSeenPlayerX = player.x;
            enemy.lastSeenPlayerY = player.y;

            // Switch to combat state
            if (distanceToPlayer < enemy.attackRange) {
                this.attackBehavior(enemy, player, dt);
            } else {
                this.chaseBehavior(enemy, player, dt);
            }
        } else {
            this.patrolBehavior(enemy, dt);
        }

        // Update enemy-specific AI
        switch (enemy.type) {
            case 'grunt':
                this.updateGruntAI(enemy, player, platforms, dt);
                break;
            case 'runner':
                this.updateRunnerAI(enemy, player, platforms, dt);
                break;
            case 'shooter':
                this.updateShooterAI(enemy, player, dt);
                break;
            case 'tank':
                this.updateTankAI(enemy, player, dt);
                break;
        }

        // Update bullets
        for (let i = enemy.bullets.length - 1; i >= 0; i--) {
            const bullet = enemy.bullets[i];
            bullet.x += bullet.vx * dt;
            bullet.y += bullet.vy * dt;
            bullet.life -= dt;

            if (bullet.life <= 0) {
                enemy.bullets.splice(i, 1);
            }
        }

        // Update attack cooldown
        if (enemy.attackCooldown > 0) {
            enemy.attackCooldown -= dt;
        }

        // Update jump cooldown
        if (enemy.jumpCooldown > 0) {
            enemy.jumpCooldown -= dt;
        }
    }

    /**
     * ═══════════════════════════════════════════════════════════════════════
     * ENEMY BEHAVIORS
     * ═══════════════════════════════════════════════════════════════════════
     */

    patrolBehavior(enemy, dt) {
        enemy.state = 'patrol';

        if (!enemy.patrol) {
            enemy.vx = 0;
            return;
        }

        const [minX, maxX] = enemy.patrol;

        // Move in patrol direction
        enemy.vx = enemy.speed * enemy.patrolDirection;

        // Check if reached patrol bounds
        if (enemy.patrolDirection > 0 && enemy.x >= maxX) {
            enemy.patrolDirection = -1;
        } else if (enemy.patrolDirection < 0 && enemy.x <= minX) {
            enemy.patrolDirection = 1;
        }
    }

    chaseBehavior(enemy, player, dt) {
        enemy.state = 'chase';

        // Move towards player
        const dx = player.x - enemy.x;

        if (Math.abs(dx) > 10) {
            enemy.vx = (dx > 0 ? 1 : -1) * enemy.speed;
        }

        // Smart jumping over obstacles
        if (enemy.canJump && enemy.jumpCooldown <= 0) {
            const needsJump = this.checkNeedsJump(enemy, player);
            if (needsJump) {
                enemy.vy = -200;
                enemy.jumpCooldown = 1.0;
            }
        }
    }

    attackBehavior(enemy, player, dt) {
        enemy.state = 'attack';

        if (enemy.attackCooldown > 0) return;

        const dx = player.x - enemy.x;
        const dy = player.y - enemy.y;

        switch (enemy.type) {
            case 'grunt':
            case 'runner':
                // Melee attack - just move forward
                enemy.vx = (dx > 0 ? 1 : -1) * enemy.speed * 1.2;
                enemy.attackCooldown = 0.5;
                break;

            case 'shooter':
                // Stop and shoot
                enemy.vx *= 0.5;
                this.shootBullet(enemy, dx, dy);
                enemy.attackCooldown = 1.5 / this.difficultyLevel; // Faster on hard mode
                break;

            case 'tank':
                // Charge attack
                if (enemy.aiTimer % 3 < 1.5) {
                    // Charge
                    enemy.vx = (dx > 0 ? 1 : -1) * enemy.speed * 2;
                } else {
                    // Rest
                    enemy.vx = 0;
                }
                enemy.attackCooldown = 0.3;
                break;
        }
    }

    /**
     * ═══════════════════════════════════════════════════════════════════════
     * SPECIFIC ENEMY AI
     * ═══════════════════════════════════════════════════════════════════════
     */

    updateGruntAI(enemy, player, platforms, dt) {
        // Basic enemy - can jump small obstacles
        enemy.canJump = true;
    }

    updateRunnerAI(enemy, player, platforms, dt) {
        // Fast enemy - always tries to flank
        enemy.canJump = true;

        if (enemy.state === 'chase') {
            // Speed boost when chasing
            enemy.vx *= 1.3;

            // Try to get above player
            const dy = player.y - enemy.y;
            if (dy > 50 && enemy.jumpCooldown <= 0) {
                enemy.vy = -220;
                enemy.jumpCooldown = 0.8;
            }
        }
    }

    updateShooterAI(enemy, player, dt) {
        // Range enemy - maintains distance
        const dx = player.x - enemy.x;
        const distance = Math.abs(dx);

        if (enemy.state === 'chase') {
            // Maintain optimal range (150-200 pixels)
            if (distance < 150) {
                // Too close - back away
                enemy.vx = (dx > 0 ? -1 : 1) * enemy.speed;
            } else if (distance > 200) {
                // Too far - move closer
                enemy.vx = (dx > 0 ? 1 : -1) * enemy.speed;
            } else {
                // Perfect range - stay still and shoot
                enemy.vx = 0;
            }
        }

        // Predict player movement for better aim
        if (enemy.attackCooldown <= 0 && enemy.state === 'attack') {
            const predictedX = player.x + player.vx * 0.3;
            const predictedY = player.y + player.vy * 0.3;
            const pdx = predictedX - enemy.x;
            const pdy = predictedY - enemy.y;
            this.shootBullet(enemy, pdx, pdy);
            enemy.attackCooldown = 1.5;
        }
    }

    updateTankAI(enemy, player, dt) {
        // Heavy enemy - doesn't jump, but very strong
        enemy.canJump = false;

        if (enemy.state === 'attack') {
            // Slow down to prepare charge
            if (enemy.aiTimer % 4 < 1) {
                enemy.vx *= 0.5;
            }
            // Then charge!
            else if (enemy.aiTimer % 4 < 2.5) {
                const dx = enemy.lastSeenPlayerX - enemy.x;
                enemy.vx = (dx > 0 ? 1 : -1) * enemy.speed * 3;
            }
            // Recover
            else {
                enemy.vx *= 0.7;
            }
        }
    }

    /**
     * ═══════════════════════════════════════════════════════════════════════
     * BOSS AI SYSTEM
     * ═══════════════════════════════════════════════════════════════════════
     */

    createBoss(x, y, bossType, health) {
        const boss = {
            x, y,
            vx: 0,
            vy: 0,
            width: 64,
            height: 64,
            type: bossType,
            health: health,
            maxHealth: health,
            currentPhase: 0,
            phases: this.getBossPhases(bossType),
            attackPattern: 0,
            attackTimer: 0,
            state: 'idle',
            vulnerable: true,
            invincibleTimer: 0,
            bullets: [],
            minions: []
        };

        return boss;
    }

    getBossPhases(bossType) {
        const phases = {
            'world1_boss': [
                { healthThreshold: 10, pattern: 'jump_stomp', speed: 80 },
                { healthThreshold: 5, pattern: 'charge_attack', speed: 120 },
                { healthThreshold: 2, pattern: 'rage_mode', speed: 150 }
            ],
            'world2_boss': [
                { healthThreshold: 15, pattern: 'ground_pound', speed: 60 },
                { healthThreshold: 10, pattern: 'summon_minions', speed: 80 },
                { healthThreshold: 5, pattern: 'lava_eruption', speed: 100 }
            ],
            'world3_boss': [
                { healthThreshold: 20, pattern: 'ice_breath', speed: 70 },
                { healthThreshold: 13, pattern: 'icicle_rain', speed: 90 },
                { healthThreshold: 6, pattern: 'blizzard_rage', speed: 120 }
            ],
            'final_boss': [
                { healthThreshold: 30, pattern: 'fireball_barrage', speed: 90 },
                { healthThreshold: 20, pattern: 'lava_summon', speed: 110 },
                { healthThreshold: 10, pattern: 'meteor_shower', speed: 130 },
                { healthThreshold: 5, pattern: 'ultimate_rage', speed: 160 }
            ]
        };

        return phases[bossType] || phases['world1_boss'];
    }

    updateBoss(boss, player, dt) {
        boss.attackTimer += dt;

        // Update phase based on health
        for (let i = 0; i < boss.phases.length; i++) {
            if (boss.health <= boss.phases[i].healthThreshold && boss.currentPhase !== i) {
                boss.currentPhase = i;
                // Phase transition effects
                if (window.AAAParticles) {
                    window.AAAParticles.createMegaExplosion(boss.x + boss.width / 2, boss.y + boss.height / 2, '#FF0044', 2.0);
                }
                if (window.AAAGraphics) {
                    window.AAAGraphics.addGlow(boss.x + boss.width / 2, boss.y + boss.height / 2, 100, '#FF0044', 2.0);
                }
            }
        }

        const currentPhase = boss.phases[boss.currentPhase];

        // Execute attack pattern
        switch (currentPhase.pattern) {
            case 'jump_stomp':
                this.bossJumpStomp(boss, player, dt);
                break;
            case 'charge_attack':
                this.bossChargeAttack(boss, player, dt);
                break;
            case 'rage_mode':
                this.bossRageMode(boss, player, dt);
                break;
            case 'ground_pound':
                this.bossGroundPound(boss, player, dt);
                break;
            case 'summon_minions':
                this.bossSummonMinions(boss, player, dt);
                break;
            case 'lava_eruption':
                this.bossLavaEruption(boss, player, dt);
                break;
            case 'ice_breath':
                this.bossIceBreath(boss, player, dt);
                break;
            case 'icicle_rain':
                this.bossIcicleRain(boss, player, dt);
                break;
            case 'blizzard_rage':
                this.bossBlizzardRage(boss, player, dt);
                break;
            case 'fireball_barrage':
                this.bossFireballBarrage(boss, player, dt);
                break;
            case 'lava_summon':
                this.bossLavaSummon(boss, player, dt);
                break;
            case 'meteor_shower':
                this.bossMeteorShower(boss, player, dt);
                break;
            case 'ultimate_rage':
                this.bossUltimateRage(boss, player, dt);
                break;
        }

        // Update boss bullets
        for (let i = boss.bullets.length - 1; i >= 0; i--) {
            const bullet = boss.bullets[i];
            bullet.x += bullet.vx * dt;
            bullet.y += bullet.vy * dt;
            bullet.life -= dt;

            if (bullet.life <= 0) {
                boss.bullets.splice(i, 1);
            }
        }

        // Update minions
        for (const minion of boss.minions) {
            this.updateEnemy(minion, player, [], dt);
        }

        // Invincibility frames
        if (boss.invincibleTimer > 0) {
            boss.invincibleTimer -= dt;
            boss.vulnerable = boss.invincibleTimer <= 0;
        }
    }

    /**
     * ═══════════════════════════════════════════════════════════════════════
     * BOSS ATTACK PATTERNS
     * ═══════════════════════════════════════════════════════════════════════
     */

    bossJumpStomp(boss, player, dt) {
        // Jump and stomp pattern
        if (boss.attackTimer > 2.0) {
            boss.vy = -300;
            boss.attackTimer = 0;

            // Move towards player in air
            const dx = player.x - boss.x;
            boss.vx = (dx > 0 ? 1 : -1) * 150;
        }
    }

    bossChargeAttack(boss, player, dt) {
        // Charge at player
        const dx = player.x - boss.x;

        if (boss.attackTimer < 0.5) {
            // Wind up
            boss.vx = 0;
        } else if (boss.attackTimer < 2.0) {
            // Charge!
            boss.vx = (dx > 0 ? 1 : -1) * 200;
        } else {
            // Reset
            boss.attackTimer = 0;
        }
    }

    bossRageMode(boss, player, dt) {
        // Fast erratic movement
        const dx = player.x - boss.x;
        const dy = player.y - boss.y;

        boss.vx = (dx > 0 ? 1 : -1) * 180;

        if (Math.abs(dy) > 100 && boss.attackTimer > 0.5) {
            boss.vy = -250;
            boss.attackTimer = 0;
        }

        // Shoot bullets in rage
        if (boss.attackTimer % 0.3 < dt) {
            this.shootBullet(boss, dx, dy);
        }

        // Rage particles
        if (window.AAAParticles && boss.attackTimer % 0.1 < dt) {
            window.AAAParticles.createRageAura(boss.x, boss.y, boss.width, boss.height);
        }
    }

    bossGroundPound(boss, player, dt) {
        if (boss.attackTimer > 3.0) {
            boss.vy = 400; // Slam down
            boss.attackTimer = 0;

            // Create shockwave on impact
            if (boss.y > 400) {
                if (window.AAAParticles) {
                    window.AAAParticles.createMegaExplosion(boss.x + boss.width / 2, boss.y + boss.height, '#8B4513', 1.5);
                }
            }
        }
    }

    bossSummonMinions(boss, player, dt) {
        if (boss.attackTimer > 5.0 && boss.minions.length < 3) {
            // Summon minions
            const minion = this.createEnemy(boss.x + 50, boss.y, 'grunt', null);
            boss.minions.push(minion);
            boss.attackTimer = 0;
        }
    }

    bossLavaEruption(boss, player, dt) {
        if (boss.attackTimer > 2.5) {
            // Shoot lava bullets in all directions
            for (let i = 0; i < 8; i++) {
                const angle = (Math.PI * 2 * i) / 8;
                boss.bullets.push({
                    x: boss.x + boss.width / 2,
                    y: boss.y + boss.height / 2,
                    vx: Math.cos(angle) * 200,
                    vy: Math.sin(angle) * 200,
                    width: 8,
                    height: 8,
                    life: 3.0,
                    color: '#FF4400'
                });
            }
            boss.attackTimer = 0;
        }
    }

    bossIceBreath(boss, player, dt) {
        const dx = player.x - boss.x;

        // Continuous ice stream
        if (boss.attackTimer % 0.2 < dt) {
            boss.bullets.push({
                x: boss.x + (dx > 0 ? boss.width : 0),
                y: boss.y + boss.height / 2,
                vx: (dx > 0 ? 1 : -1) * 150,
                vy: (Math.random() - 0.5) * 50,
                width: 6,
                height: 6,
                life: 2.0,
                color: '#00FFFF'
            });
        }
    }

    bossIcicleRain(boss, player, dt) {
        if (boss.attackTimer % 0.5 < dt) {
            // Drop icicles from above
            const x = player.x + (Math.random() - 0.5) * 100;
            boss.bullets.push({
                x: x,
                y: 0,
                vx: 0,
                vy: 300,
                width: 8,
                height: 16,
                life: 5.0,
                color: '#88CCFF'
            });
        }
    }

    bossBlizzardRage(boss, player, dt) {
        // Combination of ice breath and icicle rain
        this.bossIceBreath(boss, player, dt);
        if (boss.attackTimer % 1.0 < dt) {
            this.bossIcicleRain(boss, player, dt);
        }

        // Move erratically
        const dx = player.x - boss.x;
        boss.vx = (dx > 0 ? 1 : -1) * 120;
    }

    bossFireballBarrage(boss, player, dt) {
        if (boss.attackTimer % 0.4 < dt) {
            const dx = player.x - boss.x;
            const dy = player.y - boss.y;
            const angle = Math.atan2(dy, dx);

            // Three-way spread
            for (let i = -1; i <= 1; i++) {
                const spreadAngle = angle + i * 0.3;
                boss.bullets.push({
                    x: boss.x + boss.width / 2,
                    y: boss.y + boss.height / 2,
                    vx: Math.cos(spreadAngle) * 180,
                    vy: Math.sin(spreadAngle) * 180,
                    width: 10,
                    height: 10,
                    life: 4.0,
                    color: '#FF6600'
                });
            }
        }
    }

    bossLavaSummon(boss, player, dt) {
        // Summon lava pillars
        if (boss.attackTimer > 2.0) {
            for (let i = 0; i < 3; i++) {
                const x = Math.random() * 1200;
                boss.bullets.push({
                    x: x,
                    y: 480,
                    vx: 0,
                    vy: -400, // Rise up
                    width: 40,
                    height: 60,
                    life: 2.0,
                    color: '#FF4400'
                });
            }
            boss.attackTimer = 0;
        }
    }

    bossMeteorShower(boss, player, dt) {
        if (boss.attackTimer % 0.3 < dt) {
            const x = Math.random() * 1200;
            boss.bullets.push({
                x: x,
                y: 0,
                vx: (Math.random() - 0.5) * 100,
                vy: 250 + Math.random() * 100,
                width: 12,
                height: 12,
                life: 5.0,
                color: '#FF8800'
            });
        }
    }

    bossUltimateRage(boss, player, dt) {
        // ALL patterns at once!
        this.bossFireballBarrage(boss, player, dt);

        if (boss.attackTimer % 1.5 < dt) {
            this.bossMeteorShower(boss, player, dt);
        }

        if (boss.attackTimer % 2.0 < dt) {
            this.bossLavaSummon(boss, player, dt);
        }

        // Erratic movement
        const dx = player.x - boss.x;
        boss.vx = (dx > 0 ? 1 : -1) * 160;

        if (boss.attackTimer % 1.0 < dt) {
            boss.vy = -280;
        }

        // Massive particle effects
        if (window.AAAParticles && boss.attackTimer % 0.15 < dt) {
            window.AAAParticles.createFire(boss.x + boss.width / 2, boss.y + boss.height, boss.width);
            window.AAAParticles.createRageAura(boss.x, boss.y, boss.width, boss.height);
        }
    }

    /**
     * ═══════════════════════════════════════════════════════════════════════
     * UTILITY FUNCTIONS
     * ═══════════════════════════════════════════════════════════════════════
     */

    shootBullet(enemy, dx, dy) {
        const distance = Math.sqrt(dx * dx + dy * dy);
        const speed = 200;

        enemy.bullets.push({
            x: enemy.x + enemy.width / 2,
            y: enemy.y + enemy.height / 2,
            vx: (dx / distance) * speed,
            vy: (dy / distance) * speed,
            width: 6,
            height: 6,
            life: 3.0,
            color: '#FFFF00'
        });

        // Visual effect
        if (window.AAAParticles) {
            window.AAAParticles.createImpactFlash(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, '#FFFF00');
        }
    }

    hasLineOfSight(enemy, player, platforms) {
        // Simple line of sight check
        // In a full implementation, would raycast against platforms
        return true; // For now, always true
    }

    checkNeedsJump(enemy, player) {
        // Check if there's an obstacle in front that needs jumping
        // Simplified - just jump sometimes when approaching player
        return Math.random() < 0.05;
    }

    adjustDifficulty() {
        // Adaptive difficulty based on player performance
        const performance = this.playerKills / (this.playerDeaths + 1);

        if (performance > 3) {
            this.difficultyLevel = Math.min(2.0, this.difficultyLevel + 0.1);
        } else if (performance < 1) {
            this.difficultyLevel = Math.max(0.5, this.difficultyLevel - 0.1);
        }
    }

    recordPlayerDeath() {
        this.playerDeaths++;
        this.adjustDifficulty();
    }

    recordEnemyKill() {
        this.playerKills++;
        this.adjustDifficulty();
    }
}

// Global instance
window.AdvancedAI = new AdvancedAI();

console.log('🤖 Advanced AI System loaded! Smart enemies ready.');
