/**
 * ═══════════════════════════════════════════════════════════════════════
 * AAA GRAPHICS ENGINE - GOD-LEVEL VISUAL SYSTEM
 * ═══════════════════════════════════════════════════════════════════════
 * Next-gen pixel graphics with smooth animations, dynamic lighting,
 * and professional-grade visual effects
 */

class AAAGraphicsEngine {
    constructor() {
        this.spriteCache = new Map();
        this.animationFrames = new Map();
        this.lightingLayer = null;
        this.glowEffects = [];
    }

    /**
     * ═══════════════════════════════════════════════════════════════════════
     * ADVANCED SPRITE SYSTEM - 16-BIT QUALITY
     * ═══════════════════════════════════════════════════════════════════════
     */

    // Create detailed player sprite with smooth animations
    createAdvancedPlayerSprite(color = '#FF4444', state = 'idle') {
        const key = `player_${color}_${state}`;
        if (this.spriteCache.has(key)) return this.spriteCache.get(key);

        const canvas = document.createElement('canvas');
        canvas.width = 32;
        canvas.height = 32;
        const ctx = canvas.getContext('2d');

        const mainColor = color;
        const darkColor = this.adjustBrightness(color, -30);
        const lightColor = this.adjustBrightness(color, 30);

        // Different sprite for each state
        switch (state) {
            case 'idle':
                this.drawIdleSprite(ctx, mainColor, darkColor, lightColor);
                break;
            case 'run1':
                this.drawRunSprite1(ctx, mainColor, darkColor, lightColor);
                break;
            case 'run2':
                this.drawRunSprite2(ctx, mainColor, darkColor, lightColor);
                break;
            case 'jump':
                this.drawJumpSprite(ctx, mainColor, darkColor, lightColor);
                break;
            case 'shoot':
                this.drawShootSprite(ctx, mainColor, darkColor, lightColor);
                break;
            case 'crouch':
                this.drawCrouchSprite(ctx, mainColor, darkColor, lightColor);
                break;
        }

        this.spriteCache.set(key, canvas);
        return canvas;
    }

    // Idle animation sprite
    drawIdleSprite(ctx, main, dark, light) {
        // Body
        ctx.fillStyle = main;
        ctx.fillRect(12, 14, 8, 12);

        // Shading
        ctx.fillStyle = dark;
        ctx.fillRect(18, 16, 2, 10);

        // Highlights
        ctx.fillStyle = light;
        ctx.fillRect(12, 14, 2, 4);

        // Head
        ctx.fillStyle = '#FFD4AA';
        ctx.fillRect(13, 8, 6, 6);

        // Eyes
        ctx.fillStyle = '#000';
        ctx.fillRect(14, 10, 1, 1);
        ctx.fillRect(17, 10, 1, 1);

        // Legs
        ctx.fillStyle = dark;
        ctx.fillRect(13, 26, 2, 6);
        ctx.fillRect(17, 26, 2, 6);

        // Arms
        ctx.fillRect(11, 16, 2, 6);
        ctx.fillRect(19, 16, 2, 6);
    }

    // Running sprite frame 1
    drawRunSprite1(ctx, main, dark, light) {
        // Similar to idle but with legs in running position
        ctx.fillStyle = main;
        ctx.fillRect(12, 14, 8, 12);

        ctx.fillStyle = dark;
        ctx.fillRect(18, 16, 2, 10);

        ctx.fillStyle = light;
        ctx.fillRect(12, 14, 2, 4);

        ctx.fillStyle = '#FFD4AA';
        ctx.fillRect(13, 8, 6, 6);

        ctx.fillStyle = '#000';
        ctx.fillRect(14, 10, 1, 1);
        ctx.fillRect(17, 10, 1, 1);

        // Legs - running position
        ctx.fillStyle = dark;
        ctx.fillRect(12, 26, 2, 6); // Left leg forward
        ctx.fillRect(18, 28, 2, 4); // Right leg back

        // Arms - pumping
        ctx.fillRect(10, 18, 2, 5);
        ctx.fillRect(20, 14, 2, 5);
    }

    // Running sprite frame 2
    drawRunSprite2(ctx, main, dark, light) {
        ctx.fillStyle = main;
        ctx.fillRect(12, 14, 8, 12);

        ctx.fillStyle = dark;
        ctx.fillRect(18, 16, 2, 10);

        ctx.fillStyle = light;
        ctx.fillRect(12, 14, 2, 4);

        ctx.fillStyle = '#FFD4AA';
        ctx.fillRect(13, 8, 6, 6);

        ctx.fillStyle = '#000';
        ctx.fillRect(14, 10, 1, 1);
        ctx.fillRect(17, 10, 1, 1);

        // Legs - opposite position
        ctx.fillStyle = dark;
        ctx.fillRect(18, 26, 2, 6); // Right leg forward
        ctx.fillRect(12, 28, 2, 4); // Left leg back

        // Arms - opposite pump
        ctx.fillRect(20, 18, 2, 5);
        ctx.fillRect(10, 14, 2, 5);
    }

