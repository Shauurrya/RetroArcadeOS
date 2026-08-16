/** PIXEL SPRITE RENDERER - Modern Retro Pixel Art Characters */
const Sprites = {
    cache: {},
    draw(ctx, name, x, y, w, h, flip, frame) {
        const fn = this[name];
        if (!fn) { ctx.fillStyle = '#F00'; ctx.fillRect(x, y, w, h); return; }
        ctx.save();
        if (flip) { ctx.translate(x + w, y); ctx.scale(-1, 1); } else { ctx.translate(x, y); }
        ctx.scale(w / 16, h / 16);
        fn(ctx, frame || 0);
        ctx.restore();
    },

    // ═══════════ PLAYER HERO ═══════════
    hero(ctx, frame) {
        // Hair
        ctx.fillStyle = '#8B4513';
        ctx.fillRect(4, 0, 8, 3);
        ctx.fillRect(3, 1, 10, 2);
        // Face
        ctx.fillStyle = '#FFCEAA';
        ctx.fillRect(4, 3, 8, 4);
        ctx.fillRect(3, 4, 10, 2);
        // Eyes
        ctx.fillStyle = '#000';
        ctx.fillRect(5, 4, 2, 2);
        ctx.fillRect(9, 4, 2, 2);
        // Eye shine
        ctx.fillStyle = '#FFF';
        ctx.fillRect(5, 4, 1, 1);
        ctx.fillRect(9, 4, 1, 1);
        // Body/Shirt
        ctx.fillStyle = '#F83800';
        ctx.fillRect(3, 7, 10, 4);
        ctx.fillRect(5, 7, 6, 5);
        // Belt
        ctx.fillStyle = '#8B4513';
        ctx.fillRect(4, 11, 8, 1);
        // Pants
        ctx.fillStyle = '#0058F8';
        ctx.fillRect(4, 12, 3, 3);
        ctx.fillRect(9, 12, 3, 3);
        // Boots
        ctx.fillStyle = '#4A2800';
        ctx.fillRect(3, 14, 4, 2);
        ctx.fillRect(9, 14, 4, 2);
        // Arms
        ctx.fillStyle = '#FFCEAA';
        ctx.fillRect(1, 8, 2, 3);
        ctx.fillRect(13, 8, 2, 3);
        // Run animation
        if (frame === 1) {
            ctx.fillStyle = '#0058F8';
            ctx.fillRect(3, 12, 4, 2); ctx.fillRect(10, 13, 3, 2);
            ctx.fillStyle = '#4A2800';
            ctx.fillRect(2, 14, 4, 2); ctx.fillRect(10, 15, 4, 1);
        }
    },

    hero2(ctx, frame) {
        // P2 - Green version
        ctx.fillStyle = '#2E8B57';
        ctx.fillRect(4, 0, 8, 3); ctx.fillRect(3, 1, 10, 2);
        ctx.fillStyle = '#FFCEAA';
        ctx.fillRect(4, 3, 8, 4); ctx.fillRect(3, 4, 10, 2);
        ctx.fillStyle = '#000';
        ctx.fillRect(5, 4, 2, 2); ctx.fillRect(9, 4, 2, 2);
        ctx.fillStyle = '#FFF';
        ctx.fillRect(5, 4, 1, 1); ctx.fillRect(9, 4, 1, 1);
        ctx.fillStyle = '#00B800';
        ctx.fillRect(3, 7, 10, 4); ctx.fillRect(5, 7, 6, 5);
        ctx.fillStyle = '#8B4513';
        ctx.fillRect(4, 11, 8, 1);
        ctx.fillStyle = '#333';
        ctx.fillRect(4, 12, 3, 3); ctx.fillRect(9, 12, 3, 3);
        ctx.fillStyle = '#4A2800';
        ctx.fillRect(3, 14, 4, 2); ctx.fillRect(9, 14, 4, 2);
        ctx.fillStyle = '#FFCEAA';
        ctx.fillRect(1, 8, 2, 3); ctx.fillRect(13, 8, 2, 3);
    },

    // ═══════════ SOLDIER HERO (Shooter) ═══════════
    soldier(ctx, frame) {
        // Helmet
        ctx.fillStyle = '#2F4F2F';
        ctx.fillRect(3, 0, 10, 3);
        ctx.fillRect(2, 1, 12, 2);
        // Face
        ctx.fillStyle = '#FFCEAA';
        ctx.fillRect(4, 3, 8, 3);
        // Eyes  
        ctx.fillStyle = '#000';
        ctx.fillRect(5, 4, 2, 1); ctx.fillRect(9, 4, 2, 1);
        // Body armor
        ctx.fillStyle = '#2F4F2F';
        ctx.fillRect(3, 6, 10, 5);
        // Vest detail
        ctx.fillStyle = '#3A5F3A';
        ctx.fillRect(5, 7, 6, 3);
        // Belt + ammo
        ctx.fillStyle = '#8B7355';
        ctx.fillRect(3, 11, 10, 1);
        ctx.fillStyle = '#DAA520';
        ctx.fillRect(4, 11, 2, 1); ctx.fillRect(7, 11, 2, 1); ctx.fillRect(10, 11, 2, 1);
        // Pants
        ctx.fillStyle = '#2F4F2F';
        ctx.fillRect(4, 12, 3, 3); ctx.fillRect(9, 12, 3, 3);
        // Boots
        ctx.fillStyle = '#1a1a1a';
        ctx.fillRect(3, 14, 4, 2); ctx.fillRect(9, 14, 4, 2);
        // Gun arm
        ctx.fillStyle = '#FFCEAA';
        ctx.fillRect(13, 7, 2, 2);
        ctx.fillStyle = '#555';
        ctx.fillRect(14, 6, 2, 3);
    },

    // ═══════════ ENEMIES ═══════════
    goomba(ctx, frame) {
        ctx.fillStyle = '#8B4513';
        ctx.fillRect(2, 0, 12, 6);
        ctx.fillRect(1, 2, 14, 4);
        ctx.fillRect(0, 4, 16, 3);
        ctx.fillStyle = '#F5DEB3';
        ctx.fillRect(2, 7, 12, 5);
        ctx.fillStyle = '#000';
        ctx.fillRect(3, 3, 3, 3); ctx.fillRect(10, 3, 3, 3);
        ctx.fillStyle = '#FFF';
        ctx.fillRect(4, 3, 2, 2); ctx.fillRect(10, 3, 2, 2);
        // Frown
        ctx.fillStyle = '#000';
        ctx.fillRect(5, 8, 6, 1); ctx.fillRect(4, 7, 1, 1); ctx.fillRect(11, 7, 1, 1);
        // Feet
        ctx.fillStyle = '#1a1a1a';
        ctx.fillRect(1, 12, 5, 4); ctx.fillRect(10, 12, 5, 4);
        if (frame === 1) { ctx.fillRect(0, 12, 5, 4); ctx.fillRect(11, 12, 5, 4); }
    },

    enemySoldier(ctx, frame) {
        ctx.fillStyle = '#8B0000';
        ctx.fillRect(4, 0, 8, 3); ctx.fillRect(3, 1, 10, 2);
        ctx.fillStyle = '#DEB887';
        ctx.fillRect(4, 3, 8, 3);
        ctx.fillStyle = '#000';
        ctx.fillRect(5, 4, 2, 1); ctx.fillRect(9, 4, 2, 1);
        ctx.fillStyle = '#8B0000';
        ctx.fillRect(3, 6, 10, 5);
        ctx.fillStyle = '#333';
        ctx.fillRect(4, 11, 3, 4); ctx.fillRect(9, 11, 3, 4);
        ctx.fillStyle = '#1a1a1a';
        ctx.fillRect(3, 14, 4, 2); ctx.fillRect(9, 14, 4, 2);
        ctx.fillStyle = '#555';
        ctx.fillRect(13, 7, 3, 2);
    },

    robot(ctx, frame) {
        ctx.fillStyle = '#708090';
        ctx.fillRect(3, 0, 10, 4);
        ctx.fillStyle = '#FF0000';
        ctx.fillRect(4, 1, 3, 2); ctx.fillRect(9, 1, 3, 2);
        ctx.fillStyle = '#556B7F';
        ctx.fillRect(2, 4, 12, 6);
        ctx.fillStyle = '#FF4500';
        ctx.fillRect(5, 5, 6, 2);
        ctx.fillStyle = '#708090';
        ctx.fillRect(0, 5, 2, 4); ctx.fillRect(14, 5, 2, 4);
        ctx.fillRect(4, 10, 3, 4); ctx.fillRect(9, 10, 3, 4);
        ctx.fillStyle = '#FFD700';
        ctx.fillRect(6, 7, 4, 1);
    },

    monster(ctx, frame) {
        ctx.fillStyle = '#9000F0';
        ctx.fillRect(2, 0, 4, 3); ctx.fillRect(10, 0, 4, 3);
        ctx.fillRect(1, 2, 14, 8);
        ctx.fillRect(0, 4, 16, 5);
        ctx.fillStyle = '#FFF';
        ctx.fillRect(2, 4, 4, 4); ctx.fillRect(10, 4, 4, 4);
        ctx.fillStyle = '#000';
        ctx.fillRect(4, 5, 2, 3); ctx.fillRect(10, 5, 2, 3);
        ctx.fillStyle = '#FF0000';
        ctx.fillRect(3, 9, 2, 2); ctx.fillRect(6, 10, 1, 1); ctx.fillRect(9, 10, 1, 1); ctx.fillRect(11, 9, 2, 2);
        ctx.fillStyle = '#7000C0';
        ctx.fillRect(3, 10, 4, 4); ctx.fillRect(9, 10, 4, 4);
    },

    boss(ctx, frame) {
        ctx.fillStyle = '#B22222';
        ctx.fillRect(1, 0, 14, 4); ctx.fillRect(0, 2, 16, 10);
        ctx.fillStyle = '#FFD700';
        ctx.fillRect(2, 1, 3, 2); ctx.fillRect(11, 1, 3, 2);
        ctx.fillStyle = '#FFF';
        ctx.fillRect(3, 4, 4, 3); ctx.fillRect(9, 4, 4, 3);
        ctx.fillStyle = '#000';
        ctx.fillRect(5, 5, 2, 2); ctx.fillRect(9, 5, 2, 2);
        ctx.fillStyle = '#FF0000';
        ctx.fillRect(4, 9, 8, 2);
        ctx.fillStyle = '#FFF';
        ctx.fillRect(5, 9, 1, 1); ctx.fillRect(7, 9, 1, 1); ctx.fillRect(9, 9, 1, 1);
        ctx.fillStyle = '#8B0000';
        ctx.fillRect(2, 12, 5, 4); ctx.fillRect(9, 12, 5, 4);
    },

    // ═══════════ OBJECTS ═══════════
    coin(ctx, frame) {
        ctx.fillStyle = '#FFD700';
        ctx.fillRect(4, 1, 8, 14);
        ctx.fillRect(2, 3, 12, 10);
        ctx.fillRect(1, 5, 14, 6);
        ctx.fillStyle = '#FFF8C6';
        ctx.fillRect(5, 3, 3, 2);
        ctx.fillStyle = '#DAA520';
        ctx.fillRect(7, 5, 4, 6);
        // $ symbol
        ctx.fillStyle = '#B8860B';
        ctx.fillRect(6, 4, 4, 1); ctx.fillRect(5, 5, 2, 1);
        ctx.fillRect(6, 7, 4, 1); ctx.fillRect(9, 8, 2, 1);
        ctx.fillRect(6, 10, 4, 1); ctx.fillRect(7, 3, 2, 9);
    },

    pipe(ctx) {
        ctx.fillStyle = '#00B800';
        ctx.fillRect(0, 0, 16, 16);
        ctx.fillStyle = '#00D800';
        ctx.fillRect(1, 0, 4, 16);
        ctx.fillStyle = '#008800';
        ctx.fillRect(12, 0, 3, 16);
        ctx.fillStyle = '#005500';
        ctx.fillRect(15, 0, 1, 16);
        ctx.fillStyle = '#00FF00';
        ctx.fillRect(0, 0, 16, 3);
        ctx.fillStyle = '#00B800';
        ctx.fillRect(1, 1, 14, 1);
    },

    brick(ctx) {
        ctx.fillStyle = '#C06030';
        ctx.fillRect(0, 0, 16, 16);
        ctx.fillStyle = '#905020';
        ctx.fillRect(0, 0, 16, 1); ctx.fillRect(0, 7, 16, 1);
        ctx.fillRect(7, 0, 1, 8); ctx.fillRect(3, 8, 1, 8);
        ctx.fillRect(11, 8, 1, 8); ctx.fillRect(0, 15, 16, 1);
        ctx.fillStyle = '#D88050';
        ctx.fillRect(1, 1, 5, 2); ctx.fillRect(9, 1, 6, 2);
    },

    qbox(ctx, frame) {
        ctx.fillStyle = '#FFA044';
        ctx.fillRect(0, 0, 16, 16);
        ctx.fillStyle = '#FFD700';
        ctx.fillRect(1, 1, 14, 14);
        ctx.fillStyle = '#FFA044';
        ctx.fillRect(2, 2, 12, 12);
        ctx.fillStyle = '#FFF';
        ctx.fillRect(5, 4, 2, 3); ctx.fillRect(7, 6, 2, 1);
        ctx.fillRect(7, 4, 2, 1); ctx.fillRect(9, 4, 2, 3);
        ctx.fillRect(6, 8, 4, 2); ctx.fillRect(7, 10, 2, 2);
    },

    // ═══════════ VEHICLES & MISC ═══════════
    car(ctx, color) {
        ctx.fillStyle = color || '#F00';
        ctx.fillRect(2, 3, 12, 8);
        ctx.fillRect(4, 0, 8, 4);
        ctx.fillStyle = '#88CCFF';
        ctx.fillRect(5, 1, 6, 2);
        ctx.fillStyle = '#000';
        ctx.fillRect(1, 11, 4, 4); ctx.fillRect(11, 11, 4, 4);
        ctx.fillStyle = '#333';
        ctx.fillRect(2, 12, 2, 2); ctx.fillRect(12, 12, 2, 2);
        ctx.fillStyle = '#FFD700';
        ctx.fillRect(3, 4, 2, 1); ctx.fillRect(11, 4, 2, 1);
        ctx.fillStyle = '#F00';
        ctx.fillRect(4, 10, 2, 1); ctx.fillRect(10, 10, 2, 1);
    },

    bird(ctx, frame) {
        ctx.fillStyle = '#FFD700';
        ctx.fillRect(4, 4, 8, 6);
        ctx.fillRect(3, 5, 10, 4);
        ctx.fillStyle = '#FFF';
        ctx.fillRect(8, 5, 3, 2);
        ctx.fillStyle = '#000';
        ctx.fillRect(9, 5, 2, 1);
        ctx.fillStyle = '#FF8C00';
        ctx.fillRect(12, 6, 3, 2);
        // Wings
        ctx.fillStyle = '#FFD700';
        if (frame % 2 === 0) { ctx.fillRect(2, 2, 6, 3); }
        else { ctx.fillRect(2, 7, 6, 3); }
    },

    invader(ctx, frame) {
        ctx.fillStyle = '#39FF14';
        ctx.fillRect(3, 0, 2, 2); ctx.fillRect(11, 0, 2, 2);
        ctx.fillRect(1, 2, 14, 3);
        ctx.fillRect(0, 4, 16, 4);
        ctx.fillRect(2, 8, 12, 2);
        ctx.fillRect(1, 10, 3, 2); ctx.fillRect(12, 10, 3, 2);
        // Eyes
        ctx.fillStyle = '#000';
        ctx.fillRect(4, 5, 3, 2); ctx.fillRect(9, 5, 3, 2);
        if (frame % 2 === 0) {
            ctx.fillStyle = '#39FF14';
            ctx.fillRect(0, 10, 3, 3); ctx.fillRect(13, 10, 3, 3);
        }
    },

    snake_head(ctx) {
        ctx.fillStyle = '#39FF14';
        ctx.fillRect(0, 0, 16, 16);
        ctx.fillStyle = '#2BCC0E';
        ctx.fillRect(1, 1, 14, 14);
        ctx.fillStyle = '#FFF';
        ctx.fillRect(3, 3, 4, 4); ctx.fillRect(9, 3, 4, 4);
        ctx.fillStyle = '#000';
        ctx.fillRect(5, 4, 2, 3); ctx.fillRect(10, 4, 2, 3);
        ctx.fillStyle = '#F00';
        ctx.fillRect(6, 12, 4, 3);
    },

    food(ctx) {
        ctx.fillStyle = '#FF0000';
        ctx.fillRect(4, 2, 8, 10);
        ctx.fillRect(2, 4, 12, 6);
        ctx.fillStyle = '#FF4444';
        ctx.fillRect(5, 3, 3, 2);
        ctx.fillStyle = '#00AA00';
        ctx.fillRect(7, 0, 2, 3);
        ctx.fillStyle = '#008800';
        ctx.fillRect(6, 0, 1, 2);
    },

    runner(ctx, frame) {
        ctx.fillStyle = '#00BFFF';
        ctx.fillRect(4, 0, 8, 3); ctx.fillRect(3, 1, 10, 2);
        ctx.fillStyle = '#FFCEAA';
        ctx.fillRect(4, 3, 8, 3);
        ctx.fillStyle = '#000';
        ctx.fillRect(5, 4, 2, 1); ctx.fillRect(9, 4, 2, 1);
        ctx.fillStyle = '#00BFFF';
        ctx.fillRect(3, 6, 10, 5);
        ctx.fillStyle = '#FFF';
        ctx.fillRect(5, 7, 6, 3);
        ctx.fillStyle = '#1a1a1a';
        ctx.fillRect(4, 11, 3, 4); ctx.fillRect(9, 11, 3, 4);
        ctx.fillStyle = '#FF4500';
        ctx.fillRect(3, 14, 4, 2); ctx.fillRect(9, 14, 4, 2);
    },

    obstacle(ctx) {
        ctx.fillStyle = '#8B0000';
        ctx.fillRect(2, 0, 12, 16);
        ctx.fillRect(0, 2, 16, 12);
        ctx.fillStyle = '#FF4444';
        ctx.fillRect(4, 2, 2, 4); ctx.fillRect(10, 2, 2, 4);
        ctx.fillRect(7, 8, 2, 4);
        ctx.fillStyle = '#FF6666';
        ctx.fillRect(5, 3, 1, 2);
    },

    // Tetris block styles
    tetBlock(ctx, type) {
        const colors = ['#00F0FF', '#FF10F0', '#39FF14', '#FFD700', '#FF4444', '#0088FF', '#FF8800'];
        const c = colors[type % 7];
        ctx.fillStyle = c;
        ctx.fillRect(0, 0, 16, 16);
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        ctx.fillRect(0, 0, 16, 3); ctx.fillRect(0, 0, 3, 16);
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fillRect(13, 0, 3, 16); ctx.fillRect(0, 13, 16, 3);
        ctx.fillStyle = 'rgba(255,255,255,0.15)';
        ctx.fillRect(3, 3, 5, 5);
    },

    pongPaddle(ctx) {
        ctx.fillStyle = '#FFF';
        ctx.fillRect(0, 0, 16, 16);
        ctx.fillStyle = 'rgba(0,240,255,0.5)';
        ctx.fillRect(2, 0, 12, 16);
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        ctx.fillRect(0, 0, 16, 2);
    }
};

// ═══════════ PARTICLE SYSTEM ═══════════
class FX {
    constructor() { this.particles = []; }
    spawn(x, y, color, count, spread, life, size) {
        for (let i = 0; i < (count || 10); i++) {
            this.particles.push({
                x, y,
                vx: (Math.random() - 0.5) * (spread || 200),
                vy: (Math.random() - 0.5) * (spread || 200) - 50,
                life: (life || 0.5) + Math.random() * 0.3,
                maxLife: (life || 0.5) + 0.3,
                color: color || '#FFF',
                size: (size || 3) + Math.random() * 2
            });
        }
    }
    update(dt) {
        this.particles.forEach(p => {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += 400 * dt;
            p.life -= dt;
        });
        this.particles = this.particles.filter(p => p.life > 0);
    }
    draw(ctx, offX, offY) {
        this.particles.forEach(p => {
            ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
            ctx.fillStyle = p.color;
            const s = p.size * (p.life / p.maxLife);
            ctx.fillRect(p.x - (offX || 0), p.y - (offY || 0), s, s);
        });
        ctx.globalAlpha = 1;
    }
}

window.Sprites = Sprites;
window.FX = FX;
console.log('🎨 Pixel sprite renderer loaded!');
