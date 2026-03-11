/**
 * SPRITE ENGINE - AAA CHARACTER RENDERING SYSTEM
 * Pixel-art character sprites with smooth animations
 */

class SpriteEngine {
    constructor() {
        this.cache = new Map();
    }

    // Generate pixel-art player sprite
    createPlayerSprite(color = '#FF0000') {
        const canvas = document.createElement('canvas');
        canvas.width = 32;
        canvas.height = 32;
        const ctx = canvas.getContext('2d');

        // Player design (Mario-style)
        const pixels = [
            '00000111111000000',
            '00011111111110000',
            '00111222222111000',
            '01112222222211100',
            '01122222222221100',
            '01122211122221100',
            '01122211122221100',
            '01122222222221100',
            '00112222222211000',
            '00001111111100000',
            '00011111111110000',
            '00111111111111000',
            '01111111111111100',
            '01111100001111100',
            '01111000000111100',
            '00111000000011000'
        ];

        pixels.forEach((row, y) => {
            for (let x = 0; x < row.length; x++) {
                const pixel = row[x];
                if (pixel === '1') ctx.fillStyle = color;
                else if (pixel === '2') ctx.fillStyle = this.darken(color, 20);
                else continue;

                ctx.fillRect(x * 2, y * 2, 2, 2);
            }
        });

        return canvas;
    }

    // Generate enemy sprites
    createEnemySprite(type = 'basic') {
        const canvas = document.createElement('canvas');
        canvas.width = 28;
        canvas.height = 28;
        const ctx = canvas.getContext('2d');

        if (type === 'basic') {
            // Goomba-style enemy
            const pixels = [
                '00011111110000',
                '00111111111000',
                '01111221111100',
                '11112221211111',
                '11122222221111',
                '11122222221111',
                '11111111111111',
                '01111111111100',
                '00111111111000',
                '00011111110000',
                '00111000111000',
                '01111001111100',
                '01110000111100'
            ];

            pixels.forEach((row, y) => {
                for (let x = 0; x < row.length; x++) {
                    if (row[x] === '1') ctx.fillStyle = '#8B4513';
                    else if (row[x] === '2') ctx.fillStyle = '#FFF';
                    else continue;
                    ctx.fillRect(x * 2, y * 2, 2, 2);
                }
            });
        } else if (type === 'soldier') {
            // Military enemy
            ctx.fillStyle = '#2F4F2F';
            ctx.fillRect(8, 4, 12, 8); // Head
            ctx.fillStyle = '#3CB371';
            ctx.fillRect(6, 12, 16, 12); // Body
            ctx.fillStyle = '#1C1C1C';
            ctx.fillRect(8, 24, 4, 4); // Left leg
            ctx.fillRect(16, 24, 4, 4); // Right leg
            ctx.fillStyle = '#CD853F';
            ctx.fillRect(10, 7, 2, 2); // Eyes
            ctx.fillRect(16, 7, 2, 2);
        } else if (type === 'tank') {
            // Heavy tank enemy
            ctx.fillStyle = '#696969';
            ctx.fillRect(2, 8, 24, 16); // Body
            ctx.fillStyle = '#4B4B4B';
            ctx.fillRect(8, 4, 12, 8); // Turret
            ctx.fillStyle = '#FF0000';
            ctx.fillRect(2, 24, 4, 4); // Track
            ctx.fillRect(22, 24, 4, 4);
        }

        return canvas;
    }