    // Jump sprite
    drawJumpSprite(ctx, main, dark, light) {
        ctx.fillStyle = main;
        ctx.fillRect(12, 14, 8, 12);

        ctx.fillStyle = dark;
        ctx.fillRect(18, 16, 2, 10);

        ctx.fillStyle = light;
        ctx.fillRect(12, 14, 2, 4);

        ctx.fillStyle = '#FFD4AA';
        ctx.fillRect(13, 8, 6, 6);

        ctx.fillStyle = '#000';
        ctx.fillRect(14, 10, 1, 1);
        ctx.fillRect(17, 10, 1, 1);

        // Legs - tucked
        ctx.fillStyle = dark;
        ctx.fillRect(13, 26, 2, 4);
        ctx.fillRect(17, 26, 2, 4);

        // Arms - raised
        ctx.fillRect(10, 12, 2, 4);
        ctx.fillRect(20, 12, 2, 4);
    }

    // Shooting sprite
    drawShootSprite(ctx, main, dark, light) {
        this.drawIdleSprite(ctx, main, dark, light);

        // Extended arm with gun
        ctx.fillStyle = dark;
        ctx.fillRect(20, 16, 6, 2);

        // Muzzle flash
        ctx.fillStyle = '#FFFF00';
        ctx.fillRect(26, 15, 4, 4);
        ctx.fillRect(28, 14, 2, 6);
    }

    // Crouch sprite
    drawCrouchSprite(ctx, main, dark, light) {
        // Lower body position
        ctx.fillStyle = main;
        ctx.fillRect(12, 20, 8, 8);

        ctx.fillStyle = dark;
        ctx.fillRect(18, 22, 2, 6);

        ctx.fillStyle = light;
        ctx.fillRect(12, 20, 2, 3);

        // Head
        ctx.fillStyle = '#FFD4AA';
        ctx.fillRect(13, 14, 6, 6);

        ctx.fillStyle = '#000';
        ctx.fillRect(14, 16, 1, 1);
        ctx.fillRect(17, 16, 1, 1);

        // Legs - crouched
        ctx.fillStyle = dark;
        ctx.fillRect(13, 28, 2, 4);
        ctx.fillRect(17, 28, 2, 4);
    }

    /**
     * ═══════════════════════════════════════════════════════════════════════
     * ADVANCED ENEMY SPRITES - DETAILED AI ENEMIES
     * ═══════════════════════════════════════════════════════════════════════
     */

    createAdvancedEnemySprite(type, state = 'idle') {
        const key = `enemy_${type}_${state}`;
        if (this.spriteCache.has(key)) return this.spriteCache.get(key);

        const canvas = document.createElement('canvas');
        canvas.width = 32;
        canvas.height = 32;
        const ctx = canvas.getContext('2d');

        switch (type) {
            case 'grunt':
                this.drawGruntEnemy(ctx, state);
                break;
            case 'runner':
                this.drawRunnerEnemy(ctx, state);
                break;
            case 'shooter':
                this.drawShooterEnemy(ctx, state);
                break;
            case 'tank':
                this.drawTankEnemy(ctx, state);
                break;
            case 'boss':
                this.drawBossEnemy(ctx, state);
                break;
        }

        this.spriteCache.set(key, canvas);
        return canvas;
    }

    drawGruntEnemy(ctx, state) {
        // Basic enemy - green soldier
        ctx.fillStyle = '#22AA22';
        ctx.fillRect(12, 14, 8, 12);

        ctx.fillStyle = '#116611';
        ctx.fillRect(18, 16, 2, 10);

        // Head
        ctx.fillStyle = '#AA4444';
        ctx.fillRect(13, 8, 6, 6);

        // Evil eyes
        ctx.fillStyle = '#FF0000';
        ctx.fillRect(14, 10, 1, 1);
        ctx.fillRect(17, 10, 1, 1);

        // Legs
        ctx.fillStyle = '#116611';
        if (state === 'run') {
            ctx.fillRect(12, 26, 2, 6);
            ctx.fillRect(18, 28, 2, 4);
        } else {
            ctx.fillRect(13, 26, 2, 6);
            ctx.fillRect(17, 26, 2, 6);
        }
    }

    drawRunnerEnemy(ctx, state) {
        // Fast enemy - blue speedster
        ctx.fillStyle = '#2244FF';
        ctx.fillRect(12, 16, 8, 10);

        ctx.fillStyle = '#1122AA';
        ctx.fillRect(18, 17, 2, 8);

        // Head
        ctx.fillStyle = '#4488FF';
        ctx.fillRect(13, 10, 6, 6);

        // Speed lines
        if (state === 'run') {
            ctx.fillStyle = '#88AAFF';
            ctx.fillRect(6, 18, 4, 1);
            ctx.fillRect(4, 21, 6, 1);
        }

        // Legs - always moving
        ctx.fillStyle = '#1122AA';
        ctx.fillRect(11, 26, 2, 6);
        ctx.fillRect(19, 28, 2, 4);
    }

    drawShooterEnemy(ctx, state) {
        // Range enemy - purple sniper
        ctx.fillStyle = '#AA22AA';
        ctx.fillRect(12, 14, 8, 12);

        ctx.fillStyle = '#661166';
        ctx.fillRect(18, 16, 2, 10);

        // Head with scope
        ctx.fillStyle = '#DD44DD';
        ctx.fillRect(13, 8, 6, 6);

        // Scope eye
        ctx.fillStyle = '#00FF00';
        ctx.fillRect(16, 10, 2, 2);

        // Gun
        ctx.fillStyle = '#333';
        ctx.fillRect(20, 16, 8, 2);

        if (state === 'shoot') {
            ctx.fillStyle = '#FFAA00';
            ctx.fillRect(28, 15, 3, 4);
        }

        // Legs
        ctx.fillStyle = '#661166';
        ctx.fillRect(13, 26, 2, 6);
        ctx.fillRect(17, 26, 2, 6);
    }

    drawTankEnemy(ctx, state) {
        // Heavy enemy - big and tough
        ctx.fillStyle = '#AA6622';
        ctx.fillRect(10, 12, 12, 16);

        ctx.fillStyle = '#663311';
        ctx.fillRect(19, 14, 3, 14);

        // Big head
        ctx.fillStyle = '#CC8844';
        ctx.fillRect(11, 6, 10, 8);

        // Angry eyes
        ctx.fillStyle = '#FF0000';
        ctx.fillRect(13, 9, 2, 2);
        ctx.fillRect(17, 9, 2, 2);

        // Armor plating
        ctx.fillStyle = '#888';
        ctx.fillRect(11, 16, 10, 2);
        ctx.fillRect(11, 22, 10, 2);

        // Big legs
        ctx.fillStyle = '#663311';
        ctx.fillRect(11, 28, 3, 4);
        ctx.fillRect(18, 28, 3, 4);
    }

    drawBossEnemy(ctx, state) {
        // Massive boss sprite (will be scaled up)
        ctx.fillStyle = '#FF0044';
        ctx.fillRect(8, 6, 16, 22);

        ctx.fillStyle = '#AA0022';
        ctx.fillRect(20, 8, 4, 20);

        // Boss crown
        ctx.fillStyle = '#FFD700';
        ctx.fillRect(10, 2, 12, 4);
        ctx.fillRect(12, 0, 2, 2);
        ctx.fillRect(16, 0, 2, 2);
        ctx.fillRect(20, 0, 2, 2);

        // Evil face
        ctx.fillStyle = '#000';
        ctx.fillRect(12, 12, 3, 3);
        ctx.fillRect(17, 12, 3, 3);

        // Angry mouth
        ctx.fillStyle = '#FF0000';
        ctx.fillRect(12, 20, 8, 4);

        // Armor
        ctx.fillStyle = '#666';
        ctx.fillRect(8, 14, 16, 2);
        ctx.fillRect(8, 20, 16, 2);

        // Glow aura when enraged
        if (state === 'rage') {
            ctx.shadowBlur = 10;
            ctx.shadowColor = '#FF0044';
        }
    }

    /**
     * ═══════════════════════════════════════════════════════════════════════
     * DYNAMIC LIGHTING & GLOW EFFECTS
     * ═══════════════════════════════════════════════════════════════════════
     */

    createGlowEffect(x, y, radius, color, intensity = 1.0) {
        return {
            x, y, radius, color, intensity,
            life: 1.0,
            maxLife: 1.0
        };
    }

    updateGlowEffects(dt) {
        for (let i = this.glowEffects.length - 1; i >= 0; i--) {
            const glow = this.glowEffects[i];
            glow.life -= dt * 0.5;

            if (glow.life <= 0) {
                this.glowEffects.splice(i, 1);
            }
        }
    }