    // Generate coin sprite
    createCoinSprite() {
        const canvas = document.createElement('canvas');
        canvas.width = 20;
        canvas.height = 20;
        const ctx = canvas.getContext('2d');

        // Rotating coin animation
        ctx.fillStyle = '#FFD700';
        ctx.beginPath();
        ctx.arc(10, 10, 8, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FFA500';
        ctx.beginPath();
        ctx.arc(10, 10, 6, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FFD700';
        ctx.font = 'bold 12px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('$', 10, 10);

        return canvas;
    }

    // Generate boss sprite
    createBossSprite() {
        const canvas = document.createElement('canvas');
        canvas.width = 120;
        canvas.height = 180;
        const ctx = canvas.getContext('2d');

        // Menacing boss design
        ctx.fillStyle = '#8B0000';
        ctx.fillRect(20, 40, 80, 100); // Body

        ctx.fillStyle = '#000';
        ctx.fillRect(30, 20, 60, 40); // Head

        ctx.fillStyle = '#FF0000';
        ctx.fillRect(35, 30, 15, 15); // Left eye
        ctx.fillRect(70, 30, 15, 15); // Right eye

        // Arms
        ctx.fillStyle = '#6B0000';
        ctx.fillRect(0, 50, 20, 60);
        ctx.fillRect(100, 50, 20, 60);

        // Legs
        ctx.fillRect(30, 140, 25, 40);
        ctx.fillRect(65, 140, 25, 40);

        // Armor details
        ctx.strokeStyle = '#FFD700';
        ctx.lineWidth = 3;
        ctx.strokeRect(25, 45, 70, 90);

        return canvas;
    }

    // Animation frames for player
    createPlayerAnimations() {
        return {
            idle: [this.createPlayerSprite('#FF0000')],
            run: this.createRunAnimation('#FF0000'),
            jump: [this.createJumpSprite('#FF0000')],
            shoot: [this.createShootSprite('#FF0000')],
            damage: [this.createDamageSprite('#FF0000')]
        };
    }

    createRunAnimation(color) {
        const frames = [];
        for (let i = 0; i < 4; i++) {
            const canvas = this.createPlayerSprite(color);
            const ctx = canvas.getContext('2d');

            // Add running effect (slight tilt)
            const temp = document.createElement('canvas');
            temp.width = canvas.width;
            temp.height = canvas.height;
            const tempCtx = temp.getContext('2d');

            tempCtx.save();
            tempCtx.translate(16, 16);
            tempCtx.rotate((i % 2 === 0 ? 5 : -5) * Math.PI / 180);
            tempCtx.translate(-16, -16);
            tempCtx.drawImage(canvas, 0, 0);
            tempCtx.restore();

            frames.push(temp);
        }
        return frames;
    }

    createJumpSprite(color) {
        return this.createPlayerSprite(color); // Can enhance with jump pose
    }

    createShootSprite(color) {
        const canvas = this.createPlayerSprite(color);
        const ctx = canvas.getContext('2d');

        // Add muzzle flash
        ctx.fillStyle = '#FFFF00';
        ctx.fillRect(28, 14, 6, 4);

        return canvas;
    }

    createDamageSprite(color) {
        return this.createPlayerSprite('#FFFFFF'); // Flash white on damage
    }

    // Utility: Darken color
    darken(color, percent) {
        const num = parseInt(color.replace('#', ''), 16);
        const amt = Math.round(2.55 * percent);
        const R = (num >> 16) - amt;
        const G = (num >> 8 & 0x00FF) - amt;
        const B = (num & 0x0000FF) - amt;
        return '#' + (0x1000000 + (R < 255 ? R < 1 ? 0 : R : 255) * 0x10000 +
            (G < 255 ? G < 1 ? 0 : G : 255) * 0x100 +
            (B < 255 ? B < 1 ? 0 : B : 255))
            .toString(16).slice(1);
    }
}

/**
 * PARTICLE SYSTEM - AAA Visual Effects
 */
class ParticleSystem {
    constructor() {
        this.particles = [];
    }

    // Explosion particles
    createExplosion(x, y, color = '#FF8800', count = 20) {
        for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 / count) * i;
            const speed = 100 + Math.random() * 100;

            this.particles.push({
                x, y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: 1.0,
                decay: 0.02,
                color,
                size: 3 + Math.random() * 3
            });
        }
    }

    // Bullet trail
    createTrail(x, y, vx, vy, color = '#FFFF00') {
        this.particles.push({
            x, y,
            vx: vx * 0.1,
            vy: vy * 0.1,
            life: 0.5,
            decay: 0.05,
            color,
            size: 2
        });
    }

    // Coin sparkle
    createSparkle(x, y) {
        for (let i = 0; i < 5; i++) {
            this.particles.push({
                x: x + (Math.random() - 0.5) * 10,
                y: y + (Math.random() - 0.5) * 10,
                vx: (Math.random() - 0.5) * 50,
                vy: -50 - Math.random() * 50,
                life: 1.0,
                decay: 0.03,
                color: '#FFD700',
                size: 3
            });
        }
    }