    drawGlowEffects(ctx) {
        ctx.save();

        for (const glow of this.glowEffects) {
            const alpha = (glow.life / glow.maxLife) * glow.intensity;

            const gradient = ctx.createRadialGradient(
                glow.x, glow.y, 0,
                glow.x, glow.y, glow.radius
            );

            gradient.addColorStop(0, this.hexToRgba(glow.color, alpha));
            gradient.addColorStop(0.5, this.hexToRgba(glow.color, alpha * 0.5));
            gradient.addColorStop(1, this.hexToRgba(glow.color, 0));

            ctx.fillStyle = gradient;
            ctx.fillRect(
                glow.x - glow.radius,
                glow.y - glow.radius,
                glow.radius * 2,
                glow.radius * 2
            );
        }

        ctx.restore();
    }

    addGlow(x, y, radius, color, intensity = 1.0) {
        this.glowEffects.push(this.createGlowEffect(x, y, radius, color, intensity));
    }

    /**
     * ═══════════════════════════════════════════════════════════════════════
     * SCREEN EFFECTS - SHAKE, SLOWMO, FLASH
     * ═══════════════════════════════════════════════════════════════════════
     */

    createScreenShake(intensity = 5, duration = 0.2) {
        return {
            intensity,
            duration,
            elapsed: 0,
            offsetX: 0,
            offsetY: 0
        };
    }

    updateScreenShake(shake, dt) {
        if (!shake) return null;

        shake.elapsed += dt;

        if (shake.elapsed >= shake.duration) {
            return null;
        }

        const progress = 1 - (shake.elapsed / shake.duration);
        const currentIntensity = shake.intensity * progress;

        shake.offsetX = (Math.random() - 0.5) * currentIntensity * 2;
        shake.offsetY = (Math.random() - 0.5) * currentIntensity * 2;

        return shake;
    }

    applyScreenShake(ctx, shake) {
        if (shake) {
            ctx.translate(shake.offsetX, shake.offsetY);
        }
    }

    /**
     * ═══════════════════════════════════════════════════════════════════════
     * UTILITY FUNCTIONS
     * ═══════════════════════════════════════════════════════════════════════
     */

    adjustBrightness(color, percent) {
        const num = parseInt(color.replace('#', ''), 16);
        const amt = Math.round(2.55 * percent);
        const R = (num >> 16) + amt;
        const G = (num >> 8 & 0x00FF) + amt;
        const B = (num & 0x0000FF) + amt;

        return '#' + (
            0x1000000 +
            (R < 255 ? (R < 1 ? 0 : R) : 255) * 0x10000 +
            (G < 255 ? (G < 1 ? 0 : G) : 255) * 0x100 +
            (B < 255 ? (B < 1 ? 0 : B) : 255)
        ).toString(16).slice(1);
    }

    hexToRgba(hex, alpha) {
        const num = parseInt(hex.replace('#', ''), 16);
        const r = (num >> 16);
        const g = (num >> 8 & 0x00FF);
        const b = (num & 0x0000FF);
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
}

/**
 * ═══════════════════════════════════════════════════════════════════════
 * ENHANCED PARTICLE SYSTEM - AAA EFFECTS
 * ═══════════════════════════════════════════════════════════════════════
 */

class AAAParticleSystem {
    constructor() {
        this.particles = [];
    }

    // Massive explosion with multiple particle types
    createMegaExplosion(x, y, color = '#FF8800', scale = 1.0) {
        const count = Math.floor(40 * scale);

        // Main explosion particles
        for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 * i) / count;
            const speed = 100 + Math.random() * 100;

            this.particles.push({
                x, y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: 0.5 + Math.random() * 0.5,
                maxLife: 1.0,
                size: 3 + Math.random() * 3,
                color,
                type: 'explosion',
                gravity: 200
            });
        }

        // Shockwave ring
        this.particles.push({
            x, y,
            vx: 0, vy: 0,
            life: 0.3,
            maxLife: 0.3,
            size: 10,
            maxSize: 100 * scale,
            color,
            type: 'shockwave',
            alpha: 1.0
        });

        // Smoke particles
        for (let i = 0; i < 10; i++) {
            this.particles.push({
                x, y,
                vx: (Math.random() - 0.5) * 50,
                vy: -50 - Math.random() * 50,
                life: 1.0 + Math.random() * 0.5,
                maxLife: 1.5,
                size: 5 + Math.random() * 5,
                color: '#444',
                type: 'smoke',
                gravity: -20
            });
        }
    }

    // Bullet trail with glow
    createGlowTrail(x, y, vx, vy, color = '#FFFF00') {
        for (let i = 0; i < 3; i++) {
            this.particles.push({
                x: x - vx * i * 0.01,
                y: y - vy * i * 0.01,
                vx: 0, vy: 0,
                life: 0.2 - i * 0.05,
                maxLife: 0.2,
                size: 4 - i,
                color,
                type: 'glow',
                alpha: 1.0
            });
        }
    }

    // Coin sparkle with rainbow effect
    createRainbowSparkle(x, y) {
        const colors = ['#FFD700', '#FFA500', '#FF69B4', '#00CED1', '#9370DB'];

        for (let i = 0; i < 12; i++) {
            const angle = (Math.PI * 2 * i) / 12;
            const speed = 50 + Math.random() * 50;

            this.particles.push({
                x, y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: 0.5,
                maxLife: 0.5,
                size: 2,
                color: colors[i % colors.length],
                type: 'sparkle',
                gravity: 0
            });
        }
    }

    // Fire particles
    createFire(x, y, width) {
        for (let i = 0; i < 5; i++) {
            const offsetX = (Math.random() - 0.5) * width;

            this.particles.push({
                x: x + offsetX,
                y,
                vx: (Math.random() - 0.5) * 20,
                vy: -80 - Math.random() * 40,
                life: 0.5 + Math.random() * 0.3,
                maxLife: 0.8,
                size: 4 + Math.random() * 4,
                color: Math.random() > 0.5 ? '#FF4400' : '#FFAA00',
                type: 'fire',
                gravity: -50
            });
        }
    }

    // Impact flash
    createImpactFlash(x, y, color = '#FFFFFF') {
        this.particles.push({
            x, y,
            vx: 0, vy: 0,
            life: 0.1,
            maxLife: 0.1,
            size: 20,
            color,
            type: 'flash',
            alpha: 1.0
        });
    }

    // Boss rage aura
    createRageAura(x, y, width, height) {
        const count = 8;
        for (let i = 0; i < count; i++) {
            const side = i % 4;
            let px, py, vx, vy;

            if (side === 0) { // Top
                px = x + Math.random() * width;
                py = y;
                vx = 0;
                vy = -50;
            } else if (side === 1) { // Right
                px = x + width;
                py = y + Math.random() * height;
                vx = 50;
                vy = 0;
            } else if (side === 2) { // Bottom
                px = x + Math.random() * width;
                py = y + height;
                vx = 0;
                vy = 50;
            } else { // Left
                px = x;
                py = y + Math.random() * height;
                vx = -50;
                vy = 0;
            }

            this.particles.push({
                x: px, y: py,
                vx, vy,
                life: 0.5,
                maxLife: 0.5,
                size: 3,
                color: '#FF0044',
                type: 'aura',
                alpha: 1.0,
                gravity: 0
            });
        }
    }

    update(dt) {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.life -= dt;

            if (p.life <= 0) {
                this.particles.splice(i, 1);
                continue;
            }

            // Update position
            p.x += p.vx * dt;
            p.y += p.vy * dt;

            // Apply gravity
            if (p.gravity !== undefined) {
                p.vy += p.gravity * dt;
            }

            // Type-specific updates
            if (p.type === 'shockwave') {
                const progress = 1 - (p.life / p.maxLife);
                p.size = p.maxSize * progress;
                p.alpha = 1 - progress;
            } else if (p.type === 'smoke') {
                p.size += dt * 5;
                p.alpha = p.life / p.maxLife;
            } else if (p.type === 'glow' || p.type === 'flash') {
                p.alpha = p.life / p.maxLife;
            }
        }
    }

    draw(ctx) {
        ctx.save();

        for (const p of this.particles) {
            ctx.globalAlpha = p.alpha !== undefined ? p.alpha : (p.life / p.maxLife);

            if (p.type === 'shockwave') {
                ctx.strokeStyle = p.color;
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.stroke();
            } else if (p.type === 'flash') {
                ctx.fillStyle = p.color;
                ctx.shadowBlur = 20;
                ctx.shadowColor = p.color;
                ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
                ctx.shadowBlur = 0;
            } else if (p.type === 'glow') {
                const gradient = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size);
                gradient.addColorStop(0, p.color);
                gradient.addColorStop(1, p.color + '00');
                ctx.fillStyle = gradient;
                ctx.fillRect(p.x - p.size, p.y - p.size, p.size * 2, p.size * 2);
            } else {
                ctx.fillStyle = p.color;
                ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
            }
        }

        ctx.restore();
    }
}

// Global instances
window.AAAGraphics = new AAAGraphicsEngine();
window.AAAParticles = new AAAParticleSystem();

console.log('🎨 AAA Graphics Engine loaded! Next-gen visuals active.');