    // Boss rage particles
    createRageAura(x, y, width, height) {
        const count = 5;
        for (let i = 0; i < count; i++) {
            this.particles.push({
                x: x + Math.random() * width,
                y: y + Math.random() * height,
                vx: (Math.random() - 0.5) * 30,
                vy: -20 - Math.random() * 20,
                life: 1.0,
                decay: 0.02,
                color: '#FF0000',
                size: 4
            });
        }
    }

    update(dt) {
        this.particles = this.particles.filter(p => {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += 300 * dt; // Gravity
            p.life -= p.decay;
            return p.life > 0;
        });
    }

    draw(ctx) {
        this.particles.forEach(p => {
            ctx.globalAlpha = p.life;
            ctx.fillStyle = p.color;
            ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        });
        ctx.globalAlpha = 1;
    }
}

/**
 * DIFFICULTY MANAGER - Adaptive AI System
 */
class DifficultyManager {
    constructor() {
        this.playerSkillLevel = 0;
        this.recentDeaths = [];
        this.recentKills = [];
        this.difficultyMultiplier = 1.0;
    }

    recordDeath() {
        this.recentDeaths.push(Date.now());
        // Keep only last 5 deaths
        if (this.recentDeaths.length > 5) this.recentDeaths.shift();

        // If died 3+ times in last 60 seconds, reduce difficulty
        const recent = this.recentDeaths.filter(t => Date.now() - t < 60000);
        if (recent.length >= 3) {
            this.difficultyMultiplier = Math.max(0.7, this.difficultyMultiplier - 0.1);
            console.log('📉 Difficulty reduced to:', this.difficultyMultiplier);
        }
    }

    recordKill() {
        this.recentKills.push(Date.now());
        if (this.recentKills.length > 10) this.recentKills.shift();

        // If 5+ kills in last 30 seconds, increase difficulty
        const recent = this.recentKills.filter(t => Date.now() - t < 30000);
        if (recent.length >= 5) {
            this.difficultyMultiplier = Math.min(1.5, this.difficultyMultiplier + 0.05);
            console.log('📈 Difficulty increased to:', this.difficultyMultiplier);
        }
    }

    getEnemySpeed(baseSpeed) {
        return baseSpeed * this.difficultyMultiplier;
    }

    getEnemyHealth(baseHealth) {
        return Math.floor(baseHealth * this.difficultyMultiplier);
    }

    getSpawnRate(baseRate) {
        return baseRate / this.difficultyMultiplier;
    }
}

/**
 * ENHANCED PHYSICS ENGINE
 */
class PhysicsEngine {
    static applyFriction(velocity, friction, dt) {
        const speed = Math.abs(velocity);
        const sign = Math.sign(velocity);
        const newSpeed = Math.max(0, speed - friction * dt);
        return sign * newSpeed;
    }

    static smoothDamp(current, target, velocity, smoothTime, dt) {
        const omega = 2 / smoothTime;
        const x = omega * dt;
        const exp = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
        const change = current - target;
        const temp = (velocity + omega * change) * dt;
        const newVelocity = (velocity - omega * temp) * exp;
        const newValue = target + (change + temp) * exp;

        return { value: newValue, velocity: newVelocity };
    }

    static checkAABB(a, b) {
        return a.x < b.x + b.w &&
            a.x + a.w > b.x &&
            a.y < b.y + b.h &&
            a.y + a.h > b.y;
    }

    static resolveCollision(obj, platform) {
        const overlapX = Math.min(
            obj.x + obj.w - platform.x,
            platform.x + platform.w - obj.x
        );
        const overlapY = Math.min(
            obj.y + obj.h - platform.y,
            platform.y + platform.h - obj.y
        );

        if (overlapX < overlapY) {
            // Horizontal collision
            if (obj.x < platform.x) obj.x = platform.x - obj.w;
            else obj.x = platform.x + platform.w;
            obj.vx = 0;
        } else {
            // Vertical collision
            if (obj.y < platform.y) {
                obj.y = platform.y - obj.h;
                obj.vy = 0;
                obj.grounded = true;
            } else {
                obj.y = platform.y + platform.h;
                obj.vy = 0;
            }
        }
    }
}

// Initialize global systems
window.SpriteSystem = new SpriteEngine();
window.Particles = new ParticleSystem();
window.DifficultyAI = new DifficultyManager();

console.log('🎮 AAA Sprite & Effects System loaded!');
