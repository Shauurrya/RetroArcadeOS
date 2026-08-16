/**
 * ═══════════════════════════════════════════════════════════════
 * RETRO ARCADE OS — THE GAMES
 * All ten games in one place. Single source of truth: no prototype
 * patching, no class re-assignment, no layered overrides.
 *
 * Every game:
 *   · draws on a strict NES-era palette, pixel-snapped
 *   · scales speed/spawn-rate by difficulty (easy .8 / med 1.0 / hard 1.2)
 *     AND by seconds survived
 *   · spends Engine lives via loseLife() and advances Engine.level
 *   · has a boss or an escalating end-of-stage threat
 * ═══════════════════════════════════════════════════════════════
 */
(function () {
    'use strict';

    const P = CFG.PAL;
    const W = CFG.W;
    const H = CFG.H;
    const R = Ren.r.bind(Ren);
    const TXT = Ren.text.bind(Ren);

    // ═══════════════════════════════════════════════════════════
    // SHARED: particles, starfield, in-canvas HUD
    // ═══════════════════════════════════════════════════════════
    class Particles {
        constructor() { this.ps = []; }
        emit(x, y, color, count, spread, life, gravity) {
            for (let i = 0; i < count; i++) {
                this.ps.push({
                    x, y,
                    vx: (Math.random() - 0.5) * spread,
                    vy: (Math.random() - 0.7) * spread,
                    life: life, maxLife: life, color,
                    size: 2 + Math.floor(Math.random() * 3) * 2,
                    g: gravity === undefined ? 420 : gravity
                });
            }
        }
        burst(x, y, colors, count, spread, life) {
            colors.forEach(c => this.emit(x, y, c, Math.ceil(count / colors.length), spread, life));
        }
        update(dt) {
            for (const p of this.ps) {
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                p.vy += p.g * dt;
                p.life -= dt;
            }
            this.ps = this.ps.filter(p => p.life > 0);
        }
        draw(ctx) {
            for (const p of this.ps) {
                // Quantised alpha keeps particles looking like sprites, not smoke.
                ctx.globalAlpha = Math.ceil((p.life / p.maxLife) * 4) / 4;
                R(ctx, p.x, p.y, p.size, p.size, p.color);
            }
            ctx.globalAlpha = 1;
        }
        clear() { this.ps = []; }
    }

    function makeStars(n, maxY) {
        return Array.from({ length: n }, () => ({
            x: Math.random() * W,
            y: Math.random() * (maxY || H),
            s: Math.random() < 0.75 ? 2 : 4,
            sp: 8 + Math.random() * 34
        }));
    }

    function drawStars(ctx, stars, dt, color) {
        for (const s of stars) {
            s.y += s.sp * dt;
            if (s.y > H) { s.y = -4; s.x = Math.random() * W; }
            R(ctx, s.x, s.y, s.s, s.s, color || (s.s > 2 ? P.WHITE : P.GRAY));
        }
    }

    /** Consistent arcade HUD strip across the top of every game. */
    function drawHUD(ctx, game, rightLabel) {
        const E = game.E;
        TXT(ctx, String(Math.floor(game.score.p1)).padStart(6, '0'), 12, 24, 12, P.WHITE);
        // Life pips
        for (let i = 0; i < Math.min(E.lives, 8); i++) {
            R(ctx, 12 + i * 14, 32, 10, 10, P.RED);
            R(ctx, 14 + i * 14, 34, 2, 2, P.WHITE);
        }
        TXT(ctx, 'LV' + E.level, W / 2, 24, 12, P.YELLOW, 'center');
        if (rightLabel) TXT(ctx, rightLabel, W - 12, 24, 10, P.CYAN, 'right');
        TXT(ctx, ['EASY', 'NORMAL', 'HARD'][game.DI], W - 12, H - 10, 8, P.DKGRAY, 'right');
    }

    /** Boss health bar, arcade style. */
    function drawBossBar(ctx, name, hp, maxHp) {
        const bw = 360, bx = (W - bw) / 2, by = 44;
        R(ctx, bx - 3, by - 3, bw + 6, 20, P.VOID);
        R(ctx, bx, by, bw, 14, P.DKRED);
        R(ctx, bx, by, bw * Math.max(0, hp / maxHp), 14, P.RED);
        R(ctx, bx, by, bw * Math.max(0, hp / maxHp), 4, P.ORANGE);
        TXT(ctx, name, W / 2, by - 8, 9, P.WHITE, 'center');
    }

    // ═══════════════════════════════════════════════════════════
    // DETAIL HELPERS — shading, outlines, wheels, glass, metal
    // Shared "16-bit" finishing kit: every sprite below is still
    // hard-edged pixel art, just built from more layered parts with
    // consistent light-from-upper-left shading instead of flat fills.
    // ═══════════════════════════════════════════════════════════

    /** Lighten a '#rrggbb' colour by mixing toward white. */
    function lighten(hex, amt) {
        const n = parseInt(hex.slice(1), 16);
        const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
        const mix = (c) => Math.min(255, Math.round(c + (255 - c) * amt));
        return `rgb(${mix(r)},${mix(g)},${mix(b)})`;
    }
    /** Darken a '#rrggbb' colour by mixing toward black. */
    function darken(hex, amt) {
        const n = parseInt(hex.slice(1), 16);
        const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
        const mix = (c) => Math.max(0, Math.round(c * (1 - amt)));
        return `rgb(${mix(r)},${mix(g)},${mix(b)})`;
    }

    /**
     * Shaded panel: flat base fill + a light strip along the top/left
     * and a dark strip along the bottom/right, like a beveled block but
     * with proportional (not fixed-2px) bands — reads as "rounded metal"
     * at larger sizes.
     */
    function panel(ctx, x, y, w, h, color, lightAmt, darkAmt) {
        const lt = Math.max(1, Math.round(Math.min(w, h) * 0.16));
        R(ctx, x, y, w, h, color);
        R(ctx, x, y, w, lt, lighten(color, lightAmt === undefined ? 0.35 : lightAmt));
        R(ctx, x, y, lt, h, lighten(color, (lightAmt === undefined ? 0.35 : lightAmt) * 0.7));
        R(ctx, x, y + h - lt, w, lt, darken(color, darkAmt === undefined ? 0.35 : darkAmt));
        R(ctx, x + w - lt, y, lt, h, darken(color, (darkAmt === undefined ? 0.35 : darkAmt) * 0.7));
    }

    /** 1px hard outline around a rect — gives sprites a "printed" edge. */
    function outline(ctx, x, y, w, h, color) {
        const c = color || P.VOID;
        R(ctx, x, y, w, 1, c); R(ctx, x, y + h - 1, w, 1, c);
        R(ctx, x, y, 1, h, c); R(ctx, x + w - 1, y, 1, h, c);
    }

    /** Detailed wheel: tire, rim ring and hub, optionally spinning. */
    function wheel(ctx, cx, cy, r, spin) {
        R(ctx, cx - r, cy - r, r * 2, r * 2, P.VOID);
        R(ctx, cx - r + 2, cy - r + 2, r * 2 - 4, r * 2 - 4, '#1c1c22');
        const rim = r * 0.55;
        R(ctx, cx - rim, cy - rim, rim * 2, rim * 2, '#c8c8d0');
        R(ctx, cx - rim + 1, cy - rim + 1, rim * 2 - 2, rim * 2 - 2, '#8c8c98');
        // Spokes — rotate the pattern for a spinning-wheel feel.
        const s = spin ? 1 : 0;
        R(ctx, cx - 1, cy - rim + 1, 2 + s, rim * 2 - 2, '#e8e8f0');
        R(ctx, cx - rim + 1, cy - 1, rim * 2 - 2, 2 - s, '#e8e8f0');
        R(ctx, cx - 1, cy - 1, 3, 3, '#3a3a44');
    }

    /** Glass panel with a diagonal highlight streak — windshields, visors, screens. */
    function glass(ctx, x, y, w, h, baseColor) {
        R(ctx, x, y, w, h, baseColor || '#8fd0ec');
        R(ctx, x, y, w, Math.ceil(h * 0.4), lighten(baseColor || '#8fd0ec', 0.3));
        const streak = Math.max(2, Math.round(w * 0.22));
        R(ctx, x + Math.round(w * 0.15), y, streak, h, 'rgba(255,255,255,0.35)');
        outline(ctx, x, y, w, h, 'rgba(0,0,0,0.35)');
    }

    // ═══════════════════════════════════════════════════════════
    // 1 · PLATFORMER — "SUPER PIPER"
    // ═══════════════════════════════════════════════════════════
    class Platformer extends Game {
        constructor(e) { super(e); this.name = 'SUPER PIPER'; this.musicPattern = [262, 330, 392, 330, 294, 349, 440, 349]; }

        reset() {
            this.fx = new Particles();
            this.buildLevel();
            this.spawnPlayers();
            this.cam = 0;
            this.bgScroll = 0;
            this.anim = 0;
        }

        buildLevel() {
            const lvl = this.level;
            this.levelLen = 2600 + lvl * 500;
            this.bossX = this.levelLen - 460;
            this.blocks = [];
            this.coins = [];
            this.enemies = [];
            this.boss = null;
            this.bossWarned = false;

            const groundY = 400;
            // Ground laid down in segments so we get real pits to fall into.
            let x = -120;
            while (x < this.levelLen + 200) {
                const segW = 320 + Math.random() * 420;
                this.blocks.push({ x, y: groundY, w: segW, h: 120, t: 'ground' });
                x += segW;
                // No pits inside the boss arena, and none right at the start.
                if (x < this.bossX - 200 && x > 500) {
                    const pit = 70 + Math.random() * (40 + lvl * 12);
                    x += Math.min(pit, 150);
                }
            }
            // Boss arena floor — always solid.
            this.blocks.push({ x: this.bossX - 120, y: groundY, w: 700, h: 120, t: 'ground' });

            // Platforms, pipes, brick runs and ? boxes.
            for (let i = 0; i < 18 + lvl * 3; i++) {
                const bx = 380 + Math.random() * (this.bossX - 500);
                const kind = Math.random();
                if (kind < 0.3) {
                    this.blocks.push({ x: bx, y: groundY - 60, w: 48, h: 60, t: 'pipe' });
                } else if (kind < 0.7) {
                    const runLen = 2 + Math.floor(Math.random() * 3);
                    const by = 250 + Math.random() * 70;
                    for (let k = 0; k < runLen; k++) {
                        this.blocks.push({ x: bx + k * 32, y: by, w: 32, h: 32, t: 'brick' });
                    }
                } else {
                    this.blocks.push({ x: bx, y: 200 + Math.random() * 60, w: 32, h: 32, t: 'box' });
                }
            }

            // Coins in arcs
            for (let i = 0; i < 26 + lvl * 4; i++) {
                const cx = 420 + Math.random() * (this.bossX - 520);
                const cy = 180 + Math.random() * 180;
                this.coins.push({ x: cx, y: cy, w: 16, h: 16, taken: false, ph: Math.random() * 6 });
            }

            // Enemies — walkers on the ground, flyers in the air.
            const count = Math.floor((12 + lvl * 3.5) * this.D);
            for (let i = 0; i < count; i++) {
                const ex = 520 + Math.random() * (this.bossX - 640);
                if (Math.random() < 0.62) {
                    this.enemies.push({
                        type: 'walker', x: ex, y: groundY - 28, w: 28, h: 28,
                        vx: (Math.random() < 0.5 ? -1 : 1) * this.pick([52, 68, 88]) * this.D,
                        alive: true, frame: 0
                    });
                } else {
                    this.enemies.push({
                        type: 'flyer', x: ex, y: 180 + Math.random() * 120, w: 28, h: 22,
                        vx: -this.pick([70, 92, 116]) * this.D, baseY: 0, ph: Math.random() * 6,
                        alive: true, frame: 0
                    });
                    this.enemies[this.enemies.length - 1].baseY = this.enemies[this.enemies.length - 1].y;
                }
            }
        }

        spawnPlayers() {
            const mk = (id, x) => ({
                id, x, y: 330, w: 24, h: 30, vx: 0, vy: 0,
                gr: false, dir: 1, dead: false, inv: 0, frame: 0, animT: 0
            });
            this.p1 = mk(1, 60);
            this.p2 = this.is2P ? mk(2, 100) : null;
            this.checkpoint = 60;
        }

        respawn() {
            [this.p1, this.p2].forEach(p => {
                if (!p) return;
                p.x = this.checkpoint;
                p.y = 300;
                p.vx = 0; p.vy = 0;
                p.dead = false;
                p.inv = 2.0; // brief mercy invulnerability
            });
        }

        solidAt(x, y, w, h) {
            for (const b of this.blocks) {
                if (x < b.x + b.w && x + w > b.x && y < b.y + b.h && y + h > b.y) return b;
            }
            return null;
        }

        update(dt) {
            this.anim += dt;
            this.bgScroll += dt * 14;
            this.fx.update(dt);

            const players = [this.p1, this.p2].filter(Boolean);
            for (const p of players) {
                if (p.dead) continue;
                const inp = p.id === 1 ? this.E.input.p1 : this.E.input.p2;
                if (p.inv > 0) p.inv -= dt;

                const speed = 230 * this.D;
                p.vx = 0;
                if (inp.left) { p.vx = -speed; p.dir = -1; }
                if (inp.right) { p.vx = speed; p.dir = 1; }
                if (inp.up && p.gr) { p.vy = -640; p.gr = false; Sound.jump(); }
                // Variable jump height — release early to hop short.
                if (!inp.up && p.vy < -220) p.vy = -220;

                p.vy += CFG.GRAVITY * dt;
                if (p.vy > 900) p.vy = 900;

                // Horizontal move + resolve
                let nx = p.x + p.vx * dt;
                const hb = this.solidAt(nx, p.y, p.w, p.h);
                if (hb) nx = p.vx > 0 ? hb.x - p.w : hb.x + hb.w;
                p.x = Math.max(this.cam - 20, nx);

                // Vertical move + resolve
                const ny = p.y + p.vy * dt;
                const vb = this.solidAt(p.x, ny, p.w, p.h);
                if (vb) {
                    if (p.vy > 0) { p.y = vb.y - p.h; p.gr = true; }
                    else { p.y = vb.y + vb.h; this.bumpBlock(vb, p); }
                    p.vy = 0;
                } else {
                    p.y = ny;
                    p.gr = false;
                }

                // Run animation
                p.animT += dt;
                if (p.animT > 0.11) { p.animT = 0; p.frame = (p.frame + 1) % 4; }

                // Fell into a pit
                if (p.y > H + 40) { p.dead = true; }

                // Coins
                for (const c of this.coins) {
                    if (c.taken) continue;
                    if (Ren.hit(p, c)) {
                        c.taken = true;
                        this.addScore(p.id, 100);
                        this.fx.emit(c.x + 8, c.y + 8, P.GOLD, 8, 150, 0.4);
                        Sound.coin();
                    }
                }

                // Checkpoint follows furthest progress
                if (p.x > this.checkpoint + 400 && p.x < this.bossX - 200) {
                    this.checkpoint = Math.floor(p.x / 400) * 400;
                }
            }

            this.updateEnemies(dt, players);
            this.updateBoss(dt, players);

            // Camera tracks the lead player
            const alive = players.filter(p => !p.dead);
            if (alive.length) {
                const lead = Math.max(...alive.map(p => p.x));
                const target = this.boss ? Math.min(this.bossX - 180, lead - 200) : lead - 200;
                this.cam = Math.max(0, Math.min(this.levelLen - W, target));
            }

            // Boss trigger
            if (!this.boss && !this.bossWarned && alive.some(p => p.x > this.bossX - 420)) {
                this.bossWarned = true;
                this.spawnBoss();
            }

            // All players down → spend a life
            if (players.every(p => p.dead)) {
                if (this.loseLife()) { /* respawn() already ran */ }
            }
        }

        /** Head-butting a ? box pops a coin; bricks shed debris. */
        bumpBlock(b, p) {
            if (b.t === 'box' && !b.used) {
                b.used = true;
                this.addScore(p.id, 200);
                this.fx.emit(b.x + 16, b.y, P.GOLD, 12, 200, 0.5);
                Sound.coin();
                // One in four boxes is a 1-UP.
                if (Math.random() < 0.25) this.gainLife();
            } else if (b.t === 'brick') {
                this.fx.emit(b.x + 16, b.y + 16, P.BROWN, 6, 160, 0.4);
                Sound.hit();
            }
        }

        updateEnemies(dt, players) {
            for (const e of this.enemies) {
                if (!e.alive) continue;
                // Skip anything far off-screen — keeps long levels cheap.
                if (e.x < this.cam - 200 || e.x > this.cam + W + 300) continue;

                if (e.type === 'walker') {
                    e.x += e.vx * dt;
                    // Turn at walls, and at ledges so they don't march into pits.
                    if (this.solidAt(e.x + (e.vx > 0 ? e.w : -1), e.y, 1, e.h)) e.vx *= -1;
                    const aheadX = e.vx > 0 ? e.x + e.w + 4 : e.x - 4;
                    if (!this.solidAt(aheadX, e.y + e.h + 2, 2, 6)) e.vx *= -1;
                } else {
                    e.ph += dt * 2.4;
                    e.x += e.vx * dt;
                    e.y = e.baseY + Math.sin(e.ph) * 46;
                    if (e.x < -60) e.x = this.levelLen;
                }
                e.frame = Math.floor(this.anim * 6) % 2;

                for (const p of players) {
                    if (p.dead || !Ren.hit(p, e)) continue;
                    // Stomp: falling and above the enemy's midline.
                    if (p.vy > 0 && p.y + p.h < e.y + e.h * 0.6) {
                        e.alive = false;
                        p.vy = -380;
                        this.addScore(p.id, 150);
                        this.fx.emit(e.x + e.w / 2, e.y + e.h / 2, P.BROWN, 12, 220, 0.5);
                        Sound.hit();
                    } else if (p.inv <= 0) {
                        p.inv = 1.4;
                        this.fx.emit(p.x + 12, p.y + 15, P.RED, 14, 240, 0.5);
                        if (!this.loseLife()) return;
                    }
                }
            }
        }

        spawnBoss() {
            const hp = this.pick([10, 14, 19]) + this.level * 3;
            this.boss = {
                x: this.bossX + 200, y: 300, w: 76, h: 76,
                hp, maxHp: hp, vx: 0, vy: 0, gr: false,
                t: 0, phase: 1, hurt: 0, entering: true, rocks: [], fireballs: []
            };
            Sound.bossWarn();
            UI.toast('⚠ KING PIPER APPROACHES', 'error');
        }

        updateBoss(dt, players) {
            const b = this.boss;
            if (!b) return;
            b.t += dt;
            if (b.hurt > 0) b.hurt -= dt;
            if (b.hp <= b.maxHp * 0.5) b.phase = 2;

            // Walk-in, then start hopping.
            if (b.entering) {
                b.x -= 130 * dt;
                if (b.x <= this.bossX + 60) b.entering = false;
            } else {
                b.vy += CFG.GRAVITY * dt;
                b.y += b.vy * dt;
                if (b.y >= 324) {
                    if (!b.gr) this.bossLand(b, players);
                    b.y = 324; b.vy = 0; b.gr = true;
                }
                // Hop toward the nearest player on a timer.
                const cadence = this.pick([1.7, 1.35, 1.0]) / (b.phase === 2 ? 1.6 : 1);
                if (b.gr && b.t > cadence) {
                    b.t = 0;
                    b.vy = -540;
                    b.gr = false;
                    const alive = players.filter(p => !p.dead);
                    if (alive.length) {
                        const target = alive.reduce((a, p) => Math.abs(p.x - b.x) < Math.abs(a.x - b.x) ? p : a);
                        b.vx = Math.sign(target.x - b.x) * this.pick([110, 145, 185]);
                    }
                }
                if (!b.gr) b.x += b.vx * dt;
                b.x = Math.max(this.bossX - 100, Math.min(this.bossX + 520, b.x));
            }

            // Falling rocks
            b.rocks = b.rocks.filter(r => {
                r.vy += 900 * dt;
                r.y += r.vy * dt;
                for (const p of players) {
                    if (!p.dead && p.inv <= 0 && Ren.hit(p, r)) {
                        p.inv = 1.4;
                        this.fx.emit(r.x, r.y, P.GRAY, 10, 200, 0.4);
                        this.loseLife();
                        return false;
                    }
                }
                if (r.y > 400) { this.fx.emit(r.x, 400, P.GRAY, 8, 180, 0.35); return false; }
                return true;
            });

            // Phase-2 fireballs
            b.fireballs = b.fireballs.filter(f => {
                f.x += f.vx * dt;
                f.y += f.vy * dt;
                f.vy += 260 * dt;
                for (const p of players) {
                    if (!p.dead && p.inv <= 0 && Ren.hit(p, f)) {
                        p.inv = 1.4;
                        this.loseLife();
                        return false;
                    }
                }
                return f.x > this.cam - 60 && f.y < H;
            });

            // Damage: stomp the crown while descending.
            for (const p of players) {
                if (p.dead || !Ren.hit(p, b)) continue;
                if (p.vy > 0 && p.y + p.h < b.y + 30) {
                    b.hp--;
                    b.hurt = 0.25;
                    p.vy = -480;
                    this.addScore(p.id, 300);
                    this.fx.emit(b.x + b.w / 2, b.y, P.YELLOW, 16, 260, 0.5);
                    Sound.bossHit();
                    if (b.hp <= 0) {
                        this.fx.burst(b.x + b.w / 2, b.y + b.h / 2, [P.ORANGE, P.YELLOW, P.RED], 40, 320, 0.8);
                        Sound.bossDie();
                        this.addScore(p.id, 3000);
                        this.boss = null;
                        UI.shake(10);
                        // Stage cleared → next level, fresh map.
                        setTimeout(() => {
                            if (this.state !== 'PLAYING') return;
                            this.nextLevel();
                            this.buildLevel();
                            this.spawnPlayers();
                            this.cam = 0;
                        }, 700);
                        return;
                    }
                } else if (p.inv <= 0) {
                    p.inv = 1.4;
                    if (!this.loseLife()) return;
                }
            }
        }

        bossLand(b, players) {
            UI.shake(8);
            Sound.explosion();
            this.fx.emit(b.x + b.w / 2, b.y + b.h, P.BROWN, 18, 300, 0.5);
            // Shockwave: rocks rain from above.
            const rockCount = b.phase === 2 ? this.pick([2, 3, 4]) : this.pick([1, 2, 3]);
            for (let i = 0; i < rockCount; i++) {
                b.rocks.push({
                    x: this.cam + 60 + Math.random() * (W - 140),
                    y: -30 - i * 50, w: 20, h: 20, vy: 0
                });
            }
            if (b.phase === 2) {
                for (let i = -1; i <= 1; i++) {
                    b.fireballs.push({
                        x: b.x, y: b.y + 30, w: 16, h: 16,
                        vx: -180 - Math.abs(i) * 40, vy: -220 + i * 70
                    });
                }
            }
        }

        draw(ctx) {
            // ── Sky + parallax ──
            R(ctx, 0, 0, W, H, P.CYAN);
            Ren.dither(ctx, 0, 90, W, 60, P.CYAN, '#78d0fc', 4);
            // Clouds
            ctx.save();
            for (let i = 0; i < 7; i++) {
                const cx = ((i * 190 - this.cam * 0.25 + this.bgScroll) % (W + 200)) - 100;
                const cy = 44 + (i % 3) * 34;
                R(ctx, cx, cy, 46, 14, P.WHITE);
                R(ctx, cx + 10, cy - 10, 26, 12, P.WHITE);
                R(ctx, cx + 4, cy + 12, 38, 8, '#d8f0fc');
            }
            // Hills
            for (let i = 0; i < 10; i++) {
                const hx = ((i * 260 - this.cam * 0.5) % (W + 400)) - 200;
                R(ctx, hx, 330, 180, 70, P.DKGREEN);
                R(ctx, hx + 30, 306, 120, 30, P.DKGREEN);
                R(ctx, hx + 30, 306, 120, 6, P.GREEN);
            }
            ctx.restore();

            ctx.save();
            ctx.translate(-Math.round(this.cam), 0);

            // ── Blocks ──
            for (const b of this.blocks) {
                if (b.x + b.w < this.cam - 40 || b.x > this.cam + W + 40) continue;
                if (b.t === 'ground') {
                    R(ctx, b.x, b.y, b.w, b.h, P.BROWN);
                    R(ctx, b.x, b.y, b.w, 10, P.GREEN);
                    R(ctx, b.x, b.y + 10, b.w, 4, P.DKGREEN);
                    for (let gx = 0; gx < b.w; gx += 32) {
                        R(ctx, b.x + gx, b.y + 20, 16, 6, P.DKBROWN);
                        R(ctx, b.x + gx + 16, b.y + 40, 16, 6, P.DKBROWN);
                    }
                } else if (b.t === 'pipe') {
                    R(ctx, b.x, b.y + 14, b.w, b.h - 14, P.GREEN);
                    R(ctx, b.x + 4, b.y + 14, 8, b.h - 14, P.LIME);
                    R(ctx, b.x - 4, b.y, b.w + 8, 16, P.GREEN);
                    R(ctx, b.x, b.y + 2, 10, 12, P.LIME);
                    R(ctx, b.x + b.w - 6, b.y, 10, b.h, P.DKGREEN);
                } else if (b.t === 'box') {
                    const lit = !b.used && Math.floor(this.anim * 4) % 2 === 0;
                    Ren.bevel(ctx, b.x, b.y, b.w, b.h, b.used ? P.BROWN : P.GOLD,
                        b.used ? '#a05a2c' : P.YELLOW, P.DKBROWN);
                    if (!b.used) TXT(ctx, '?', b.x + 16, b.y + 24, 14, lit ? P.WHITE : P.DKBROWN, 'center', false);
                } else {
                    Ren.bevel(ctx, b.x, b.y, b.w, b.h, '#c06030', '#d88050', '#803010');
                    R(ctx, b.x, b.y + 15, b.w, 2, '#803010');
                    R(ctx, b.x + 15, b.y, 2, 15, '#803010');
                }
            }

            // ── Coins ──
            for (const c of this.coins) {
                if (c.taken || c.x < this.cam - 30 || c.x > this.cam + W + 30) continue;
                const spin = Math.floor(this.anim * 6 + c.ph) % 4;
                const cw = [16, 10, 4, 10][spin];
                R(ctx, c.x + (16 - cw) / 2, c.y, cw, 16, P.GOLD);
                if (cw > 6) R(ctx, c.x + (16 - cw) / 2 + 2, c.y + 3, 2, 10, P.YELLOW);
            }

            // ── Enemies ──
            for (const e of this.enemies) {
                if (!e.alive || e.x < this.cam - 60 || e.x > this.cam + W + 60) continue;
                if (e.type === 'walker') {
                    // Mushroom-troop body — domed cap with shading, scowling brow, mitten feet.
                    panel(ctx, e.x, e.y, 28, 17, P.BROWN, 0.3, 0.35);
                    R(ctx, e.x + 2, e.y - 2, 24, 5, P.BROWN);
                    R(ctx, e.x + 3, e.y - 3, 22, 3, lighten(P.BROWN, 0.25));
                    R(ctx, e.x + 3, e.y + 15, 22, 5, P.SKIN);
                    // Brow (angry)
                    R(ctx, e.x + 3, e.y + 4, 7, 2, P.DKBROWN);
                    R(ctx, e.x + 18, e.y + 4, 7, 2, P.DKBROWN);
                    R(ctx, e.x + 4, e.y + 6, 6, 6, P.WHITE);
                    R(ctx, e.x + 18, e.y + 6, 6, 6, P.WHITE);
                    R(ctx, e.x + 6, e.y + 8, 3, 4, P.VOID);
                    R(ctx, e.x + 20, e.y + 8, 3, 4, P.VOID);
                    const fo = e.frame ? 3 : 0;
                    panel(ctx, e.x + fo, e.y + 20, 10, 8, P.DKBROWN, 0.25, 0.3);
                    panel(ctx, e.x + 18 - fo, e.y + 20, 10, 8, P.DKBROWN, 0.25, 0.3);
                } else {
                    // Winged imp — layered wings, horns, glowing eyes.
                    const wy = e.frame ? -6 : 4;
                    R(ctx, e.x - 5, e.y + 9 + wy, 13, 6, darken(P.MAGENTA, 0.3));
                    R(ctx, e.x - 3, e.y + 8 + wy, 11, 5, P.MAGENTA);
                    R(ctx, e.x + 21, e.y + 9 + wy, 13, 6, darken(P.MAGENTA, 0.3));
                    R(ctx, e.x + 19, e.y + 8 + wy, 11, 5, P.MAGENTA);
                    panel(ctx, e.x + 5, e.y + 5, 18, 14, P.PURPLE, 0.35, 0.3);
                    R(ctx, e.x + 6, e.y, 3, 6, P.PURPLE);
                    R(ctx, e.x + 19, e.y, 3, 6, P.PURPLE);
                    R(ctx, e.x + 9, e.y + 8, 4, 4, P.WHITE);
                    R(ctx, e.x + 16, e.y + 8, 4, 4, P.WHITE);
                    R(ctx, e.x + 10, e.y + 9, 2, 2, P.RED);
                    R(ctx, e.x + 17, e.y + 9, 2, 2, P.RED);
                }
            }

            // ── Boss ──
            if (this.boss) this.drawBoss(ctx, this.boss);

            // ── Players ──
            [this.p1, this.p2].forEach(p => {
                if (!p || p.dead) return;
                // Invulnerability flash
                if (p.inv > 0 && Math.floor(p.inv * 12) % 2) return;
                this.drawHero(ctx, p);
            });

            this.fx.draw(ctx);
            ctx.restore();

            drawHUD(ctx, this, 'x' + Math.max(0, Math.floor((this.levelLen - this.cam) / 100)) + 'm');
            if (this.boss) drawBossBar(ctx, 'KING PIPER', this.boss.hp, this.boss.maxHp);
        }

        drawHero(ctx, p) {
            const c1 = p.id === 1 ? P.RED : P.GREEN;
            const c2 = p.id === 1 ? P.BLUE : P.DKGRAY;
            const x = p.x, y = p.y;
            const run = p.gr && Math.abs(p.vx) > 1;
            const step = run ? p.frame % 2 : 0;
            const fwd = p.dir > 0;

            // Cape — trails opposite the facing direction, flutters with step.
            const capeSway = run ? (step ? 3 : -1) : 0;
            R(ctx, fwd ? x - 2 - capeSway : x + 22 + capeSway, y + 12, 6, 14, darken(c1, 0.25));
            R(ctx, fwd ? x - 1 - capeSway : x + 23 + capeSway, y + 14, 4, 10, c1);

            // Cap — shaded dome + brim + emblem
            panel(ctx, x + 3, y - 1, 18, 7, c1, 0.35, 0.3);
            R(ctx, fwd ? x + 17 : x - 3, y + 2, 8, 3, darken(c1, 0.2));
            R(ctx, x + 9, y + 1, 6, 2, P.WHITE);

            // Face — brow shadow, nose, hair fringe
            R(ctx, x + 5, y + 5, 14, 9, P.SKIN);
            R(ctx, x + 5, y + 5, 14, 2, darken(P.SKIN, 0.15));
            R(ctx, fwd ? x + 14 : x + 6, y + 7, 3, 3, P.VOID);
            R(ctx, fwd ? x + 15 : x + 6, y + 7, 1, 1, P.WHITE);
            R(ctx, fwd ? x + 17 : x + 4, y + 9, 3, 3, P.SKIN === P.SKIN ? darken(P.SKIN, 0.2) : P.SKIN);
            R(ctx, fwd ? x + 8 : x + 12, y + 10, 5, 2, P.DKBROWN);

            // Body — shaded jacket over a white tee, belt line
            panel(ctx, x + 3, y + 13, 18, 9, c1, 0.3, 0.35);
            R(ctx, x + 7, y + 14, 10, 7, P.WHITE);
            R(ctx, x + 3, y + 20, 18, 2, P.DKBROWN);
            R(ctx, x + 10, y + 20, 4, 2, P.GOLD);

            // Arms
            R(ctx, fwd ? x + 20 : x - 1, y + 14, 5, 7, P.SKIN);
            R(ctx, fwd ? x + 20 : x - 1, y + 18, 5, 3, darken(P.SKIN, 0.15));

            // Legs — shaded trousers + boots
            if (!p.gr) {
                panel(ctx, x + 4, y + 22, 7, 8, c2, 0.25, 0.3);
                panel(ctx, x + 13, y + 22, 7, 6, c2, 0.25, 0.3);
            } else {
                panel(ctx, x + 4 + step * 3, y + 22, 7, 8, c2, 0.25, 0.3);
                panel(ctx, x + 13 - step * 3, y + 22, 7, 8, c2, 0.25, 0.3);
            }
            R(ctx, x + 3 + step * 3, y + 28, 8, 3, P.DKBROWN);
            R(ctx, x + 13 - step * 3, y + 28, 8, 3, P.DKBROWN);
            R(ctx, x + 3 + step * 3, y + 28, 8, 1, lighten(P.DKBROWN, 0.2));
            R(ctx, x + 13 - step * 3, y + 28, 8, 1, lighten(P.DKBROWN, 0.2));
        }

        drawBoss(ctx, b) {
            const flash = b.hurt > 0 && Math.floor(b.hurt * 20) % 2;
            const body = flash ? P.WHITE : (b.phase === 2 ? P.DKRED : P.GREEN);
            const shell = flash ? P.LTGRAY : (b.phase === 2 ? P.RED : P.DKGREEN);

            // Shell — segmented armor plates with rim highlights, not a flat slab
            panel(ctx, b.x, b.y + 20, b.w, b.h - 20, shell, 0.3, 0.35);
            for (let i = 0; i < 3; i++) {
                panel(ctx, b.x + 8 + i * 22, b.y + 30, 14, 14, P.GOLD, 0.4, 0.35);
                R(ctx, b.x + 11 + i * 22, b.y + 33, 8, 3, lighten(P.GOLD, 0.4));
            }
            // Belly seam + rivets
            R(ctx, b.x, b.y + b.h - 24, b.w, 3, darken(shell, 0.3));
            for (let i = 0; i < 6; i++) R(ctx, b.x + 6 + i * (b.w - 12) / 5, b.y + b.h - 23, 2, 2, P.GOLD);

            // Head — brow ridge, shaded cheeks, snout
            panel(ctx, b.x + 14, b.y, 48, 26, body, 0.35, 0.3);
            R(ctx, b.x + 14, b.y, 48, 4, darken(body, 0.15));
            R(ctx, b.x + 22, b.y + 8, 10, 10, P.WHITE);
            R(ctx, b.x + 42, b.y + 8, 10, 10, P.WHITE);
            R(ctx, b.x + 26, b.y + 11, 5, 6, P.VOID);
            R(ctx, b.x + 46, b.y + 11, 5, 6, P.VOID);
            R(ctx, b.x + 27, b.y + 11, 2, 2, P.WHITE);
            R(ctx, b.x + 47, b.y + 11, 2, 2, P.WHITE);
            R(ctx, b.x + 32, b.y + 20, 8, 4, darken(body, 0.25));
            outline(ctx, b.x + 14, b.y, 48, 26, 'rgba(0,0,0,0.4)');

            // Crown spikes — gradient-shaded, the stompable weak point
            [[16, -10, 12], [34, -14, 16], [52, -10, 12]].forEach(([ox, oy, sh]) => {
                R(ctx, b.x + ox, b.y + oy, 8, sh, P.YELLOW);
                R(ctx, b.x + ox, b.y + oy, 3, sh, lighten(P.YELLOW, 0.4));
                R(ctx, b.x + ox + 5, b.y + oy, 3, sh, darken(P.YELLOW, 0.25));
            });

            // Feet — clawed, shaded
            panel(ctx, b.x + 4, b.y + b.h - 10, 22, 10, P.ORANGE, 0.3, 0.35);
            panel(ctx, b.x + b.w - 26, b.y + b.h - 10, 22, 10, P.ORANGE, 0.3, 0.35);
            R(ctx, b.x + 4, b.y + b.h - 3, 6, 3, P.DKBROWN);
            R(ctx, b.x + 14, b.y + b.h - 3, 6, 3, P.DKBROWN);
            R(ctx, b.x + b.w - 26, b.y + b.h - 3, 6, 3, P.DKBROWN);
            R(ctx, b.x + b.w - 16, b.y + b.h - 3, 6, 3, P.DKBROWN);

            for (const r of b.rocks) {
                R(ctx, r.x, r.y, r.w, r.h, P.GRAY);
                R(ctx, r.x + 2, r.y + 2, 8, 6, P.LTGRAY);
            }
            for (const f of b.fireballs) {
                R(ctx, f.x, f.y, f.w, f.h, P.ORANGE);
                R(ctx, f.x + 4, f.y + 4, 8, 8, P.YELLOW);
            }
        }
    }

    // ═══════════════════════════════════════════════════════════
    // 2 · SHOOTER — "CONTRA FORCE"
    // ═══════════════════════════════════════════════════════════
    class Shooter extends Game {
        constructor(e) { super(e); this.name = 'CONTRA FORCE'; this.musicPattern = [147, 147, 175, 196, 147, 220, 196, 175]; }

        reset() {
            this.fx = new Particles();
            this.buildStage();
            this.spawnPlayers();
            this.cam = 0;
            this.anim = 0;
        }

        buildStage() {
            const lvl = this.level;
            this.stageLen = 2400 + lvl * 400;
            this.bossX = this.stageLen - 200;
            this.groundY = 400;
            this.bullets = [];
            this.enemies = [];
            this.boss = null;
            this.bossWarned = false;

            // Elevated platforms to fight from.
            this.plats = [];
            for (let i = 0; i < 10 + lvl; i++) {
                this.plats.push({
                    x: 400 + Math.random() * (this.bossX - 600),
                    y: 250 + Math.random() * 90,
                    w: 90 + Math.random() * 70, h: 16
                });
            }

            const count = Math.floor((14 + lvl * 3.5) * this.D);
            for (let i = 0; i < count; i++) {
                const ex = 480 + Math.random() * (this.bossX - 620);
                const roll = Math.random();
                if (roll < 0.5) {
                    this.enemies.push({
                        type: 'soldier', x: ex, y: this.groundY - 46, w: 22, h: 46,
                        hp: 3 + Math.floor(lvl / 3), vx: -this.pick([48, 66, 86]) * this.D,
                        fireT: Math.random() * 1.6, alive: true
                    });
                } else if (roll < 0.78) {
                    this.enemies.push({
                        type: 'turret', x: ex, y: this.groundY - 34, w: 34, h: 34,
                        hp: 5 + Math.floor(lvl / 2), fireT: Math.random() * 1.6, alive: true
                    });
                } else {
                    this.enemies.push({
                        type: 'drone', x: ex, y: 140 + Math.random() * 100, w: 30, h: 20,
                        hp: 3, ph: Math.random() * 6, baseY: 0,
                        vx: -this.pick([84, 110, 140]) * this.D, fireT: Math.random() * 1.6, alive: true
                    });
                    const d = this.enemies[this.enemies.length - 1];
                    d.baseY = d.y;
                }
            }
        }

        spawnPlayers() {
            const mk = (id, x) => ({
                id, x, y: 340, w: 20, h: 44, vx: 0, vy: 0, gr: false,
                dir: 1, aim: 0, cd: 0, dead: false, inv: 0, frame: 0, animT: 0
            });
            this.p1 = mk(1, 50);
            this.p2 = this.is2P ? mk(2, 90) : null;
        }

        respawn() {
            [this.p1, this.p2].forEach(p => {
                if (!p) return;
                p.x = this.cam + 40;
                p.y = 300;
                p.vy = 0;
                p.dead = false;
                p.inv = 2.0;
            });
        }

        platAt(x, y, w, h, vy) {
            // One-way platforms: only land on them when falling onto the top edge.
            if (vy < 0) return null;
            for (const pl of this.plats) {
                if (x + w > pl.x && x < pl.x + pl.w && y + h > pl.y && y + h < pl.y + pl.h + 18) return pl;
            }
            return null;
        }

        update(dt) {
            this.anim += dt;
            this.fx.update(dt);
            const players = [this.p1, this.p2].filter(Boolean);

            for (const p of players) {
                if (p.dead) continue;
                const i = p.id === 1 ? this.E.input.p1 : this.E.input.p2;
                if (p.inv > 0) p.inv -= dt;

                p.vx = 0;
                const spd = 220 * this.D;
                if (i.left) { p.vx = -spd; p.dir = -1; }
                if (i.right) { p.vx = spd; p.dir = 1; }
                // Aim: up while holding up, down while airborne + down.
                p.aim = i.up ? -1 : (i.down && !p.gr ? 1 : 0);
                if (i.up && p.gr && !i.left && !i.right) p.aim = -1;

                // Jump on rising edge of `up` so holding up to aim doesn't bunny-hop.
                if (i.up && p.gr && !p._upHeld) { p.vy = -580; p.gr = false; Sound.jump(); }
                p._upHeld = i.up;

                p.vy += CFG.GRAVITY * dt;
                p.x += p.vx * dt;
                const prevBottom = p.y + p.h;
                p.y += p.vy * dt;

                // Ground
                if (p.y + p.h > this.groundY) { p.y = this.groundY - p.h; p.vy = 0; p.gr = true; }
                else {
                    const pl = this.platAt(p.x, p.y, p.w, p.h, p.vy);
                    if (pl && prevBottom <= pl.y + 6) { p.y = pl.y - p.h; p.vy = 0; p.gr = true; }
                    else if (p.vy !== 0) p.gr = false;
                }

                p.x = Math.max(this.cam, Math.min(this.stageLen - p.w, p.x));
                p.animT += dt;
                if (p.animT > 0.1) { p.animT = 0; p.frame = (p.frame + 1) % 4; }

                // Shoot
                if (p.cd > 0) p.cd -= dt;
                if (i.action && p.cd <= 0) {
                    const speed = 620;
                    const vx = p.aim === 0 ? p.dir * speed : p.dir * speed * 0.7;
                    const vy = p.aim * speed * (p.aim === 0 ? 0 : 0.9);
                    this.bullets.push({ x: p.x + (p.dir > 0 ? p.w : -8), y: p.y + 14, w: 10, h: 4, vx, vy, own: p.id });
                    p.cd = 0.14;
                    Sound.shoot();
                    this.fx.emit(p.x + (p.dir > 0 ? p.w : 0), p.y + 15, P.YELLOW, 3, 90, 0.16, 0);
                }
            }

            // ── Bullets: move, cull, resolve — filter, never splice mid-loop ──
            for (const b of this.bullets) {
                b.x += b.vx * dt;
                b.y += b.vy * dt;
            }
            this.bullets = this.bullets.filter(b =>
                !b.dead && b.x > this.cam - 60 && b.x < this.cam + W + 60 && b.y > -40 && b.y < H + 40);

            this.updateEnemies(dt, players);
            this.updateBoss(dt, players);

            // Bullets vs players
            for (const b of this.bullets) {
                if (b.own !== 0) continue;
                for (const p of players) {
                    if (p.dead || p.inv > 0 || !Ren.hit(b, p)) continue;
                    b.dead = true;
                    p.inv = 1.6;
                    this.fx.emit(p.x + 10, p.y + 20, P.RED, 14, 240, 0.5);
                    if (!this.loseLife()) return;
                }
            }
            this.bullets = this.bullets.filter(b => !b.dead);

            // Camera
            const alive = players.filter(p => !p.dead);
            if (alive.length) {
                const lead = Math.max(...alive.map(p => p.x));
                const target = this.boss ? this.bossX - W + 120 : lead - 260;
                this.cam = Math.max(this.cam, Math.max(0, Math.min(this.stageLen - W, target)));
            }

            if (!this.boss && !this.bossWarned && this.cam > this.bossX - W - 40) {
                this.bossWarned = true;
                this.spawnBoss();
            }
        }

        updateEnemies(dt, players) {
            const target = players.find(p => !p.dead);
            for (const e of this.enemies) {
                if (!e.alive) continue;
                const onScreen = e.x > this.cam - 120 && e.x < this.cam + W + 120;
                if (!onScreen) continue;

                if (e.type === 'soldier') {
                    e.x += e.vx * dt;
                    if (e.x < this.cam + 20) e.vx = Math.abs(e.vx);
                    if (e.x > this.cam + W - 40) e.vx = -Math.abs(e.vx);
                } else if (e.type === 'drone') {
                    e.ph += dt * 2.2;
                    e.x += e.vx * dt;
                    e.y = e.baseY + Math.sin(e.ph) * 40;
                    if (e.x < this.cam - 100) e.x = this.cam + W + 60;
                }

                // Fire at the player
                e.fireT -= dt;
                if (e.fireT <= 0 && target) {
                    e.fireT = this.pick([2.1, 1.5, 1.05]) / this.D;
                    const cx = e.x + e.w / 2, cy = e.y + e.h / 2;
                    const ang = Math.atan2(target.y + 20 - cy, target.x + 10 - cx);
                    const sp = this.pick([260, 320, 395]);
                    this.bullets.push({
                        x: cx, y: cy, w: 8, h: 8,
                        vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, own: 0
                    });
                }

                // Take player fire
                for (const b of this.bullets) {
                    if (b.own === 0 || b.dead || !Ren.hit(b, e)) continue;
                    b.dead = true;
                    e.hp--;
                    this.fx.emit(b.x, b.y, P.ORANGE, 5, 140, 0.25);
                    if (e.hp <= 0) {
                        e.alive = false;
                        this.addScore(b.own, e.type === 'turret' ? 200 : 100);
                        this.fx.burst(e.x + e.w / 2, e.y + e.h / 2, [P.ORANGE, P.YELLOW, P.RED], 18, 260, 0.6);
                        Sound.explosion();
                    } else {
                        Sound.hit();
                    }
                }

                // Body contact
                for (const p of players) {
                    if (p.dead || p.inv > 0 || !Ren.hit(p, e)) continue;
                    p.inv = 1.6;
                    if (!this.loseLife()) return;
                }
            }
            this.bullets = this.bullets.filter(b => !b.dead);
        }

        spawnBoss() {
            const hp = this.pick([50, 75, 105]) + this.level * 14;
            this.boss = {
                x: this.bossX, y: 150, w: 112, h: 170,
                hp, maxHp: hp, phase: 1, t: 0, hurt: 0, vy: 50, minionT: 0
            };
            Sound.bossWarn();
            UI.toast('⚠ WARNING: BATTLE TANK', 'error');
        }

        updateBoss(dt, players) {
            const b = this.boss;
            if (!b) return;
            b.t += dt;
            if (b.hurt > 0) b.hurt -= dt;
            if (b.hp <= b.maxHp * 0.5 && b.phase === 1) {
                b.phase = 2;
                Sound.bossWarn();
                UI.toast('BOSS ENRAGED!', 'error');
            }

            // Hover up and down
            b.y += b.vy * dt;
            if (b.y < 110 || b.y > 210) b.vy *= -1;

            const target = players.find(p => !p.dead);
            const fireGap = (b.phase === 2 ? this.pick([0.8, 0.6, 0.42]) : this.pick([1.3, 0.95, 0.7])) / this.D;
            if (b.t > fireGap && target) {
                b.t = 0;
                const cx = b.x + 10, cy = b.y + b.h / 2;
                const base = Math.atan2(target.y + 20 - cy, target.x - cx);
                const spread = b.phase === 2 ? [-0.35, -0.12, 0.12, 0.35] : [-0.2, 0, 0.2];
                for (const off of spread) {
                    const sp = this.pick([250, 310, 380]);
                    this.bullets.push({
                        x: cx, y: cy, w: 12, h: 12,
                        vx: Math.cos(base + off) * sp, vy: Math.sin(base + off) * sp, own: 0
                    });
                }
                Sound.shoot();
            }

            // Phase 2 calls in drones
            if (b.phase === 2) {
                b.minionT -= dt;
                if (b.minionT <= 0) {
                    b.minionT = 3 / this.D;
                    this.enemies.push({
                        type: 'drone', x: b.x - 40, y: 130, baseY: 130, w: 30, h: 20,
                        hp: 3, ph: 0, vx: -160 * this.D, fireT: 0.8, alive: true
                    });
                }
            }

            // Take damage
            for (const bl of this.bullets) {
                if (bl.own === 0 || bl.dead || !Ren.hit(bl, b)) continue;
                bl.dead = true;
                b.hp--;
                b.hurt = 0.12;
                this.fx.emit(bl.x, bl.y, P.YELLOW, 6, 180, 0.3);
                Sound.bossHit();
                if (b.hp <= 0) {
                    this.fx.burst(b.x + b.w / 2, b.y + b.h / 2, [P.ORANGE, P.YELLOW, P.RED, P.WHITE], 60, 400, 1.0);
                    Sound.bossDie();
                    UI.shake(12);
                    this.addScore(bl.own, 5000);
                    this.boss = null;
                    setTimeout(() => {
                        if (this.state !== 'PLAYING') return;
                        this.nextLevel();
                        this.buildStage();
                        this.spawnPlayers();
                        this.cam = 0;
                    }, 900);
                    return;
                }
            }
            this.bullets = this.bullets.filter(bl => !bl.dead);

            // Body contact
            for (const p of players) {
                if (p.dead || p.inv > 0 || !Ren.hit(p, b)) continue;
                p.inv = 1.6;
                if (!this.loseLife()) return;
            }
        }

        draw(ctx) {
            // Jungle backdrop
            R(ctx, 0, 0, W, H, '#0a1f10');
            Ren.dither(ctx, 0, 0, W, 200, '#0a1f10', '#123018', 8);
            ctx.save();
            ctx.translate(-Math.round(this.cam * 0.4) % 200 - 200, 0);
            for (let i = 0; i < 7; i++) {
                const tx = i * 200;
                R(ctx, tx + 40, 200, 18, 200, '#123018');
                R(ctx, tx + 10, 170, 80, 40, '#18401f');
                R(ctx, tx + 24, 150, 52, 26, '#1e4a26');
            }
            ctx.restore();

            ctx.save();
            ctx.translate(-Math.round(this.cam), 0);

            // Ground
            R(ctx, this.cam, this.groundY, W, H - this.groundY, '#2a1f12');
            R(ctx, this.cam, this.groundY, W, 6, '#3d5a28');
            for (let gx = Math.floor(this.cam / 40) * 40; gx < this.cam + W; gx += 40) {
                R(ctx, gx, this.groundY + 16, 18, 5, '#1d1509');
                R(ctx, gx + 22, this.groundY + 34, 14, 5, '#1d1509');
            }

            // Platforms
            for (const pl of this.plats) {
                if (pl.x + pl.w < this.cam - 40 || pl.x > this.cam + W + 40) continue;
                R(ctx, pl.x, pl.y, pl.w, pl.h, P.GRAY);
                R(ctx, pl.x, pl.y, pl.w, 4, P.LTGRAY);
                R(ctx, pl.x, pl.y + pl.h - 3, pl.w, 3, P.DKGRAY);
            }

            // Enemies
            for (const e of this.enemies) {
                if (!e.alive || e.x < this.cam - 60 || e.x > this.cam + W + 60) continue;
                if (e.type === 'soldier') {
                    panel(ctx, e.x + 2, e.y, 18, 7, P.DKRED, 0.3, 0.3);
                    R(ctx, e.x + 5, e.y + 6, 12, 7, P.SKIN);
                    R(ctx, e.x + 7, e.y + 8, 3, 2, P.VOID);
                    panel(ctx, e.x + 2, e.y + 13, 18, 16, P.DKRED, 0.25, 0.35);
                    R(ctx, e.x + 5, e.y + 16, 12, 8, darken(P.DKRED, 0.2));
                    R(ctx, e.x + 4, e.y + 29, 6, 15, P.DKGRAY);
                    R(ctx, e.x + 12, e.y + 29, 6, 15, P.DKGRAY);
                    R(ctx, e.x + 4, e.y + 41, 6, 3, P.VOID);
                    R(ctx, e.x + 12, e.y + 41, 6, 3, P.VOID);
                    R(ctx, e.x - 9, e.y + 15, 11, 5, P.DKGRAY);
                    R(ctx, e.x - 9, e.y + 15, 11, 2, P.GRAY);
                } else if (e.type === 'turret') {
                    panel(ctx, e.x, e.y + 18, 34, 16, P.DKGRAY, 0.25, 0.3);
                    for (let i = 0; i < 5; i++) R(ctx, e.x + 3, e.y + 21 + i * 2, 28, 1, 'rgba(0,0,0,0.3)');
                    panel(ctx, e.x + 6, e.y + 4, 22, 16, P.GRAY, 0.35, 0.3);
                    const tPulse = Math.floor(this.anim * 6) % 2;
                    R(ctx, e.x + 10, e.y + 8, 14, 8, tPulse ? P.RED : darken(P.RED, 0.3));
                    R(ctx, e.x + 12, e.y + 10, 5, 3, P.ORANGE);
                    R(ctx, e.x - 9, e.y + 10, 13, 6, P.LTGRAY);
                    R(ctx, e.x - 9, e.y + 10, 13, 2, P.WHITE);
                } else {
                    const wy = Math.floor(this.anim * 8) % 2 ? -2 : 2;
                    panel(ctx, e.x + 4, e.y + 4, 22, 12, P.GRAY, 0.35, 0.3);
                    R(ctx, e.x + 9, e.y + 7, 12, 6, '#0af0ff');
                    R(ctx, e.x + 11, e.y + 8, 3, 2, P.WHITE);
                    R(ctx, e.x + 6, e.y + 2 + wy, 6, 3, P.DKGRAY);
                    R(ctx, e.x + 20, e.y + 2 + wy, 6, 3, P.DKGRAY);
                    const bl = Math.floor(this.anim * 8) % 2;
                    R(ctx, e.x, e.y + 8, 6, 4, bl ? P.RED : P.DKRED);
                    R(ctx, e.x + 24, e.y + 8, 6, 4, bl ? P.RED : P.DKRED);
                }
                // Tiny health pip
                if (e.hp > 0) R(ctx, e.x, e.y - 6, e.w, 3, P.RED);
            }

            if (this.boss) this.drawBoss(ctx, this.boss);

            // Bullets
            for (const b of this.bullets) {
                if (b.own > 0) {
                    R(ctx, b.x, b.y, b.w, b.h, P.YELLOW);
                    R(ctx, b.x, b.y + 1, b.w - 3, b.h - 2, P.WHITE);
                } else {
                    R(ctx, b.x, b.y, b.w, b.h, P.RED);
                    R(ctx, b.x + 2, b.y + 2, b.w - 4, b.h - 4, P.ORANGE);
                }
            }

            // Players
            [this.p1, this.p2].forEach(p => {
                if (!p || p.dead) return;
                if (p.inv > 0 && Math.floor(p.inv * 12) % 2) return;
                this.drawSoldier(ctx, p);
            });

            this.fx.draw(ctx);
            ctx.restore();

            drawHUD(ctx, this);
            if (this.boss) drawBossBar(ctx, 'BATTLE TANK', this.boss.hp, this.boss.maxHp);
        }

        drawSoldier(ctx, p) {
            const c = p.id === 1 ? P.BLUE : P.RED;
            const x = p.x, y = p.y;
            const step = p.gr && Math.abs(p.vx) > 1 ? p.frame % 2 : 0;
            const fwd = p.dir > 0;

            // Helmet — domed with a strap and a rim highlight
            panel(ctx, x + 2, y, 16, 7, '#2f4f2f', 0.3, 0.3);
            R(ctx, x + 2, y, 16, 2, lighten('#2f4f2f', 0.3));
            R(ctx, x + 3, y + 7, 14, 2, '#1c2f1c');
            // Face
            R(ctx, x + 4, y + 6, 12, 8, P.SKIN);
            R(ctx, fwd ? x + 12 : x + 5, y + 8, 3, 2, P.VOID);
            R(ctx, fwd ? x + 6 : x + 8, y + 11, 4, 2, darken(P.SKIN, 0.2));
            // Vest — armor plating with a chest light
            panel(ctx, x + 1, y + 13, 18, 16, c, 0.35, 0.3);
            R(ctx, x + 5, y + 16, 10, 8, '#2f4f2f');
            R(ctx, x + 9, y + 18, 3, 3, lighten(c, 0.5));
            R(ctx, x + 2, y + 26, 16, 2, darken(c, 0.3));
            // Legs — shaded fatigues
            panel(ctx, x + 3 + step * 2, y + 29, 6, 15, '#2f4f2f', 0.25, 0.3);
            panel(ctx, x + 11 - step * 2, y + 29, 6, 15, '#2f4f2f', 0.25, 0.3);
            R(ctx, x + 2 + step * 2, y + 41, 8, 3, P.VOID);
            R(ctx, x + 10 - step * 2, y + 41, 8, 3, P.VOID);
            // Rifle — barrel + stock + foregrip, points where you're aiming
            const gx = fwd ? x + 18 : x - 12;
            if (p.aim === -1) {
                R(ctx, x + 8, y - 12, 5, 16, P.DKGRAY);
                R(ctx, x + 6, y - 13, 9, 3, '#1a1a1a');
            } else if (p.aim === 1) {
                R(ctx, x + 8, y + 40, 5, 14, P.DKGRAY);
                R(ctx, x + 6, y + 51, 9, 3, '#1a1a1a');
            } else {
                R(ctx, gx, y + 16, 14, 5, P.DKGRAY);
                R(ctx, fwd ? gx + 12 : gx - 2, y + 15, 3, 7, '#1a1a1a');
                R(ctx, gx, y + 16, 14, 1, lighten(P.DKGRAY, 0.3));
            }
        }

        drawBoss(ctx, b) {
            const flash = b.hurt > 0;
            const hull = flash ? P.WHITE : (b.phase === 2 ? '#7a1a1a' : P.DKGRAY);
            const trim = flash ? P.LTGRAY : (b.phase === 2 ? P.RED : P.GRAY);

            // Hull with beveled top/bottom trim bands
            panel(ctx, b.x, b.y, b.w, b.h, hull, 0.2, 0.3);
            panel(ctx, b.x, b.y, b.w, 8, trim, 0.35, 0.3);
            panel(ctx, b.x, b.y + b.h - 8, b.w, 8, trim, 0.2, 0.35);
            // Rivets along the trim
            for (let i = 0; i < 6; i++) { R(ctx, b.x + 6 + i * (b.w - 12) / 5, b.y + 3, 2, 2, P.DKGRAY); R(ctx, b.x + 6 + i * (b.w - 12) / 5, b.y + b.h - 5, 2, 2, P.DKGRAY); }
            // Treads — individual links, not a flat bar
            for (let i = 0; i < 5; i++) {
                const ty = b.y + 18 + i * 30;
                R(ctx, b.x + 6, ty, b.w - 12, 6, P.VOID);
                for (let lx = 0; lx < b.w - 12; lx += 8) R(ctx, b.x + 6 + lx, ty + 1, 5, 4, '#2a2a30');
            }
            // Core eye — layered glow rings
            const pulse = Math.floor(this.anim * 6) % 2;
            R(ctx, b.x + 22, b.y + 54, 64, 46, P.VOID);
            R(ctx, b.x + 26, b.y + 58, 56, 38, darken(pulse ? P.RED : P.ORANGE, 0.3));
            R(ctx, b.x + 28, b.y + 60, 52, 34, pulse ? P.RED : P.ORANGE);
            R(ctx, b.x + 34, b.y + 65, 40, 24, lighten(pulse ? P.RED : P.ORANGE, 0.2));
            R(ctx, b.x + 40, b.y + 70, 28, 16, P.YELLOW);
            R(ctx, b.x + 46, b.y + 74, 12, 6, P.WHITE);
            // Cannon — barrel with a muzzle ring
            panel(ctx, b.x - 22, b.y + b.h / 2 - 9, 26, 18, P.GRAY, 0.3, 0.35);
            R(ctx, b.x - 26, b.y + b.h / 2 - 6, 8, 12, P.DKGRAY);
            R(ctx, b.x - 28, b.y + b.h / 2 - 4, 3, 8, '#1a1a1a');
            // Spikes on phase 2
            if (b.phase === 2) {
                for (let i = 0; i < 5; i++) {
                    R(ctx, b.x + b.w, b.y + 14 + i * 32, 12, 10, P.RED);
                    R(ctx, b.x + b.w, b.y + 14 + i * 32, 4, 10, lighten(P.RED, 0.3));
                }
            }
        }
    }

    // ═══════════════════════════════════════════════════════════
    // 3 · SNAKE — "NEON SNAKE"
    // ═══════════════════════════════════════════════════════════
    const GRID = 20, COLS = 32, ROWS = 24;

    class SnakeGame extends Game {
        constructor(e) { super(e); this.name = 'NEON SNAKE'; this.musicPattern = [196, 233, 262, 233]; }

        reset() {
            this.fx = new Particles();
            this.buildBoard();
            this.eaten = 0;
            this.anim = 0;
        }

        buildBoard() {
            this.p1 = { b: [{ x: 8, y: 12 }, { x: 7, y: 12 }, { x: 6, y: 12 }], d: { x: 1, y: 0 }, nd: { x: 1, y: 0 }, dead: false };
            this.p2 = this.is2P
                ? { b: [{ x: 24, y: 12 }, { x: 25, y: 12 }, { x: 26, y: 12 }], d: { x: -1, y: 0 }, nd: { x: -1, y: 0 }, dead: false }
                : null;
            this.walls = this.buildWalls();
            this.food = this.placeFood();
            this.bonus = null;
            this.bonusT = 0;
            this.tick = 0;
            // Step interval shrinks with difficulty and level — this is the ramp.
            this.stepTime = Math.max(0.055, (0.14 - (this.level - 1) * 0.008) / this.D);
            this.guardian = this.level >= 3 ? this.spawnGuardian() : null;
        }

        buildWalls() {
            const walls = [];
            const n = Math.max(0, this.level - 1) * 2;
            for (let i = 0; i < n; i++) {
                const horiz = Math.random() < 0.5;
                const len = 4 + Math.floor(Math.random() * 5);
                let x = 3 + Math.floor(Math.random() * (COLS - 8));
                let y = 3 + Math.floor(Math.random() * (ROWS - 8));
                for (let k = 0; k < len; k++) {
                    const wx = horiz ? x + k : x;
                    const wy = horiz ? y : y + k;
                    // Keep the spawn lanes clear.
                    if (wy === 12 && wx > 4 && wx < 28) continue;
                    walls.push({ x: wx, y: wy });
                }
            }
            return walls;
        }

        spawnGuardian() {
            Sound.bossWarn();
            UI.toast('⚠ THE GUARDIAN AWAKENS', 'error');
            return {
                b: [{ x: 16, y: 2 }, { x: 16, y: 1 }, { x: 16, y: 0 }],
                d: { x: 0, y: 1 },
                moveEvery: Math.max(1, 4 - Math.floor(this.level / 2)),
                counter: 0
            };
        }

        placeFood() {
            let spot, guard = 0;
            do {
                spot = { x: Math.floor(Math.random() * COLS), y: Math.floor(Math.random() * ROWS) };
                guard++;
            } while (guard < 200 && this.occupied(spot.x, spot.y));
            return spot;
        }

        occupied(x, y) {
            if (this.walls.some(w => w.x === x && w.y === y)) return true;
            if (this.p1 && this.p1.b.some(s => s.x === x && s.y === y)) return true;
            if (this.p2 && this.p2.b.some(s => s.x === x && s.y === y)) return true;
            if (this.guardian && this.guardian.b.some(s => s.x === x && s.y === y)) return true;
            return false;
        }

        respawn() {
            // Reset the board but keep score and level.
            this.buildBoard();
        }

        readDir(snake, inp) {
            // Queue the turn; apply on the next step so fast taps can't reverse.
            if (inp.left && snake.d.x !== 1) snake.nd = { x: -1, y: 0 };
            else if (inp.right && snake.d.x !== -1) snake.nd = { x: 1, y: 0 };
            else if (inp.up && snake.d.y !== 1) snake.nd = { x: 0, y: -1 };
            else if (inp.down && snake.d.y !== -1) snake.nd = { x: 0, y: 1 };
        }

        update(dt) {
            this.anim += dt;
            this.fx.update(dt);
            this.readDir(this.p1, this.E.input.p1);
            if (this.p2) this.readDir(this.p2, this.E.input.p2);

            if (this.bonus) {
                this.bonusT -= dt;
                if (this.bonusT <= 0) this.bonus = null;
            }

            this.tick += dt;
            if (this.tick < this.stepTime) return;
            this.tick = 0;

            this.stepSnake(this.p1, 1);
            if (this.p2) this.stepSnake(this.p2, 2);
            this.stepGuardian();

            const allDead = this.p1.dead && (!this.p2 || this.p2.dead);
            if (allDead) this.loseLife();
        }

        stepSnake(s, playerNum) {
            if (s.dead) return;
            s.d = s.nd;
            const head = { x: s.b[0].x + s.d.x, y: s.b[0].y + s.d.y };

            const hitWall = head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS;
            const hitBlock = this.walls.some(w => w.x === head.x && w.y === head.y);
            const hitSelf = s.b.some(seg => seg.x === head.x && seg.y === head.y);
            const other = playerNum === 1 ? this.p2 : this.p1;
            const hitOther = other && !other.dead && other.b.some(seg => seg.x === head.x && seg.y === head.y);
            const hitGuardian = this.guardian && this.guardian.b.some(seg => seg.x === head.x && seg.y === head.y);

            if (hitWall || hitBlock || hitSelf || hitOther || hitGuardian) {
                s.dead = true;
                this.fx.emit(s.b[0].x * GRID + 10, s.b[0].y * GRID + 10, P.RED, 18, 260, 0.6, 120);
                Sound.explosion();
                return;
            }

            s.b.unshift(head);

            if (head.x === this.food.x && head.y === this.food.y) {
                this.addScore(playerNum, 10 * this.level);
                this.eaten++;
                this.fx.emit(head.x * GRID + 10, head.y * GRID + 10, P.RED, 12, 200, 0.45, 60);
                Sound.coin();
                this.food = this.placeFood();
                // Rare golden apple: big points + a life.
                if (!this.bonus && Math.random() < 0.18) {
                    this.bonus = this.placeFood();
                    this.bonusT = 6;
                }
                // Every 5 apples the board gets harder.
                if (this.eaten % 5 === 0) {
                    this.nextLevel();
                    this.walls = this.buildWalls();
                    this.stepTime = Math.max(0.055, (0.14 - (this.level - 1) * 0.008) / this.D);
                    if (this.level >= 3 && !this.guardian) this.guardian = this.spawnGuardian();
                    else if (this.guardian) this.guardian.moveEvery = Math.max(1, 4 - Math.floor(this.level / 2));
                }
            } else if (this.bonus && head.x === this.bonus.x && head.y === this.bonus.y) {
                this.addScore(playerNum, 250);
                this.fx.burst(head.x * GRID + 10, head.y * GRID + 10, [P.GOLD, P.YELLOW, P.WHITE], 24, 280, 0.7);
                this.bonus = null;
                this.gainLife();
            } else {
                s.b.pop();
            }
        }

        /** The Guardian hunts the nearest snake head. */
        stepGuardian() {
            const g = this.guardian;
            if (!g) return;
            g.counter++;
            if (g.counter < g.moveEvery) return;
            g.counter = 0;

            const targets = [this.p1, this.p2].filter(s => s && !s.dead);
            if (!targets.length) return;
            const head = g.b[0];
            const t = targets.reduce((a, s) =>
                Math.hypot(s.b[0].x - head.x, s.b[0].y - head.y) < Math.hypot(a.b[0].x - head.x, a.b[0].y - head.y) ? s : a);

            const dx = Math.sign(t.b[0].x - head.x);
            const dy = Math.sign(t.b[0].y - head.y);
            // Move on the axis with the larger gap, avoiding walls where possible.
            let step = Math.abs(t.b[0].x - head.x) > Math.abs(t.b[0].y - head.y)
                ? { x: dx, y: 0 } : { x: 0, y: dy };
            let nx = head.x + step.x, ny = head.y + step.y;
            if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS ||
                this.walls.some(w => w.x === nx && w.y === ny)) {
                step = step.x ? { x: 0, y: dy || 1 } : { x: dx || 1, y: 0 };
                nx = head.x + step.x; ny = head.y + step.y;
            }
            if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) return;

            g.d = step;
            g.b.unshift({ x: nx, y: ny });
            const maxLen = 3 + Math.floor(this.level / 2);
            while (g.b.length > maxLen) g.b.pop();

            // Guardian catching a head is fatal.
            for (const s of targets) {
                if (s.b[0].x === nx && s.b[0].y === ny) {
                    s.dead = true;
                    this.fx.emit(nx * GRID + 10, ny * GRID + 10, P.MAGENTA, 20, 280, 0.6, 100);
                    Sound.explosion();
                }
            }
            // It eats food too, forcing you to compete for it.
            if (this.food.x === nx && this.food.y === ny) this.food = this.placeFood();
        }

        draw(ctx) {
            R(ctx, 0, 0, W, H, '#080814');
            // Grid
            ctx.fillStyle = 'rgba(0,255,120,0.05)';
            for (let x = 0; x <= COLS; x++) ctx.fillRect(x * GRID, 0, 1, H);
            for (let y = 0; y <= ROWS; y++) ctx.fillRect(0, y * GRID, W, 1);

            // Walls
            for (const w of this.walls) {
                Ren.bevel(ctx, w.x * GRID, w.y * GRID, GRID, GRID, P.DKGRAY, P.GRAY, P.VOID);
            }

            // Food — pulses on a 4-frame cycle
            const pulse = Math.floor(this.anim * 8) % 4;
            const fs = [16, 18, 20, 18][pulse];
            const fo = (GRID - fs) / 2;
            R(ctx, this.food.x * GRID + fo, this.food.y * GRID + fo, fs, fs, P.RED);
            R(ctx, this.food.x * GRID + fo + 3, this.food.y * GRID + fo + 3, 4, 4, P.PINK);
            R(ctx, this.food.x * GRID + 9, this.food.y * GRID - 2, 3, 6, P.GREEN);

            // Golden bonus
            if (this.bonus) {
                const blink = Math.floor(this.bonusT * 6) % 2 || this.bonusT > 2;
                if (blink) {
                    R(ctx, this.bonus.x * GRID + 1, this.bonus.y * GRID + 1, 18, 18, P.GOLD);
                    R(ctx, this.bonus.x * GRID + 4, this.bonus.y * GRID + 4, 5, 5, P.WHITE);
                }
            }

            // Guardian
            if (this.guardian) {
                this.guardian.b.forEach((seg, i) => {
                    const c = i === 0 ? P.MAGENTA : P.PURPLE;
                    R(ctx, seg.x * GRID + 1, seg.y * GRID + 1, 18, 18, c);
                    if (i === 0) {
                        R(ctx, seg.x * GRID + 4, seg.y * GRID + 5, 4, 5, P.YELLOW);
                        R(ctx, seg.x * GRID + 12, seg.y * GRID + 5, 4, 5, P.YELLOW);
                    }
                });
            }

            this.drawSnake(ctx, this.p1, P.LIME, P.GREEN);
            this.drawSnake(ctx, this.p2, P.CYAN, P.BLUE);

            this.fx.draw(ctx);
            drawHUD(ctx, this, 'LEN ' + this.p1.b.length);
        }

        drawSnake(ctx, s, headC, bodyC) {
            if (!s || s.dead) return;
            s.b.forEach((seg, i) => {
                const x = seg.x * GRID, y = seg.y * GRID;
                if (i === 0) {
                    R(ctx, x + 1, y + 1, 18, 18, headC);
                    // Eyes look in the direction of travel.
                    const ex = s.d.x, ey = s.d.y;
                    R(ctx, x + 5 + ex * 3, y + 5 + ey * 3, 4, 4, P.VOID);
                    R(ctx, x + 11 + ex * 3, y + 5 + ey * 3, 4, 4, P.VOID);
                } else {
                    R(ctx, x + 2, y + 2, 16, 16, i % 2 ? bodyC : headC);
                    R(ctx, x + 6, y + 6, 8, 8, bodyC);
                }
            });
        }
    }

    // ═══════════════════════════════════════════════════════════
    // 4 · PONG
    // ═══════════════════════════════════════════════════════════
    class PongGame extends Game {
        constructor(e) { super(e); this.name = 'PONG'; this.musicPattern = null; }

        reset() {
            this.fx = new Particles();
            this.padH = 100;
            this.y1 = H / 2 - this.padH / 2;
            this.y2 = H / 2 - this.padH / 2;
            this.trail = [];
            this.rally = 0;
            this.serveDelay = 1.0;
            this.launchBall(Math.random() < 0.5 ? -1 : 1);
            this.anim = 0;
        }

        launchBall(dir) {
            const speed = this.ramp(280, 6, 460);
            this.b = {
                x: W / 2 - 5, y: H / 2 - 5, w: 10, h: 10,
                vx: dir * speed,
                vy: (Math.random() * 2 - 1) * speed * 0.5
            };
            this.serveDelay = 0.9;
        }

        respawn() {
            // Paddle grows back a little as a mercy on life loss.
            this.padH = Math.min(100, this.padH + 10);
            this.launchBall(-1);
        }

        update(dt) {
            this.anim += dt;
            this.fx.update(dt);
            const padSpeed = 420 * this.D;

            // P1
            if (this.E.input.p1.up) this.y1 -= padSpeed * dt;
            if (this.E.input.p1.down) this.y1 += padSpeed * dt;
            this.y1 = Math.max(0, Math.min(H - this.padH, this.y1));

            // P2 — human or CPU
            if (this.is2P) {
                if (this.E.input.p2.up) this.y2 -= padSpeed * dt;
                if (this.E.input.p2.down) this.y2 += padSpeed * dt;
            } else {
                // CPU tracking sharpens with difficulty and level, but stays beatable:
                // it only reacts once the ball is heading its way.
                const react = (this.pick([2.4, 4.0, 6.0]) + this.level * 0.4);
                const aim = this.b.vx > 0 ? this.b.y - this.padH / 2 + 5 : H / 2 - this.padH / 2;
                this.y2 += (aim - this.y2) * Math.min(1, react * dt);
            }
            this.y2 = Math.max(0, Math.min(H - this.padH, this.y2));

            if (this.serveDelay > 0) { this.serveDelay -= dt; return; }

            this.b.x += this.b.vx * dt;
            this.b.y += this.b.vy * dt;

            this.trail.push({ x: this.b.x, y: this.b.y, life: 0.22 });
            this.trail = this.trail.filter(t => (t.life -= dt) > 0);

            // Walls
            if (this.b.y <= 0) { this.b.y = 0; this.b.vy = Math.abs(this.b.vy); Sound.beep(660, 0.04); }
            if (this.b.y >= H - 10) { this.b.y = H - 10; this.b.vy = -Math.abs(this.b.vy); Sound.beep(660, 0.04); }

            // Paddles — angle depends on where it strikes, speed creeps up per rally
            const p1r = { x: 16, y: this.y1, w: 14, h: this.padH };
            const p2r = { x: W - 30, y: this.y2, w: 14, h: this.padH };
            if (this.b.vx < 0 && Ren.hit(this.b, p1r)) this.bounce(p1r, 1);
            if (this.b.vx > 0 && Ren.hit(this.b, p2r)) this.bounce(p2r, -1);

            // Scoring
            if (this.b.x < -20) {
                this.addScore(2, 1);
                this.fx.burst(0, this.b.y, [P.RED, P.ORANGE], 20, 260, 0.6);
                this.concede();
            } else if (this.b.x > W + 20) {
                this.addScore(1, 1);
                this.fx.burst(W, this.b.y, [P.CYAN, P.WHITE], 20, 260, 0.6);
                Sound.coin();
                this.rally = 0;
                // Match point can land on either side — check it after every score,
                // not just when the left edge (P1's goal line) concedes.
                if (this.is2P && (this.score.p1 >= 11 || this.score.p2 >= 11)) {
                    this.gameOver();
                    return;
                }
                // Winning a rally shrinks the CPU paddle advantage: level up at 5.
                if (this.score.p1 % 5 === 0) {
                    this.nextLevel();
                    this.padH = Math.max(50, this.padH - 8);
                }
                this.launchBall(-1);
            }
        }

        bounce(pad, dir) {
            const rel = ((this.b.y + 5) - (pad.y + this.padH / 2)) / (this.padH / 2);
            const speed = Math.min(700, Math.hypot(this.b.vx, this.b.vy) * 1.06 + 8);
            const angle = rel * 0.9;
            this.b.vx = dir * speed * Math.cos(angle);
            this.b.vy = speed * Math.sin(angle);
            this.b.x = dir > 0 ? pad.x + pad.w : pad.x - 10;
            this.rally++;
            this.fx.emit(this.b.x, this.b.y + 5, dir > 0 ? P.CYAN : P.MAGENTA, 6, 160, 0.3, 0);
            Sound.beep(420 + this.rally * 12, 0.05);
        }

        concede() {
            this.rally = 0;
            if (this.is2P) {
                this.launchBall(1);
                if (this.score.p2 >= 11 || this.score.p1 >= 11) this.gameOver();
            } else {
                // Solo: conceding costs a life.
                if (this.loseLife()) this.launchBall(1);
            }
        }

        draw(ctx) {
            R(ctx, 0, 0, W, H, '#0a0a18');
            // Centre net
            for (let y = 6; y < H; y += 24) R(ctx, W / 2 - 3, y, 6, 14, '#243048');

            // Big background score digits
            TXT(ctx, String(Math.floor(this.score.p1)), W / 2 - 110, 90, 48, 'rgba(60,188,252,0.22)', 'center', false);
            TXT(ctx, String(Math.floor(this.score.p2)), W / 2 + 110, 90, 48, 'rgba(248,120,248,0.22)', 'center', false);

            // Ball trail
            this.trail.forEach(t => {
                ctx.globalAlpha = t.life / 0.22 * 0.5;
                R(ctx, t.x, t.y, 10, 10, P.WHITE);
            });
            ctx.globalAlpha = 1;

            // Paddles
            Ren.bevel(ctx, 16, this.y1, 14, this.padH, P.CYAN, P.WHITE, P.BLUE);
            Ren.bevel(ctx, W - 30, this.y2, 14, this.padH, P.MAGENTA, P.PINK, P.PURPLE);

            // Ball
            R(ctx, this.b.x, this.b.y, 10, 10, P.WHITE);

            if (this.serveDelay > 0) {
                TXT(ctx, 'GET READY', W / 2, H / 2 + 60, 12, P.YELLOW, 'center');
            }
            if (this.rally > 4) {
                TXT(ctx, 'RALLY ' + this.rally, W / 2, H - 24, 10, P.LIME, 'center');
            }

            this.fx.draw(ctx);
            drawHUD(ctx, this, this.is2P ? 'FIRST TO 11' : 'CPU LV' + this.level);
        }
    }

    // ═══════════════════════════════════════════════════════════
    // 5 · TETRIS
    // ═══════════════════════════════════════════════════════════
    const PIECES = [
        { s: [[1, 1, 1, 1]], c: P.CYAN },
        { s: [[1, 1], [1, 1]], c: P.YELLOW },
        { s: [[0, 1, 0], [1, 1, 1]], c: P.PURPLE },
        { s: [[1, 0, 0], [1, 1, 1]], c: P.BLUE },
        { s: [[0, 0, 1], [1, 1, 1]], c: P.ORANGE },
        { s: [[0, 1, 1], [1, 1, 0]], c: P.GREEN },
        { s: [[1, 1, 0], [0, 1, 1]], c: P.RED }
    ];

    class TetrisGame extends Game {
        constructor(e) { super(e); this.name = 'TETRIS'; this.musicPattern = [330, 247, 262, 294, 262, 247, 220, 220]; }

        reset() {
            this.fx = new Particles();
            this.cols = 10; this.rows = 20; this.cs = 22;
            this.offX = Math.floor((W - this.cols * this.cs) / 2) - 60;
            this.offY = 20;
            this.grid = Array.from({ length: this.rows }, () => new Array(this.cols).fill(0));
            this.bag = [];
            this.next = this.pullPiece();
            this.hold = null;
            this.canHold = true;
            this.spawnPiece();
            this.dropT = 0;
            this.moveT = 0;
            this.lines = 0;
            this.combo = 0;
            this.clearFlash = [];
            this.anim = 0;
        }

        /** 7-bag randomiser — the real Tetris distribution, not pure random. */
        pullPiece() {
            if (!this.bag.length) {
                this.bag = [0, 1, 2, 3, 4, 5, 6];
                for (let i = this.bag.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]];
                }
            }
            const p = PIECES[this.bag.pop()];
            return { s: p.s.map(r => [...r]), c: p.c };
        }

        spawnPiece(from) {
            const src = from || this.next;
            if (!from) this.next = this.pullPiece();
            this.cur = { x: 3, y: 0, s: src.s.map(r => [...r]), c: src.c };
            this.canHold = true;
            if (this.collides(0, 0, this.cur.s)) this.topOut();
        }

        /** Topping out costs a life and clears space rather than ending instantly. */
        topOut() {
            this.fx.burst(W / 2, 120, [P.RED, P.ORANGE, P.WHITE], 40, 340, 0.8);
            if (this.loseLife()) {
                for (let y = 0; y < 6; y++) this.grid[y].fill(0);
                this.cur = { x: 3, y: 0, s: this.next.s.map(r => [...r]), c: this.next.c };
                this.next = this.pullPiece();
            }
        }

        respawn() { /* handled inline by topOut */ }

        collides(dx, dy, shape) {
            const s = shape || this.cur.s;
            for (let y = 0; y < s.length; y++) {
                for (let x = 0; x < s[y].length; x++) {
                    if (!s[y][x]) continue;
                    const nx = this.cur.x + x + dx;
                    const ny = this.cur.y + y + dy;
                    if (nx < 0 || nx >= this.cols || ny >= this.rows) return true;
                    if (ny >= 0 && this.grid[ny][nx]) return true;
                }
            }
            return false;
        }

        rotate() {
            const s = this.cur.s;
            const rotated = s[0].map((_, i) => s.map(r => r[i]).reverse());
            // Wall kicks: try in place, then nudge left/right.
            for (const kick of [0, -1, 1, -2, 2]) {
                if (!this.collides(kick, 0, rotated)) {
                    this.cur.s = rotated;
                    this.cur.x += kick;
                    Sound.beep(520, 0.03);
                    return;
                }
            }
        }

        get dropInterval() {
            // Falls faster with level and difficulty — the core ramp.
            const base = [0.74, 0.55, 0.38][this.DI];
            return Math.max(0.05, (base - (this.level - 1) * 0.055) / this.D);
        }

        update(dt) {
            this.anim += dt;
            this.fx.update(dt);
            this.clearFlash = this.clearFlash.filter(f => (f.t -= dt) > 0);

            const i = this.E.input.p1;

            // Horizontal movement with DAS-style repeat.
            this.moveT -= dt;
            if (this.moveT <= 0) {
                let moved = false;
                if (i.left && !this.collides(-1, 0)) { this.cur.x--; moved = true; }
                else if (i.right && !this.collides(1, 0)) { this.cur.x++; moved = true; }
                if (moved) this.moveT = 0.11;
            }
            if (!i.left && !i.right) this.moveT = 0;

            // Rotate on rising edge
            if (i.up && !this._upHeld) this.rotate();
            this._upHeld = i.up;

            // Hard drop on rising edge of action
            if (i.action && !this._actHeld) {
                let dist = 0;
                while (!this.collides(0, dist + 1)) dist++;
                this.cur.y += dist;
                this.addScore(1, dist * 2);
                this.lockPiece();
                Sound.hit();
            }
            this._actHeld = i.action;

            // Gravity / soft drop
            this.dropT += dt;
            const interval = i.down ? 0.03 : this.dropInterval;
            if (this.dropT >= interval) {
                this.dropT = 0;
                if (!this.collides(0, 1)) {
                    this.cur.y++;
                    if (i.down) this.addScore(1, 1);
                } else {
                    this.lockPiece();
                }
            }
        }

        lockPiece() {
            for (let y = 0; y < this.cur.s.length; y++) {
                for (let x = 0; x < this.cur.s[y].length; x++) {
                    if (!this.cur.s[y][x]) continue;
                    const gy = this.cur.y + y, gx = this.cur.x + x;
                    if (gy >= 0 && gy < this.rows && gx >= 0 && gx < this.cols) this.grid[gy][gx] = this.cur.c;
                }
            }
            this.clearLines();
            this.spawnPiece();
        }

        clearLines() {
            const full = [];
            for (let y = 0; y < this.rows; y++) if (this.grid[y].every(c => c)) full.push(y);

            if (!full.length) { this.combo = 0; return; }

            full.forEach(y => {
                this.clearFlash.push({ y, t: 0.22 });
                for (let x = 0; x < this.cols; x++) {
                    this.fx.emit(this.offX + x * this.cs + 10, this.offY + y * this.cs + 10,
                        this.grid[y][x], 3, 180, 0.4);
                }
            });

            this.grid = this.grid.filter((_, y) => !full.includes(y));
            while (this.grid.length < this.rows) this.grid.unshift(new Array(this.cols).fill(0));

            this.combo++;
            const base = [0, 100, 300, 500, 800][full.length] || 800;
            this.addScore(1, Math.floor(base * this.level * (1 + (this.combo - 1) * 0.5)));
            this.lines += full.length;
            Sound.coin();
            if (full.length === 4) { Sound.powerup(); UI.shake(6); }

            // Level every 10 lines — and on hard, a garbage row is pushed up with it.
            const target = Math.floor(this.lines / 10) + 1;
            while (this.E.level < target) {
                this.nextLevel();
                if (this.DI === 2) this.pushGarbage();
            }
        }

        /** Hard mode pressure: a near-solid row rises from the bottom. */
        pushGarbage() {
            const row = new Array(this.cols).fill(P.GRAY);
            row[Math.floor(Math.random() * this.cols)] = 0;
            this.grid.shift();
            this.grid.push(row);
            UI.toast('GARBAGE ROW!', 'error');
        }

        draw(ctx) {
            R(ctx, 0, 0, W, H, '#0a0a18');
            const { offX, offY, cs, cols, rows } = this;

            // Well
            R(ctx, offX - 6, offY - 6, cols * cs + 12, rows * cs + 12, P.DKGRAY);
            R(ctx, offX - 3, offY - 3, cols * cs + 6, rows * cs + 6, '#060610');
            ctx.fillStyle = 'rgba(255,255,255,0.04)';
            for (let x = 0; x <= cols; x++) ctx.fillRect(offX + x * cs, offY, 1, rows * cs);
            for (let y = 0; y <= rows; y++) ctx.fillRect(offX, offY + y * cs, cols * cs, 1);

            // Locked blocks
            for (let y = 0; y < rows; y++) {
                for (let x = 0; x < cols; x++) {
                    if (this.grid[y][x]) this.block(ctx, offX + x * cs, offY + y * cs, this.grid[y][x]);
                }
            }

            // Line-clear flash
            this.clearFlash.forEach(f => {
                ctx.globalAlpha = f.t / 0.22;
                R(ctx, offX, offY + f.y * cs, cols * cs, cs, P.WHITE);
                ctx.globalAlpha = 1;
            });

            // Ghost
            let gd = 0;
            while (!this.collides(0, gd + 1)) gd++;
            if (gd > 0) {
                ctx.globalAlpha = 0.22;
                this.forEachCell(this.cur, (gx, gy) =>
                    this.block(ctx, offX + gx * cs, offY + (gy + gd) * cs, this.cur.c));
                ctx.globalAlpha = 1;
            }

            // Active piece
            this.forEachCell(this.cur, (gx, gy) => {
                if (gy >= 0) this.block(ctx, offX + gx * cs, offY + gy * cs, this.cur.c);
            });

            // Side panel
            const px = offX + cols * cs + 24;
            TXT(ctx, 'NEXT', px, offY + 16, 10, P.CYAN);
            this.preview(ctx, this.next, px, offY + 28);
            TXT(ctx, 'LINES', px, offY + 130, 10, P.CYAN);
            TXT(ctx, String(this.lines).padStart(3, '0'), px, offY + 150, 12, P.WHITE);
            TXT(ctx, 'LEVEL', px, offY + 182, 10, P.CYAN);
            TXT(ctx, String(this.level).padStart(2, '0'), px, offY + 202, 12, P.WHITE);
            if (this.combo > 1) TXT(ctx, 'COMBO x' + this.combo, px, offY + 240, 9, P.YELLOW);
            TXT(ctx, ['EASY', 'NORMAL', 'HARD'][this.DI], px, offY + 270, 8, P.GRAY);
            TXT(ctx, 'SPACE=DROP', px, offY + 300, 7, P.DKGRAY);
            TXT(ctx, 'UP=ROTATE', px, offY + 316, 7, P.DKGRAY);

            // Lives + score on the left
            TXT(ctx, String(Math.floor(this.score.p1)).padStart(6, '0'), 12, 24, 11, P.WHITE);
            for (let i = 0; i < Math.min(this.E.lives, 8); i++) R(ctx, 12 + i * 14, 32, 10, 10, P.RED);

            this.fx.draw(ctx);
        }

        forEachCell(piece, fn) {
            for (let y = 0; y < piece.s.length; y++) {
                for (let x = 0; x < piece.s[y].length; x++) {
                    if (piece.s[y][x]) fn(piece.x + x, piece.y + y);
                }
            }
        }

        block(ctx, x, y, color) {
            const s = this.cs;
            R(ctx, x + 1, y + 1, s - 2, s - 2, color);
            R(ctx, x + 1, y + 1, s - 2, 3, 'rgba(255,255,255,0.45)');
            R(ctx, x + 1, y + 1, 3, s - 2, 'rgba(255,255,255,0.25)');
            R(ctx, x + 1, y + s - 5, s - 2, 4, 'rgba(0,0,0,0.35)');
            R(ctx, x + s - 5, y + 1, 4, s - 2, 'rgba(0,0,0,0.25)');
        }

        preview(ctx, piece, x, y) {
            const s = 16;
            piece.s.forEach((row, ry) => row.forEach((c, rx) => {
                if (!c) return;
                R(ctx, x + rx * s + 1, y + ry * s + 1, s - 2, s - 2, piece.c);
                R(ctx, x + rx * s + 1, y + ry * s + 1, s - 2, 2, 'rgba(255,255,255,0.4)');
            }));
        }
    }

    // ═══════════════════════════════════════════════════════════
    // 6 · BREAKOUT
    // ═══════════════════════════════════════════════════════════
    class BreakoutGame extends Game {
        constructor(e) { super(e); this.name = 'BREAKOUT'; this.musicPattern = [262, 330, 392, 330]; }

        reset() {
            this.fx = new Particles();
            this.padW = this.pick([120, 100, 84]);
            this.padX = (W - this.padW) / 2;
            this.balls = [];
            this.drops = [];
            this.boss = null;
            this.combo = 0;
            this.laser = 0;
            this.shots = [];
            this.buildField();
            this.serveBall();
            this.anim = 0;
        }

        buildField() {
            this.bricks = [];
            const rows = Math.min(8, 4 + Math.floor(this.level / 2) + this.DI);
            const cols = 10;
            const bw = 58, bh = 22;
            const colors = [P.RED, P.ORANGE, P.GOLD, P.LIME, P.GREEN, P.CYAN, P.BLUE, P.PURPLE];
            const left = (W - cols * (bw + 2)) / 2;
            for (let r = 0; r < rows; r++) {
                for (let c = 0; c < cols; c++) {
                    // Top rows get extra armour as levels climb.
                    const hp = r < Math.floor(this.level / 3) + 1 ? 3 : (r < 2 ? 2 : 1);
                    this.bricks.push({
                        x: left + c * (bw + 2), y: 70 + r * (bh + 2), w: bw, h: bh,
                        c: colors[r % colors.length], hp, maxHp: hp, alive: true
                    });
                }
            }
        }

        serveBall() {
            const speed = this.ramp(300, 4, 460);
            this.balls = [{
                x: W / 2 - 6, y: 400, w: 12, h: 12,
                vx: (Math.random() < 0.5 ? -1 : 1) * speed * 0.6,
                vy: -speed, stuck: true
            }];
        }

        respawn() {
            this.padW = Math.min(140, this.padW + 12);
            this.drops = [];
            this.serveBall();
        }

        update(dt) {
            this.anim += dt;
            this.fx.update(dt);
            const i = this.E.input.p1;
            const padSpeed = 520 * this.D;
            if (i.left) this.padX -= padSpeed * dt;
            if (i.right) this.padX += padSpeed * dt;
            this.padX = Math.max(0, Math.min(W - this.padW, this.padX));

            if (this.laser > 0) {
                this.laser -= dt;
                this.laserCd = (this.laserCd || 0) - dt;
                if (i.action && this.laserCd <= 0) {
                    this.laserCd = 0.25;
                    this.shots.push({ x: this.padX + 6, y: 440, w: 4, h: 12 });
                    this.shots.push({ x: this.padX + this.padW - 10, y: 440, w: 4, h: 12 });
                    Sound.shoot();
                }
            }

            // Launch a stuck ball
            for (const b of this.balls) {
                if (b.stuck) {
                    b.x = this.padX + this.padW / 2 - 6;
                    b.y = 438;
                    if (i.action) { b.stuck = false; Sound.jump(); }
                    continue;
                }
                b.x += b.vx * dt;
                b.y += b.vy * dt;

                if (b.x <= 0) { b.x = 0; b.vx = Math.abs(b.vx); Sound.beep(700, 0.03); }
                if (b.x >= W - b.w) { b.x = W - b.w; b.vx = -Math.abs(b.vx); Sound.beep(700, 0.03); }
                if (b.y <= 0) { b.y = 0; b.vy = Math.abs(b.vy); Sound.beep(700, 0.03); }

                // Paddle
                const pad = { x: this.padX, y: 446, w: this.padW, h: 14 };
                if (b.vy > 0 && Ren.hit(b, pad)) {
                    const rel = ((b.x + 6) - (this.padX + this.padW / 2)) / (this.padW / 2);
                    const speed = Math.min(560, Math.hypot(b.vx, b.vy) * 1.02 + 4);
                    const ang = rel * 1.05;
                    b.vx = speed * Math.sin(ang);
                    b.vy = -Math.abs(speed * Math.cos(ang));
                    b.y = pad.y - b.h;
                    this.combo = 0;
                    this.fx.emit(b.x + 6, b.y + 12, P.CYAN, 6, 160, 0.3, 0);
                    Sound.hit();
                }

                this.hitBricks(b);
                if (this.boss) this.hitBoss(b);
            }

            // Balls that fell off the bottom
            const before = this.balls.length;
            this.balls = this.balls.filter(b => b.y < H + 30);
            if (this.balls.length === 0 && before > 0) {
                this.padW = Math.max(64, this.padW - 8);
                this.laser = 0;
                if (this.loseLife()) { /* respawn() served a new ball */ }
                return;
            }

            // Laser shots
            for (const s of this.shots) s.y -= 620 * dt;
            for (const s of this.shots) {
                for (const br of this.bricks) {
                    if (!br.alive || !Ren.hit(s, br)) continue;
                    s.dead = true;
                    this.damageBrick(br);
                }
                if (this.boss && !s.dead && Ren.hit(s, this.boss)) { s.dead = true; this.damageBoss(2); }
            }
            this.shots = this.shots.filter(s => !s.dead && s.y > -20);

            // Falling power-ups
            for (const d of this.drops) d.y += 150 * dt;
            const pad = { x: this.padX, y: 446, w: this.padW, h: 14 };
            for (const d of this.drops) {
                if (Ren.hit(d, pad)) { d.dead = true; this.applyPowerup(d.kind); }
            }
            this.drops = this.drops.filter(d => !d.dead && d.y < H + 20);

            this.updateBoss(dt);

            // Field cleared → boss, or next level
            if (this.bricks.every(b => !b.alive) && !this.boss) {
                if (this.level % 3 === 0) this.spawnBoss();
                else {
                    this.nextLevel();
                    this.buildField();
                    this.serveBall();
                }
            }
        }

        hitBricks(b) {
            for (const br of this.bricks) {
                if (!br.alive || !Ren.hit(b, br)) continue;
                // Reflect off whichever face was struck.
                const overlapL = (b.x + b.w) - br.x;
                const overlapR = (br.x + br.w) - b.x;
                const overlapT = (b.y + b.h) - br.y;
                const overlapB = (br.y + br.h) - b.y;
                const min = Math.min(overlapL, overlapR, overlapT, overlapB);
                if (min === overlapT || min === overlapB) b.vy *= -1; else b.vx *= -1;
                this.damageBrick(br);
                return;
            }
        }

        damageBrick(br) {
            br.hp--;
            if (br.hp > 0) {
                this.fx.emit(br.x + br.w / 2, br.y + br.h / 2, br.c, 5, 140, 0.25);
                Sound.beep(320, 0.04);
                return;
            }
            br.alive = false;
            this.combo++;
            this.addScore(1, 50 * this.combo * this.level);
            this.fx.burst(br.x + br.w / 2, br.y + br.h / 2, [br.c, P.WHITE], 12, 220, 0.5);
            Sound.coin();
            // 12% chance of a power-up drop
            if (Math.random() < 0.12) {
                const kinds = ['multi', 'wide', 'laser', 'life'];
                const kind = kinds[Math.floor(Math.random() * (this.DI === 2 ? 3 : 4))];
                this.drops.push({ x: br.x + br.w / 2 - 10, y: br.y, w: 20, h: 16, kind });
            }
        }

        applyPowerup(kind) {
            Sound.powerup();
            if (kind === 'multi') {
                const src = this.balls[0];
                if (src) {
                    for (const off of [-0.5, 0.5]) {
                        this.balls.push({
                            x: src.x, y: src.y, w: 12, h: 12,
                            vx: src.vx * Math.cos(off) - src.vy * Math.sin(off),
                            vy: src.vx * Math.sin(off) + src.vy * Math.cos(off),
                            stuck: false
                        });
                    }
                }
                UI.toast('MULTIBALL!', 'success');
            } else if (kind === 'wide') {
                this.padW = Math.min(170, this.padW + 30);
                UI.toast('WIDE PADDLE!', 'success');
            } else if (kind === 'laser') {
                this.laser = 10;
                UI.toast('LASER PADDLE!', 'success');
            } else {
                this.gainLife();
                UI.toast('EXTRA LIFE!', 'success');
            }
        }

        spawnBoss() {
            const hp = this.pick([38, 56, 76]) + this.level * 6;
            this.boss = {
                x: W / 2 - 70, y: 90, w: 140, h: 64,
                hp, maxHp: hp, vx: 130 * this.D, t: 0, bombs: [], hurt: 0
            };
            Sound.bossWarn();
            UI.toast('⚠ BRICK MOTHERSHIP', 'error');
        }

        updateBoss(dt) {
            const b = this.boss;
            if (!b) return;
            if (b.hurt > 0) b.hurt -= dt;
            b.x += b.vx * dt;
            if (b.x <= 10 || b.x >= W - b.w - 10) b.vx *= -1;
            b.y = 90 + Math.sin(this.anim * 1.4) * 26;

            b.t -= dt;
            if (b.t <= 0) {
                b.t = this.pick([1.4, 1.0, 0.7]) / this.D;
                b.bombs.push({ x: b.x + b.w / 2 - 7, y: b.y + b.h, w: 14, h: 14, vy: 200 * this.D });
                Sound.shoot();
            }

            const pad = { x: this.padX, y: 446, w: this.padW, h: 14 };
            for (const bomb of b.bombs) {
                bomb.y += bomb.vy * dt;
                if (Ren.hit(bomb, pad)) {
                    bomb.dead = true;
                    this.fx.burst(bomb.x, bomb.y, [P.RED, P.ORANGE], 18, 260, 0.6);
                    this.padW = Math.max(64, this.padW - 10);
                    if (!this.loseLife()) return;
                }
            }
            b.bombs = b.bombs.filter(x => !x.dead && x.y < H + 20);
        }

        hitBoss(ball) {
            if (!this.boss || !Ren.hit(ball, this.boss)) return;
            ball.vy = Math.abs(ball.vy);
            this.damageBoss(1);
        }

        damageBoss(amount) {
            const b = this.boss;
            if (!b) return;
            b.hp -= amount;
            b.hurt = 0.14;
            this.fx.emit(b.x + b.w / 2, b.y + b.h, P.YELLOW, 8, 200, 0.35);
            Sound.bossHit();
            if (b.hp <= 0) {
                this.fx.burst(b.x + b.w / 2, b.y + b.h / 2, [P.ORANGE, P.YELLOW, P.RED, P.WHITE], 60, 400, 1.0);
                Sound.bossDie();
                UI.shake(12);
                this.addScore(1, 5000);
                this.boss = null;
                this.nextLevel();
                this.buildField();
                this.serveBall();
            }
        }

        draw(ctx) {
            R(ctx, 0, 0, W, H, '#080818');
            Ren.dither(ctx, 0, 0, W, H, '#080818', '#0c0c24', 8);

            for (const br of this.bricks) {
                if (!br.alive) continue;
                Ren.bevel(ctx, br.x, br.y, br.w, br.h, br.c, 'rgba(255,255,255,0.45)', 'rgba(0,0,0,0.4)');
                // Armour pips
                for (let i = 1; i < br.hp; i++) R(ctx, br.x + br.w / 2 - 6 + i * 6, br.y + 9, 4, 4, P.WHITE);
            }

            if (this.boss) this.drawBoss(ctx, this.boss);

            // Power-up capsules
            for (const d of this.drops) {
                const c = { multi: P.CYAN, wide: P.LIME, laser: P.MAGENTA, life: P.RED }[d.kind];
                Ren.bevel(ctx, d.x, d.y, d.w, d.h, c, P.WHITE, P.VOID);
                TXT(ctx, d.kind[0].toUpperCase(), d.x + 10, d.y + 12, 8, P.VOID, 'center', false);
            }

            for (const s of this.shots) R(ctx, s.x, s.y, s.w, s.h, P.MAGENTA);

            // Paddle
            const padC = this.laser > 0 ? P.MAGENTA : P.CYAN;
            Ren.bevel(ctx, this.padX, 446, this.padW, 14, padC, P.WHITE, P.BLUE);
            if (this.laser > 0) {
                R(ctx, this.padX + 4, 440, 6, 6, P.PINK);
                R(ctx, this.padX + this.padW - 10, 440, 6, 6, P.PINK);
            }

            for (const b of this.balls) {
                R(ctx, b.x, b.y, b.w, b.h, P.WHITE);
                R(ctx, b.x + 2, b.y + 2, 4, 4, P.CYAN);
            }

            this.fx.draw(ctx);
            drawHUD(ctx, this, this.combo > 1 ? 'COMBO x' + this.combo : '');
            if (this.boss) drawBossBar(ctx, 'BRICK MOTHERSHIP', this.boss.hp, this.boss.maxHp);
            if (this.balls[0] && this.balls[0].stuck) {
                TXT(ctx, 'PRESS SPACE TO LAUNCH', W / 2, 420, 10, P.YELLOW, 'center');
            }
        }

        drawBoss(ctx, b) {
            const hull = b.hurt > 0 ? P.WHITE : P.DKGRAY;
            R(ctx, b.x, b.y + 16, b.w, b.h - 16, hull);
            R(ctx, b.x + 24, b.y, b.w - 48, 20, hull);
            R(ctx, b.x + 34, b.y + 4, b.w - 68, 12, P.CYAN);
            for (let i = 0; i < 5; i++) {
                const lit = Math.floor(this.anim * 5 + i) % 3 === 0;
                R(ctx, b.x + 16 + i * 26, b.y + 34, 14, 10, lit ? P.RED : P.DKRED);
            }
            R(ctx, b.x, b.y + b.h - 8, b.w, 8, P.GRAY);
            for (const bomb of b.bombs) {
                R(ctx, bomb.x, bomb.y, bomb.w, bomb.h, P.RED);
                R(ctx, bomb.x + 4, bomb.y + 4, 6, 6, P.YELLOW);
            }
        }
    }

    // ═══════════════════════════════════════════════════════════
    // 7 · SPACE INVADERS
    // ═══════════════════════════════════════════════════════════
    class InvadersGame extends Game {
        constructor(e) { super(e); this.name = 'INVADERS'; this.musicPattern = [110, 104, 98, 92]; }

        reset() {
            this.fx = new Particles();
            this.stars = makeStars(50);
            this.px = W / 2 - 15;
            this.buildWave();
            this.anim = 0;
        }

        buildWave() {
            const lvl = this.level;
            this.aliens = [];
            const rows = Math.min(6, [4, 5, 5][this.DI] + Math.floor(lvl / 3));
            const cols = Math.min(11, [8, 9, 10][this.DI]);
            const colors = [P.MAGENTA, P.RED, P.ORANGE, P.LIME, P.CYAN, P.PURPLE];
            const startX = (W - cols * 46) / 2;
            for (let r = 0; r < rows; r++) {
                for (let c = 0; c < cols; c++) {
                    this.aliens.push({
                        x: startX + c * 46, y: 80 + r * 34, w: 30, h: 22,
                        alive: true, c: colors[r % colors.length], row: r
                    });
                }
            }
            this.dir = 1;
            this.stepT = 0;
            this.stepGap = Math.max(0.1, (0.56 - (lvl - 1) * 0.05) / this.D);
            this.stepX = ([11, 13, 17][this.DI]) + lvl;
            this.dropY = [16, 20, 26][this.DI];
            this.shots = [];
            this.bombs = [];
            this.cd = 0;
            this.ufo = null;
            this.ufoT = 12;
            this.boss = null;
            this.shields = [0, 1, 2, 3].map(i => ({
                x: 78 + i * 130, y: 396, w: 74, h: 22,
                hp: [10, 7, 5][this.DI], maxHp: [10, 7, 5][this.DI]
            }));
            // Every third wave is a mothership fight instead of a formation.
            if (this.level % 3 === 0) { this.aliens = []; this.spawnBoss(); }
        }

        respawn() {
            this.bombs = [];
            this.shots = [];
            this.px = W / 2 - 15;
        }

        spawnBoss() {
            const hp = this.pick([44, 64, 88]) + this.level * 8;
            this.boss = {
                x: W / 2 - 90, y: 70, w: 180, h: 70,
                hp, maxHp: hp, vx: 105 * this.D, t: 0, phase: 1, hurt: 0
            };
            Sound.bossWarn();
            UI.toast('⚠ MOTHERSHIP INBOUND', 'error');
        }

        update(dt) {
            this.anim += dt;
            this.fx.update(dt);

            const i = this.E.input.p1;
            const spd = 320 * this.D;
            if (i.left) this.px -= spd * dt;
            if (i.right) this.px += spd * dt;
            this.px = Math.max(6, Math.min(W - 36, this.px));

            if (this.cd > 0) this.cd -= dt;
            if (i.action && this.cd <= 0) {
                this.shots.push({ x: this.px + 13, y: 428, w: 4, h: 12 });
                this.cd = [0.34, 0.28, 0.22][this.DI];
                Sound.shoot();
            }

            for (const s of this.shots) s.y -= 560 * dt;
            for (const b of this.bombs) { b.x += (b.vx || 0) * dt; b.y += b.vy * dt; }

            this.stepFormation(dt);
            this.updateUfo(dt);
            this.updateBoss(dt);
            this.resolveShots();
            this.resolveBombs();

            // Wave cleared
            if (!this.boss && this.aliens.length && this.aliens.every(a => !a.alive)) {
                this.nextLevel();
                this.buildWave();
            }
            // Aliens landed
            if (this.aliens.some(a => a.alive && a.y + a.h > 396)) {
                this.fx.burst(this.px, 440, [P.RED, P.ORANGE], 30, 300, 0.7);
                if (this.loseLife()) this.buildWave();
            }
        }

        stepFormation(dt) {
            if (!this.aliens.length) return;
            const alive = this.aliens.filter(a => a.alive);
            if (!alive.length) return;

            // Formation accelerates as its ranks thin — the classic tension curve.
            const thinning = 1 - (alive.length / this.aliens.length) * 0.72;
            this.stepT += dt;
            if (this.stepT >= this.stepGap * thinning) {
                this.stepT = 0;
                const minX = Math.min(...alive.map(a => a.x));
                const maxX = Math.max(...alive.map(a => a.x + a.w));
                if ((this.dir > 0 && maxX + this.stepX > W - 12) || (this.dir < 0 && minX - this.stepX < 12)) {
                    alive.forEach(a => a.y += this.dropY);
                    this.dir *= -1;
                } else {
                    alive.forEach(a => a.x += this.stepX * this.dir);
                }
                Sound.beep(90 + (1 - thinning) * 80, 0.04);
            }

            // Firing: straight shots plus aimed bombs on higher difficulty.
            const rate = [0.014, 0.024, 0.036][this.DI] * (1 + this.level * 0.09);
            if (Math.random() < rate) {
                const shooter = alive[Math.floor(Math.random() * alive.length)];
                this.bombs.push({ x: shooter.x + 13, y: shooter.y + 22, w: 5, h: 12, vy: [210, 280, 355][this.DI] });
            }
            if (this.DI >= 1 && Math.random() < [0, 0.009, 0.017][this.DI]) {
                const shooter = alive[Math.floor(Math.random() * alive.length)];
                const ang = Math.atan2(440 - shooter.y, this.px + 15 - shooter.x);
                const sp = [0, 200, 270][this.DI];
                this.bombs.push({
                    x: shooter.x + 13, y: shooter.y + 22, w: 8, h: 8,
                    vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, aimed: true
                });
            }
        }

        updateUfo(dt) {
            this.ufoT -= dt;
            if (!this.ufo && this.ufoT <= 0) {
                this.ufo = { x: -50, y: 44, w: 44, h: 18 };
                this.ufoT = 18;
            }
            if (this.ufo) {
                this.ufo.x += 140 * dt;
                if (this.ufo.x > W + 50) this.ufo = null;
            }
        }

        updateBoss(dt) {
            const b = this.boss;
            if (!b) return;
            if (b.hurt > 0) b.hurt -= dt;
            if (b.hp <= b.maxHp * 0.45 && b.phase === 1) { b.phase = 2; Sound.bossWarn(); }

            b.x += b.vx * dt * (b.phase === 2 ? 1.6 : 1);
            if (b.x <= 10 || b.x >= W - b.w - 10) b.vx *= -1;
            b.y = 70 + Math.sin(this.anim * 1.1) * 18;

            b.t -= dt;
            if (b.t <= 0) {
                b.t = (b.phase === 2 ? this.pick([0.7, 0.52, 0.38]) : this.pick([1.2, 0.88, 0.65])) / this.D;
                const sp = [225, 290, 365][this.DI];
                const cx = b.x + b.w / 2;
                if (b.phase === 2) {
                    // Fan of five
                    for (let k = -2; k <= 2; k++) {
                        this.bombs.push({ x: cx, y: b.y + b.h, w: 8, h: 8, vx: k * 70, vy: sp, aimed: true });
                    }
                } else {
                    const ang = Math.atan2(440 - b.y, this.px + 15 - cx);
                    this.bombs.push({
                        x: cx, y: b.y + b.h, w: 8, h: 8,
                        vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, aimed: true
                    });
                }
                Sound.shoot();
            }
        }

        resolveShots() {
            for (const s of this.shots) {
                if (s.y < -20) { s.dead = true; continue; }
                // Shields block your fire too — don't hide behind them.
                for (const sh of this.shields) {
                    if (sh.hp > 0 && Ren.hit(s, sh)) {
                        s.dead = true; sh.hp--;
                        this.fx.emit(s.x, sh.y, P.GREEN, 4, 120, 0.25);
                    }
                }
                if (s.dead) continue;
                for (const a of this.aliens) {
                    if (!a.alive || !Ren.hit(s, a)) continue;
                    a.alive = false; s.dead = true;
                    this.addScore(1, (6 - a.row) * [15, 20, 30][this.DI] * this.level);
                    this.fx.burst(a.x + 15, a.y + 11, [a.c, P.WHITE], 14, 220, 0.45);
                    Sound.explosion();
                    break;
                }
                if (s.dead) continue;
                if (this.ufo && Ren.hit(s, this.ufo)) {
                    s.dead = true;
                    this.addScore(1, 300 * this.level);
                    this.fx.burst(this.ufo.x + 22, this.ufo.y + 9, [P.MAGENTA, P.WHITE, P.YELLOW], 26, 280, 0.6);
                    this.ufo = null;
                    Sound.powerup();
                    continue;
                }
                if (this.boss && Ren.hit(s, this.boss)) {
                    s.dead = true;
                    this.boss.hp--;
                    this.boss.hurt = 0.1;
                    this.fx.emit(s.x, s.y, P.YELLOW, 6, 160, 0.3);
                    Sound.bossHit();
                    if (this.boss.hp <= 0) {
                        this.fx.burst(this.boss.x + this.boss.w / 2, this.boss.y + 35,
                            [P.ORANGE, P.YELLOW, P.RED, P.WHITE], 70, 420, 1.0);
                        Sound.bossDie();
                        UI.shake(12);
                        this.addScore(1, 6000);
                        this.boss = null;
                        this.nextLevel();
                        this.buildWave();
                        return;
                    }
                }
            }
            this.shots = this.shots.filter(s => !s.dead);
        }

        resolveBombs() {
            const ship = { x: this.px, y: 434, w: 30, h: 22 };
            for (const b of this.bombs) {
                if (b.y > H + 20 || b.x < -20 || b.x > W + 20) { b.dead = true; continue; }
                for (const sh of this.shields) {
                    if (sh.hp > 0 && Ren.hit(b, sh)) {
                        b.dead = true; sh.hp--;
                        this.fx.emit(b.x, sh.y, P.GREEN, 5, 130, 0.25);
                    }
                }
                if (b.dead) continue;
                if (Ren.hit(b, ship)) {
                    b.dead = true;
                    this.fx.burst(this.px + 15, 444, [P.RED, P.ORANGE, P.YELLOW], 26, 300, 0.7);
                    Sound.explosion();
                    if (!this.loseLife()) return;
                }
            }
            this.bombs = this.bombs.filter(b => !b.dead);
        }

        draw(ctx) {
            R(ctx, 0, 0, W, H, '#05050f');
            drawStars(ctx, this.stars, 1 / 60);

            // Shields
            for (const sh of this.shields) {
                if (sh.hp <= 0) continue;
                const frac = sh.hp / sh.maxHp;
                const c = frac > 0.6 ? P.GREEN : frac > 0.3 ? P.YELLOW : P.RED;
                // Chip away in blocks so damage reads visually.
                const cells = Math.ceil(frac * 8);
                for (let k = 0; k < cells; k++) {
                    R(ctx, sh.x + k * 9, sh.y, 8, sh.h, c);
                }
                R(ctx, sh.x, sh.y, sh.w * frac, 3, P.LIME);
            }

            // Aliens — layered carapace with a lit core and shaded legs
            const wig = Math.floor(this.anim * 4) % 2;
            for (const a of this.aliens) {
                if (!a.alive) continue;
                const x = a.x, y = a.y;
                const dk = darken(a.c, 0.3), lt = lighten(a.c, 0.35);
                R(ctx, x + 6, y, 18, 6, a.c);
                R(ctx, x + 6, y, 18, 2, lt);
                R(ctx, x + 2, y + 6, 26, 10, a.c);
                R(ctx, x, y + 10, 30, 6, a.c);
                R(ctx, x, y + 14, 30, 2, dk);
                R(ctx, x + 7, y + 7, 5, 5, P.VOID);
                R(ctx, x + 18, y + 7, 5, 5, P.VOID);
                R(ctx, x + 8, y + 8, 2, 2, '#4dff4d');
                R(ctx, x + 19, y + 8, 2, 2, '#4dff4d');
                R(ctx, x + wig * 3, y + 16, 7, 6, dk);
                R(ctx, x + 23 - wig * 3, y + 16, 7, 6, dk);
                R(ctx, x + wig * 3, y + 16, 7, 2, a.c);
                R(ctx, x + 23 - wig * 3, y + 16, 7, 2, a.c);
            }

            // UFO — domed cockpit with a rim-lit hull and chase lights
            if (this.ufo) {
                const u = this.ufo;
                glass(ctx, u.x + 16, u.y - 2, 12, 6, '#c9f7ff');
                panel(ctx, u.x + 10, u.y, 24, 8, P.MAGENTA, 0.4, 0.3);
                panel(ctx, u.x, u.y + 7, 44, 8, P.PINK, 0.4, 0.3);
                R(ctx, u.x + 6, u.y + 8, 32, 2, lighten(P.PINK, 0.4));
                const bl = Math.floor(this.anim * 10) % 2;
                R(ctx, u.x + 4, u.y + 15, 6, 4, bl ? P.YELLOW : P.RED);
                R(ctx, u.x + 34, u.y + 15, 6, 4, bl ? P.RED : P.YELLOW);
                R(ctx, u.x + 19, u.y + 15, 6, 4, bl ? P.RED : P.YELLOW);
            }

            if (this.boss) this.drawBoss(ctx, this.boss);

            // Player ship — layered hull, cockpit glass, wing fins
            panel(ctx, this.px, 448, 30, 8, P.LIME, 0.35, 0.3);
            panel(ctx, this.px + 10, 440, 10, 8, P.LIME, 0.4, 0.3);
            glass(ctx, this.px + 12, 434, 6, 6, '#bfffcf');
            R(ctx, this.px, 452, 6, 6, darken(P.LIME, 0.25));
            R(ctx, this.px + 24, 452, 6, 6, darken(P.LIME, 0.25));
            R(ctx, this.px + 2, 456, 6, 4, P.CYAN);
            R(ctx, this.px + 22, 456, 6, 4, P.CYAN);
            const thrust = Math.floor(this.anim * 16) % 2;
            R(ctx, this.px + 12, 456 + thrust, 6, 4, P.ORANGE);

            for (const s of this.shots) { R(ctx, s.x, s.y, s.w, s.h, P.WHITE); R(ctx, s.x, s.y, s.w, 4, P.CYAN); }
            for (const b of this.bombs) {
                R(ctx, b.x, b.y, b.w, b.h, b.aimed ? P.MAGENTA : P.RED);
                R(ctx, b.x + 1, b.y + 2, Math.max(1, b.w - 2), 4, b.aimed ? P.PINK : P.ORANGE);
            }

            this.fx.draw(ctx);
            drawHUD(ctx, this, 'WAVE ' + this.level);
            if (this.boss) drawBossBar(ctx, 'MOTHERSHIP', this.boss.hp, this.boss.maxHp);
        }

        drawBoss(ctx, b) {
            const hull = b.hurt > 0 ? P.WHITE : (b.phase === 2 ? '#7a1a4a' : P.PURPLE);
            const dk = darken(hull, 0.3);

            // Saucer hull built from three shaded tiers
            panel(ctx, b.x + 30, b.y, b.w - 60, 22, hull, 0.35, 0.3);
            panel(ctx, b.x, b.y + 20, b.w, 30, hull, 0.3, 0.35);
            panel(ctx, b.x + 14, b.y + 48, b.w - 28, 14, hull, 0.25, 0.4);
            R(ctx, b.x, b.y + 46, b.w, 3, dk);
            // Bridge viewport
            glass(ctx, b.x + 60, b.y + 4, 60, 14, '#9fe8ff');
            // Hull panel lines
            for (let i = 0; i < 5; i++) R(ctx, b.x + 10 + i * (b.w - 20) / 4, b.y + 22, 2, 26, 'rgba(0,0,0,0.25)');
            // Underlights, chasing
            for (let i = 0; i < 7; i++) {
                const lit = Math.floor(this.anim * 6 + i) % 3 === 0;
                R(ctx, b.x + 12 + i * 24, b.y + 28, 16, 10, lit ? P.YELLOW : P.DKRED);
                if (lit) R(ctx, b.x + 15 + i * 24, b.y + 30, 10, 3, P.WHITE);
            }
            // Tractor-beam core
            R(ctx, b.x + b.w / 2 - 14, b.y + 58, 28, 10, b.phase === 2 ? P.RED : P.MAGENTA);
            R(ctx, b.x + b.w / 2 - 10, b.y + 60, 20, 6, lighten(b.phase === 2 ? P.RED : P.MAGENTA, 0.35));
            outline(ctx, b.x, b.y + 20, b.w, 30, 'rgba(0,0,0,0.35)');
        }
    }

    // ═══════════════════════════════════════════════════════════
    // 8 · RACER
    // ═══════════════════════════════════════════════════════════
    class RacerGame extends Game {
        constructor(e) { super(e); this.name = 'TURBO RACER'; this.musicPattern = [165, 165, 196, 220]; }

        reset() {
            this.fx = new Particles();
            this.roadL = 100; this.roadR = 540;
            this.p1 = { x: 250, y: 380, w: 38, h: 62, dead: false, inv: 0 };
            this.p2 = this.is2P ? { x: 340, y: 380, w: 38, h: 62, dead: false, inv: 0 } : null;
            this.traffic = [];
            this.slicks = [];
            this.rival = null;
            this.road = 0;
            this.dist = 0;
            this.spawnT = 0;
            this.slickT = 3;
            this.stageDist = 0;
            this.anim = 0;
        }

        respawn() {
            this.traffic = [];
            this.slicks = [];
            [this.p1, this.p2].forEach(p => { if (p) { p.dead = false; p.inv = 2.0; p.x = 250; } });
        }

        get speed() { return this.ramp(280, 14, 620); }

        update(dt) {
            this.anim += dt;
            this.fx.update(dt);
            const spd = this.speed;
            this.road += spd * dt;
            this.dist += spd * dt * 0.02;
            this.stageDist += spd * dt * 0.02;

            const steer = 300 * this.D;
            [this.p1, this.p2].forEach(p => {
                if (!p || p.dead) return;
                if (p.inv > 0) p.inv -= dt;
                const i = p === this.p1 ? this.E.input.p1 : this.E.input.p2;
                if (i.left) p.x -= steer * dt;
                if (i.right) p.x += steer * dt;
                // Braking / boosting shifts you back and forward in the frame.
                if (i.down) p.y = Math.min(410, p.y + 90 * dt);
                else if (i.up) p.y = Math.max(300, p.y - 90 * dt);
                else p.y += (380 - p.y) * 2 * dt;
                p.x = Math.max(this.roadL + 6, Math.min(this.roadR - p.w - 6, p.x));
            });

            // Traffic
            this.spawnT -= dt;
            if (this.spawnT <= 0) {
                this.spawnT = Math.max(0.26, (0.9 - this.dist * 0.004) / this.D);
                const lane = Math.floor(Math.random() * 4);
                const body = [P.BLUE, P.GREEN, P.GOLD, P.PURPLE, P.CYAN, '#e0663c', '#c8c8d0'][Math.floor(Math.random() * 7)];
                this.traffic.push({
                    x: this.roadL + 12 + lane * 106, y: -80, w: 38, h: 62,
                    c: body,
                    vy: spd * (0.35 + Math.random() * 0.25),
                    opts: {
                        body,
                        stripe: Math.random() < 0.3 ? lighten(body, 0.7) : null,
                        spoiler: Math.random() < 0.35,
                        headlight: '#fff3b0'
                    }
                });
            }
            for (const t of this.traffic) t.y += (spd - t.vy) * dt;
            this.traffic = this.traffic.filter(t => t.y < H + 100);

            // Oil slicks
            this.slickT -= dt;
            if (this.slickT <= 0) {
                this.slickT = this.pick([5, 3.6, 2.6]);
                this.slicks.push({ x: this.roadL + 20 + Math.random() * (this.roadR - this.roadL - 80), y: -60, w: 56, h: 24 });
            }
            for (const s of this.slicks) s.y += spd * dt;
            this.slicks = this.slicks.filter(s => s.y < H + 60);

            this.updateRival(dt, spd);

            // Collisions
            [this.p1, this.p2].forEach(p => {
                if (!p || p.dead || p.inv > 0) return;
                for (const t of this.traffic) {
                    if (!Ren.hit(p, t)) continue;
                    t.dead = true;
                    this.crash(p);
                    return;
                }
                for (const s of this.slicks) {
                    if (!Ren.hit(p, s) || s.used) continue;
                    s.used = true;
                    // A slick doesn't kill — it throws you sideways.
                    p.x += (Math.random() < 0.5 ? -1 : 1) * 70;
                    this.fx.emit(p.x + 19, p.y + 50, P.DKGRAY, 12, 200, 0.4);
                    Sound.hit();
                    UI.shake(5);
                }
            });
            this.traffic = this.traffic.filter(t => !t.dead);

            this.addScore(1, Math.ceil(spd * dt * 0.1));

            // Stage clear every 500m — a rival duel gates each one.
            if (this.stageDist > 500 && !this.rival) this.spawnRival();
        }

        spawnRival() {
            const hp = this.pick([4, 6, 8]) + this.level;
            this.rival = {
                x: W / 2 - 21, y: -90, w: 42, h: 70,
                hp, maxHp: hp, t: 0, ramT: 2, timer: this.pick([24, 29, 34])
            };
            Sound.bossWarn();
            UI.toast('⚠ RIVAL RACER — SURVIVE!', 'error');
        }

        updateRival(dt, spd) {
            const r = this.rival;
            if (!r) return;
            r.t += dt;
            r.timer -= dt;

            // Slides in, then hunts your lane and rams.
            if (r.y < 120) r.y += 120 * dt;
            const target = this.p1 && !this.p1.dead ? this.p1 : this.p2;
            if (target) {
                const chase = this.pick([110, 160, 220]);
                r.x += Math.sign(target.x - r.x) * chase * dt;
            }
            r.x = Math.max(this.roadL + 4, Math.min(this.roadR - r.w - 4, r.x));

            // Ram: lunges down the screen periodically.
            r.ramT -= dt;
            if (r.ramT <= 0) {
                r.ramT = this.pick([2.6, 1.9, 1.3]);
                r.lunge = 1.0;
                Sound.hit();
            }
            if (r.lunge > 0) {
                r.lunge -= dt;
                r.y += 240 * dt;
            } else {
                r.y += (120 - r.y) * 1.6 * dt;
            }

            [this.p1, this.p2].forEach(p => {
                if (!p || p.dead || p.inv > 0 || !Ren.hit(p, r)) return;
                this.crash(p);
            });

            // Outlast it to clear the stage.
            if (r.timer <= 0) {
                this.fx.burst(r.x + 21, r.y + 35, [P.ORANGE, P.YELLOW, P.RED], 50, 380, 0.9);
                Sound.bossDie();
                UI.shake(10);
                this.addScore(1, 4000);
                this.rival = null;
                this.stageDist = 0;
                this.nextLevel();
            }
        }

        crash(p) {
            this.fx.burst(p.x + 19, p.y + 30, [P.ORANGE, P.YELLOW, P.RED, P.GRAY], 40, 340, 0.8);
            Sound.explosion();
            p.inv = 2.0;
            this.loseLife();
        }

        draw(ctx) {
            // Grass with scrolling texture
            R(ctx, 0, 0, W, H, '#1d4a1d');
            for (let y = (this.road % 60) - 60; y < H; y += 60) {
                R(ctx, 10, y, 60, 24, '#256025');
                R(ctx, W - 70, y + 30, 60, 24, '#256025');
            }
            // Road
            R(ctx, this.roadL, 0, this.roadR - this.roadL, H, '#3a3a3a');
            R(ctx, this.roadL, 0, 8, H, P.WHITE);
            R(ctx, this.roadR - 8, 0, 8, H, P.WHITE);
            // Rumble strips
            for (let y = (this.road % 60) - 60; y < H; y += 60) {
                R(ctx, this.roadL, y, 8, 30, P.RED);
                R(ctx, this.roadR - 8, y + 30, 8, 30, P.RED);
            }
            // Lane dashes
            for (let lane = 1; lane < 4; lane++) {
                const lx = this.roadL + lane * 110 - 3;
                for (let y = (this.road % 70) - 70; y < H; y += 70) R(ctx, lx, y, 6, 36, P.GOLD);
            }

            // Oil slicks
            for (const s of this.slicks) {
                R(ctx, s.x, s.y, s.w, s.h, '#12121a');
                R(ctx, s.x + 8, s.y + 5, s.w - 20, 8, '#22223a');
            }

            for (const t of this.traffic) this.drawCar(ctx, t.x, t.y, t.w, t.h, { ...t.opts, flip: true });
            if (this.rival) this.drawRival(ctx, this.rival);

            [this.p1, this.p2].forEach(p => {
                if (!p || p.dead) return;
                if (p.inv > 0 && Math.floor(p.inv * 12) % 2) return;
                const mine = p === this.p1;
                this.drawCar(ctx, p.x, p.y, p.w, p.h, {
                    body: mine ? P.RED : P.BLUE,
                    stripe: mine ? P.WHITE : P.YELLOW,
                    spoiler: true,
                    headlight: '#fff3b0',
                    glass: '#bfe8fc'
                });
                // Exhaust
                this.fx.emit(p.x + 11, p.y + p.h, P.GRAY, 1, 40, 0.2, -60);
                this.fx.emit(p.x + p.w - 14, p.y + p.h, P.GRAY, 1, 40, 0.2, -60);
            });

            this.fx.draw(ctx);
            drawHUD(ctx, this, Math.floor(this.speed / 4) + ' KM/H');
            TXT(ctx, Math.floor(this.dist) + 'm', W - 12, 42, 10, P.WHITE, 'right');
            if (this.rival) {
                drawBossBar(ctx, 'RIVAL RACER — OUTLAST', Math.max(0, this.rival.timer), this.pick([24, 29, 34]));
            }
        }

        /**
         * Proper top-down car: tapered body shell, wheel wells with real
         * wheels (tire+rim+hub), a windowed cabin with pillars and side
         * mirrors, lights, optional stripe/spoiler/exhaust. Drawn in a
         * local "front-at-top" space and flipped via canvas transform for
         * oncoming traffic, so the art is only authored once.
         */
        drawCar(ctx, x, y, w, h, opts) {
            ctx.save();
            ctx.translate(Math.round(x), Math.round(y));
            if (opts.flip) { ctx.translate(0, h); ctx.scale(1, -1); }
            this.drawCarBody(ctx, w, h, opts);
            ctx.restore();
        }

        drawCarBody(ctx, w, h, opts) {
            const body = opts.flash ? P.WHITE : (opts.body || P.RED);
            const darkC = darken(body, 0.42);
            const lightC = lighten(body, 0.32);

            // Contact shadow
            R(ctx, 2, 4, w - 2, h - 3, 'rgba(0,0,0,0.28)');

            // Tapered shell: narrow nose cap, full-width cabin band, tapered tail cap
            panel(ctx, 5, 0, w - 10, 9, darkC, 0.25, 0.35);
            panel(ctx, 0, 7, w, h - 14, body, 0.35, 0.4);
            panel(ctx, 4, h - 9, w - 8, 9, darkC, 0.2, 0.4);
            // Hood crease highlight
            R(ctx, Math.round(w / 2) - 1, 5, 2, h - 10, lightC);

            // Wheel wells (dark notches) with real wheels seated in them
            const wwW = 7, wwH = 15;
            R(ctx, -1, 9, wwW, wwH, '#101014');
            R(ctx, w - wwW + 1, 9, wwW, wwH, '#101014');
            R(ctx, -1, h - 9 - wwH, wwW, wwH, '#101014');
            R(ctx, w - wwW + 1, h - 9 - wwH, wwW, wwH, '#101014');
            wheel(ctx, 2, 9 + wwH / 2, 4);
            wheel(ctx, w - 2, 9 + wwH / 2, 4);
            wheel(ctx, 2, h - 9 - wwH / 2, 4);
            wheel(ctx, w - 2, h - 9 - wwH / 2, 4);

            // Cabin / greenhouse — pillar frame + tinted glass with highlight streak
            const roofX = 6, roofW = w - 12, roofY = h * 0.3, roofH = h * 0.36;
            R(ctx, roofX - 1, roofY - 1, roofW + 2, roofH + 2, darkC);
            glass(ctx, roofX + 1, roofY + 1, roofW - 2, roofH - 2, opts.glass || '#8fd0ec');
            // Side mirrors
            R(ctx, -2, roofY + 2, 3, 4, darkC);
            R(ctx, w - 1, roofY + 2, 3, 4, darkC);

            // Racing stripe
            if (opts.stripe) R(ctx, w / 2 - 3, 2, 6, h - 4, opts.stripe);

            // Rear wing / spoiler
            if (opts.spoiler) {
                R(ctx, 4, h - 3, w - 8, 3, darkC);
                R(ctx, 4, h - 9, 3, 7, darkC);
                R(ctx, w - 7, h - 9, 3, 7, darkC);
            }

            // Headlights (front, local space always faces up) / taillights (rear)
            R(ctx, 3, 1, 6, 4, opts.headlight || '#fff3b0');
            R(ctx, w - 9, 1, 6, 4, opts.headlight || '#fff3b0');
            R(ctx, 4, h - 5, 5, 3, '#e01818');
            R(ctx, w - 9, h - 5, 5, 3, '#e01818');

            // Twin exhaust pipes
            R(ctx, w / 2 - 5, h - 2, 3, 2, '#555');
            R(ctx, w / 2 + 2, h - 2, 3, 2, '#555');

            // License plate + printed outline for definition
            R(ctx, w / 2 - 5, h - 8, 10, 3, '#e8e8d8');
            outline(ctx, 0, 7, w, h - 14, 'rgba(0,0,0,0.5)');
        }

        drawRival(ctx, r) {
            const flash = r.lunge > 0 && Math.floor(this.anim * 14) % 2;
            this.drawCar(ctx, r.x, r.y, r.w, r.h, {
                body: '#1a1a1a', flash, flip: true,
                stripe: P.RED, spoiler: true,
                glass: '#4a1010', headlight: '#ffcf70'
            });
            // Flame decals down the flanks so it reads as the boss car
            R(ctx, r.x + 3, r.y + r.h * 0.3, 4, r.h * 0.4, P.ORANGE);
            R(ctx, r.x + r.w - 7, r.y + r.h * 0.3, 4, r.h * 0.4, P.ORANGE);
            R(ctx, r.x + 4, r.y + r.h * 0.35, 2, r.h * 0.25, P.YELLOW);
            R(ctx, r.x + r.w - 6, r.y + r.h * 0.35, 2, r.h * 0.25, P.YELLOW);
        }
    }

    // ═══════════════════════════════════════════════════════════
    // 9 · FLAPPY
    // ═══════════════════════════════════════════════════════════
    class FlappyGame extends Game {
        constructor(e) { super(e); this.name = 'FLAP'; this.musicPattern = [330, 392, 440, 392]; }

        reset() {
            this.fx = new Particles();
            this.birdX = 110;
            this.y = 200;
            this.vy = 0;
            this.rot = 0;
            this.bw = 30; this.bh = 24;
            this.pipes = [];
            this.spawnT = 0;
            this.passed = 0;
            this.boss = null;
            this.groundScroll = 0;
            this.anim = 0;
            this.wingT = 0;
            this.inv = 0;
            this.clouds = Array.from({ length: 5 }, () => ({
                x: Math.random() * W, y: 40 + Math.random() * 130, w: 40 + Math.random() * 40
            }));
        }

        respawn() {
            this.y = 200;
            this.vy = 0;
            this.pipes = this.pipes.filter(p => p.x > this.birdX + 160);
            this.inv = 1.2;
        }

        get gap() { return Math.max(104, 164 - (this.level - 1) * 8) / (this.D * 0.94); }
        get scroll() { return this.ramp(180, 3.2, 320); }

        update(dt) {
            this.anim += dt;
            this.wingT += dt;
            this.fx.update(dt);
            if (this.inv > 0) this.inv -= dt;

            const i = this.E.input.p1;
            // Flap on rising edge only.
            const flap = (i.action || i.up);
            if (flap && !this._flapHeld) {
                this.vy = -330;
                Sound.jump();
                this.fx.emit(this.birdX, this.y + this.bh, P.WHITE, 4, 90, 0.25, 60);
            }
            this._flapHeld = flap;

            this.vy += 1150 * dt;
            this.y += this.vy * dt;
            this.rot = Math.max(-0.5, Math.min(1.1, this.vy / 500));
            this.groundScroll += this.scroll * dt;

            const bird = { x: this.birdX, y: this.y, w: this.bw, h: this.bh };

            if (this.boss) {
                this.updateBoss(dt, bird);
            } else {
                this.updatePipes(dt, bird);
            }

            // Ceiling / floor
            if (this.y < 0) { this.y = 0; this.vy = 0; }
            if (this.y + this.bh > 440) {
                this.y = 440 - this.bh;
                this.fx.burst(this.birdX, 440, [P.GOLD, P.ORANGE], 20, 240, 0.6);
                if (this.inv <= 0) this.hit();
            }
        }

        updatePipes(dt, bird) {
            this.spawnT -= dt;
            const gapTime = Math.max(0.95, 1.75 - (this.level - 1) * 0.06) / this.D;
            if (this.spawnT <= 0) {
                this.spawnT = gapTime;
                const g = this.gap;
                const gapY = 70 + Math.random() * (370 - g - 70);
                // From level 2 some pipes drift up and down.
                const moving = this.level >= 2 && Math.random() < 0.25 + this.DI * 0.12;
                this.pipes.push({
                    x: W + 40, gapY, gap: g, scored: false,
                    moving, ph: Math.random() * 6, baseY: gapY,
                    range: 24 + this.level * 4
                });
            }

            for (const p of this.pipes) {
                p.x -= this.scroll * dt;
                if (p.moving) {
                    p.ph += dt * 1.6;
                    p.gapY = p.baseY + Math.sin(p.ph) * p.range;
                    p.gapY = Math.max(50, Math.min(390 - p.gap, p.gapY));
                }
                const pipeR = { x: p.x, y: 0, w: 56, h: p.gapY };
                const pipeB = { x: p.x, y: p.gapY + p.gap, w: 56, h: 440 - (p.gapY + p.gap) };
                if (this.inv <= 0 && (Ren.hit(bird, pipeR) || Ren.hit(bird, pipeB))) {
                    this.fx.burst(this.birdX + 15, this.y + 12, [P.GOLD, P.ORANGE, P.WHITE], 24, 260, 0.6);
                    this.hit();
                    return;
                }
                if (!p.scored && p.x + 56 < this.birdX) {
                    p.scored = true;
                    this.passed++;
                    this.addScore(1, 10 * this.level);
                    Sound.coin();
                    // Every 10 pipes: level up. Every 20: boss.
                    if (this.passed % 20 === 0) this.spawnBoss();
                    else if (this.passed % 10 === 0) this.nextLevel();
                }
            }
            this.pipes = this.pipes.filter(p => p.x > -80);
        }

        spawnBoss() {
            this.pipes = [];
            const stamina = this.pick([19, 24, 31]);
            this.boss = {
                x: W - 150, y: 160, w: 96, h: 72,
                stamina, maxStamina: stamina, ph: 0, eggs: [], eggT: 1.4, diveT: 2.4, diving: 0
            };
            Sound.bossWarn();
            UI.toast('⚠ SKY TYRANT — SURVIVE!', 'error');
        }

        updateBoss(dt, bird) {
            const b = this.boss;
            b.stamina -= dt;
            b.ph += dt * 1.3;
            b.y = 150 + Math.sin(b.ph) * 110;

            // Dive attacks
            b.diveT -= dt;
            if (b.diveT <= 0 && b.diving <= 0) {
                b.diveT = this.pick([3.4, 2.5, 1.8]);
                b.diving = 1.1;
                Sound.hit();
            }
            if (b.diving > 0) {
                b.diving -= dt;
                b.x -= 360 * dt;
                b.y += (this.y - b.y) * 2.4 * dt;
            } else {
                b.x += ((W - 150) - b.x) * 1.8 * dt;
            }

            // Egg bombs
            b.eggT -= dt;
            if (b.eggT <= 0) {
                b.eggT = this.pick([1.3, 0.95, 0.68]) / this.D;
                b.eggs.push({ x: b.x + 40, y: b.y + b.h, w: 16, h: 20, vx: -160, vy: 70 });
                Sound.shoot();
            }
            for (const e of b.eggs) {
                e.x += e.vx * dt;
                e.vy += 340 * dt;
                e.y += e.vy * dt;
                if (this.inv <= 0 && Ren.hit(bird, e)) {
                    e.dead = true;
                    this.fx.burst(e.x, e.y, [P.WHITE, P.YELLOW], 18, 240, 0.5);
                    this.hit();
                    return;
                }
            }
            b.eggs = b.eggs.filter(e => !e.dead && e.x > -40 && e.y < H + 40);

            if (this.inv <= 0 && Ren.hit(bird, b)) {
                this.fx.burst(this.birdX + 15, this.y + 12, [P.RED, P.ORANGE], 26, 280, 0.6);
                this.hit();
                return;
            }

            if (b.stamina <= 0) {
                this.fx.burst(b.x + 48, b.y + 36, [P.ORANGE, P.YELLOW, P.WHITE, P.RED], 60, 400, 1.0);
                Sound.bossDie();
                UI.shake(12);
                this.addScore(1, 3000);
                this.boss = null;
                this.spawnT = 1.4;
                this.nextLevel();
            }
        }

        hit() {
            UI.shake(8);
            this.loseLife();
        }

        draw(ctx) {
            // Sky gradient by bands — no smooth gradient, keeps it 8-bit
            const bands = ['#4ec0ca', '#5ac8d2', '#68d0da', '#78d8e2'];
            bands.forEach((c, i) => R(ctx, 0, i * 110, W, 110, c));

            for (const c of this.clouds) {
                c.x -= 18 * (1 / 60);
                if (c.x < -c.w) { c.x = W + 40; c.y = 40 + Math.random() * 130; }
                R(ctx, c.x, c.y, c.w, 14, P.WHITE);
                R(ctx, c.x + 10, c.y - 10, c.w * 0.6, 12, P.WHITE);
            }

            // Pipes
            for (const p of this.pipes) {
                const topH = p.gapY;
                const botY = p.gapY + p.gap;
                R(ctx, p.x, 0, 56, topH, P.GREEN);
                R(ctx, p.x + 6, 0, 12, topH, P.LIME);
                R(ctx, p.x + 44, 0, 10, topH, P.DKGREEN);
                R(ctx, p.x - 5, topH - 26, 66, 26, P.GREEN);
                R(ctx, p.x - 5, topH - 26, 66, 5, P.LIME);
                R(ctx, p.x - 5, topH - 6, 66, 6, P.DKGREEN);

                R(ctx, p.x, botY, 56, 440 - botY, P.GREEN);
                R(ctx, p.x + 6, botY, 12, 440 - botY, P.LIME);
                R(ctx, p.x + 44, botY, 10, 440 - botY, P.DKGREEN);
                R(ctx, p.x - 5, botY, 66, 26, P.GREEN);
                R(ctx, p.x - 5, botY, 66, 5, P.LIME);
                R(ctx, p.x - 5, botY + 20, 66, 6, P.DKGREEN);
                if (p.moving) R(ctx, p.x + 22, botY + 8, 12, 10, P.YELLOW);
            }

            if (this.boss) this.drawBoss(ctx, this.boss);

            // Ground
            R(ctx, 0, 440, W, 40, '#ded895');
            R(ctx, 0, 440, W, 6, '#a8c060');
            for (let x = -(this.groundScroll % 32); x < W; x += 32) {
                R(ctx, x, 446, 16, 5, '#c4bd7c');
            }

            // Bird
            if (!(this.inv > 0 && Math.floor(this.inv * 12) % 2)) this.drawBird(ctx);

            this.fx.draw(ctx);
            drawHUD(ctx, this, 'PIPES ' + this.passed);
            if (this.boss) drawBossBar(ctx, 'SKY TYRANT — OUTLAST', this.boss.stamina, this.boss.maxStamina);
        }

        drawBird(ctx) {
            const x = this.birdX, y = this.y;
            ctx.save();
            ctx.translate(Math.round(x + 15), Math.round(y + 12));
            ctx.rotate(this.rot * 0.5);
            // Body — shaded round belly with a highlight and shadowed underside
            R(ctx, -15, -12, 26, 22, P.GOLD);
            R(ctx, -15, -12, 26, 6, lighten(P.GOLD, 0.3));
            R(ctx, -15, 4, 26, 6, '#d89820');
            R(ctx, -11, -14, 18, 4, P.YELLOW);
            R(ctx, -15, 6, 26, 4, '#b87810');
            // Tail feathers
            R(ctx, -19, -4, 6, 3, '#c07010');
            R(ctx, -19, 0, 6, 3, '#d89820');
            R(ctx, -19, 4, 6, 3, '#c07010');
            // Face
            R(ctx, 3, -8, 8, 8, P.WHITE);
            R(ctx, 3, -8, 8, 3, '#f0f0f0');
            R(ctx, 6, -6, 4, 5, P.VOID);
            R(ctx, 7, -6, 1, 1, P.WHITE);
            // Beak — two-tone with a nostril dot
            R(ctx, 11, -2, 8, 6, P.ORANGE);
            R(ctx, 11, -2, 8, 2, lighten(P.ORANGE, 0.3));
            R(ctx, 11, 2, 6, 3, '#c05a10');
            R(ctx, 13, 0, 1, 1, '#8a3f0a');
            // Wing flap — layered feather rows
            const wing = Math.floor(this.wingT * 12) % 3;
            const wy = [-6, 0, 5][wing];
            R(ctx, -13, wy, 16, 7, '#e8c020');
            R(ctx, -13, wy, 16, 2, P.YELLOW);
            R(ctx, -13, wy + 5, 16, 2, '#b8860b');
            R(ctx, -9, wy + 2, 3, 5, '#c8980c');
            ctx.restore();
        }

        drawBoss(ctx, b) {
            const dive = b.diving > 0;
            const body = dive ? P.DKRED : '#6a3d8f';
            const dk = darken(body, 0.3);

            // Body — shaded torso with belly plating
            panel(ctx, b.x, b.y + 12, b.w, 46, body, 0.3, 0.3);
            R(ctx, b.x + 10, b.y + 40, b.w - 20, 14, lighten(body, 0.15));
            for (let i = 0; i < 3; i++) R(ctx, b.x + 14 + i * 20, b.y + 42, 12, 4, dk);
            // Head — crested, with brow ridges over the eyes
            panel(ctx, b.x + 8, b.y, b.w - 16, 18, dive ? P.RED : P.PURPLE, 0.35, 0.3);
            R(ctx, b.x + 20, b.y - 8, 6, 10, P.MAGENTA);
            R(ctx, b.x + 40, b.y - 10, 6, 12, P.MAGENTA);
            R(ctx, b.x + 60, b.y - 8, 6, 10, P.MAGENTA);
            R(ctx, b.x + 16, b.y + 8, 14, 12, P.YELLOW);
            R(ctx, b.x + 56, b.y + 8, 14, 12, P.YELLOW);
            R(ctx, b.x + 16, b.y + 8, 14, 3, lighten(P.YELLOW, 0.3));
            R(ctx, b.x + 56, b.y + 8, 14, 3, lighten(P.YELLOW, 0.3));
            R(ctx, b.x + 20, b.y + 12, 6, 7, P.VOID);
            R(ctx, b.x + 60, b.y + 12, 6, 7, P.VOID);
            R(ctx, b.x + 21, b.y + 13, 2, 2, P.WHITE);
            R(ctx, b.x + 61, b.y + 13, 2, 2, P.WHITE);
            // Beak — layered with nostril
            R(ctx, b.x - 14, b.y + 26, 18, 12, P.ORANGE);
            R(ctx, b.x - 14, b.y + 26, 18, 4, lighten(P.ORANGE, 0.3));
            R(ctx, b.x - 14, b.y + 34, 14, 4, '#c05a10');
            // Wings — feathered rows instead of a flat slab
            const flap = Math.floor(this.anim * 8) % 2 ? -16 : 10;
            const wingC = dive ? P.RED : P.MAGENTA;
            R(ctx, b.x - 24, b.y + 20 + flap, 34, 12, wingC);
            R(ctx, b.x + b.w - 10, b.y + 20 + flap, 34, 12, wingC);
            R(ctx, b.x - 24, b.y + 20 + flap, 34, 3, lighten(wingC, 0.3));
            R(ctx, b.x + b.w - 10, b.y + 20 + flap, 34, 3, lighten(wingC, 0.3));
            R(ctx, b.x - 10, b.y + 28 + flap, 16, 3, darken(wingC, 0.25));
            R(ctx, b.x + b.w - 6, b.y + 28 + flap, 16, 3, darken(wingC, 0.25));
            outline(ctx, b.x, b.y + 12, b.w, 46, 'rgba(0,0,0,0.35)');

            for (const e of b.eggs) {
                R(ctx, e.x, e.y, e.w, e.h, P.WHITE);
                R(ctx, e.x, e.y, e.w, 3, '#f5f5f5');
                R(ctx, e.x + 3, e.y + 4, 6, 8, '#e0e0e0');
            }
        }
    }

    // ═══════════════════════════════════════════════════════════
    // 10 · RUNNER
    // ═══════════════════════════════════════════════════════════
    class RunnerGame extends Game {
        constructor(e) { super(e); this.name = 'NEON RUNNER'; this.musicPattern = [220, 262, 294, 262]; }

        reset() {
            this.fx = new Particles();
            this.groundY = 392;
            this.pw = 26; this.ph = 46; this.crouchH = 26;
            this.y = this.groundY - this.ph;
            this.vy = 0;
            this.gr = true;
            this.crouch = false;
            this.jumps = 0;
            this.maxJumps = [2, 2, 1][this.DI];
            this.obs = [];
            this.flyers = [];
            this.spawnT = 0;
            this.dist = 0;
            this.boss = null;
            this.nextBoss = this.pick([900, 700, 550]);
            this.bossKills = 0;
            this.frame = 0; this.frameT = 0;
            this.inv = 0;
            this.stars = makeStars(36, 260);
            this.hills = Array.from({ length: 6 }, (_, i) => ({ x: i * 130, h: 40 + Math.random() * 50 }));
            this.anim = 0;
        }

        respawn() {
            this.obs = [];
            this.flyers = [];
            if (this.boss) this.boss.projectiles = [];
            this.y = this.groundY - this.ph;
            this.vy = 0;
            this.inv = 1.6;
        }

        get speed() { return this.ramp([300, 340, 380][this.DI], 9, [620, 720, 840][this.DI]); }

        update(dt) {
            this.anim += dt;
            this.fx.update(dt);
            if (this.inv > 0) this.inv -= dt;
            const spd = this.speed;
            this.dist += spd * dt * 0.1;

            this.frameT += dt;
            if (this.frameT > 0.07) { this.frameT = 0; this.frame = (this.frame + 1) % 4; }

            const i = this.E.input.p1;
            const jumpPressed = (i.action || i.up);
            if (jumpPressed && !this._jHeld && this.jumps < this.maxJumps) {
                this.vy = -560;
                this.gr = false;
                this.jumps++;
                this.jumps > 1 ? Sound.doubleJump() : Sound.jump();
                this.fx.emit(112, this.y + this.ph, P.CYAN, 6, 140, 0.3);
            }
            this._jHeld = jumpPressed;

            this.crouch = !!i.down;
            if (this.crouch && !this.gr) this.vy += 2600 * dt;

            this.vy += 1650 * dt;
            this.y += this.vy * dt;
            const curH = this.crouch ? this.crouchH : this.ph;
            const floor = this.groundY - curH;
            if (this.y >= floor) { this.y = floor; this.vy = 0; this.gr = true; this.jumps = 0; }

            const player = { x: 100, y: this.y, w: this.pw, h: curH };

            // Spawning
            this.spawnT -= dt;
            if (this.spawnT <= 0 && !this.boss) {
                this.spawnT = Math.max(0.34, ([1.25, 1.0, 0.78][this.DI]) - this.dist * 0.0018) / this.D;
                const r = Math.random();
                if (r < 0.3) this.obs.push({ x: W + 40, w: 16, h: 28, kind: 'cactus' });
                else if (r < 0.52) this.obs.push({ x: W + 40, w: 22, h: 48, kind: 'tall' });
                else if (r < 0.7) this.obs.push({ x: W + 40, w: 52, h: 22, kind: 'rock' });
                else if (r < 0.86) {
                    // Low flyer — sits between standing head-height and crouch
                    // head-height, so it only clips a standing player; ducking clears it.
                    this.flyers.push({ x: W + 40, y: this.groundY - 58, w: 36, h: 24, ph: 0 });
                } else {
                    // High flyer — reaches down into crouch head-height too, so
                    // ducking does NOT clear it; only a jump gets you over it.
                    this.flyers.push({ x: W + 40, y: this.groundY - 40, w: 36, h: 30, ph: 0 });
                }
            }

            for (const o of this.obs) o.x -= spd * dt;
            this.obs = this.obs.filter(o => o.x > -70);
            for (const f of this.flyers) { f.x -= (spd + 70) * dt; f.ph += dt * 9; }
            this.flyers = this.flyers.filter(f => f.x > -70);

            // Collisions
            if (this.inv <= 0) {
                for (const o of this.obs) {
                    const box = { x: o.x, y: this.groundY - o.h, w: o.w, h: o.h };
                    if (Ren.hit(player, box)) {
                        this.fx.burst(o.x, box.y, [P.RED, P.ORANGE], 22, 260, 0.6);
                        this.crash();
                        return;
                    }
                }
                for (const f of this.flyers) {
                    if (Ren.hit(player, f)) {
                        this.fx.burst(f.x, f.y, [P.RED, P.MAGENTA], 22, 260, 0.6);
                        this.crash();
                        return;
                    }
                }
            }

            this.updateBoss(dt, player, spd);

            // Boss trigger
            if (!this.boss && this.dist > this.nextBoss) this.spawnBoss();

            this.addScore(1, Math.ceil(spd * dt * 0.05));
        }

        crash() {
            this.inv = 1.6;
            UI.shake(8);
            this.loseLife();
        }

        spawnBoss() {
            this.obs = [];
            this.flyers = [];
            const hp = this.pick([5, 8, 12]) + this.bossKills * 3;
            this.boss = {
                x: W + 60, y: this.groundY - 88, w: 68, h: 88,
                hp, maxHp: hp, phase: 1, t: 0, hurt: 0,
                projectiles: [], slamT: 2.0, vy: 0, gr: true, entering: true
            };
            Sound.bossWarn();
            UI.toast('⚠ NEON WARDEN', 'error');
        }

        updateBoss(dt, player, spd) {
            const b = this.boss;
            if (!b) return;
            b.t += dt;
            if (b.hurt > 0) b.hurt -= dt;
            if (b.hp <= b.maxHp * 0.5 && b.phase === 1) { b.phase = 2; b.slamT = 1.2; Sound.bossWarn(); }

            if (b.entering) {
                b.x -= 180 * dt;
                if (b.x <= 420) b.entering = false;
            } else {
                // Hovers, then slams down where you stand.
                b.slamT -= dt;
                if (b.slamT <= 0 && b.gr) {
                    b.slamT = (b.phase === 2 ? 1.3 : 2.15) / this.D;
                    b.vy = -520;
                    b.gr = false;
                }
                if (!b.gr) {
                    b.vy += 1500 * dt;
                    b.y += b.vy * dt;
                    b.x += (260 - b.x) * 0.6 * dt;
                    if (b.y >= this.groundY - b.h) {
                        b.y = this.groundY - b.h;
                        b.vy = 0; b.gr = true;
                        UI.shake(9);
                        Sound.explosion();
                        this.fx.emit(b.x + 34, this.groundY, P.CYAN, 20, 320, 0.5);
                        // Shockwave rolls toward the player.
                        b.projectiles.push({ x: b.x, y: this.groundY - 16, w: 22, h: 16, vx: -420, ground: true });
                        if (b.phase === 2) {
                            b.projectiles.push({ x: b.x, y: this.groundY - 70, w: 18, h: 18, vx: -340, ground: false });
                        }
                    }
                } else {
                    b.x += (400 - b.x) * 0.8 * dt;
                }
            }

            for (const p of b.projectiles) p.x += p.vx * dt;
            b.projectiles = b.projectiles.filter(p => p.x > -50);

            if (this.inv <= 0) {
                for (const p of b.projectiles) {
                    if (Ren.hit(player, p)) {
                        this.fx.burst(p.x, p.y, [P.CYAN, P.WHITE], 20, 240, 0.5);
                        this.crash();
                        return;
                    }
                }
            }

            // Damage: stomp the crest while descending.
            if (Ren.hit(player, b)) {
                if (this.vy > 0 && this.y + player.h < b.y + 30) {
                    b.hp--;
                    b.hurt = 0.2;
                    this.vy = -480;
                    this.jumps = Math.max(0, this.jumps - 1);
                    Sound.bossHit();
                    this.fx.emit(b.x + 34, b.y, P.YELLOW, 16, 260, 0.5);
                    if (b.hp <= 0) {
                        this.fx.burst(b.x + 34, b.y + 44, [P.CYAN, P.WHITE, P.MAGENTA], 60, 400, 1.0);
                        Sound.bossDie();
                        UI.shake(12);
                        this.addScore(1, 2500);
                        this.bossKills++;
                        this.boss = null;
                        this.nextBoss = this.dist + this.pick([900, 700, 550]);
                        this.nextLevel();
                        return;
                    }
                } else if (this.inv <= 0) {
                    this.crash();
                    return;
                }
            }
        }

        draw(ctx) {
            // Night city
            R(ctx, 0, 0, W, H, '#12102a');
            Ren.dither(ctx, 0, 0, W, 200, '#12102a', '#191640', 8);
            drawStars(ctx, this.stars, 1 / 240, P.WHITE);

            // Moon
            R(ctx, 520, 56, 40, 40, '#f0f0d0');
            R(ctx, 534, 66, 10, 10, '#d8d8b8');
            R(ctx, 546, 82, 6, 6, '#d8d8b8');

            // Skyline parallax
            const off = (this.dist * 1.4) % 130;
            this.hills.forEach((hl, i) => {
                const x = ((i * 130 - off) % (W + 260)) - 130;
                R(ctx, x, this.groundY - hl.h, 96, hl.h, '#1d1a45');
                for (let wy = 0; wy < hl.h - 12; wy += 16) {
                    for (let wx = 0; wx < 84; wx += 20) {
                        const lit = ((i * 7 + wx + wy) % 5) < 2;
                        R(ctx, x + 8 + wx, this.groundY - hl.h + 10 + wy, 10, 8, lit ? '#ffd75e' : '#2a2660');
                    }
                }
            });

            // Ground
            R(ctx, 0, this.groundY, W, H - this.groundY, '#1a1836');
            R(ctx, 0, this.groundY, W, 3, P.CYAN);
            const gs = (this.dist * 10) % 40;
            for (let x = -gs; x < W; x += 40) R(ctx, x, this.groundY + 14, 20, 3, '#2a2660');

            // Obstacles
            for (const o of this.obs) {
                const oy = this.groundY - o.h;
                if (o.kind === 'cactus') {
                    R(ctx, o.x + 5, oy, 7, o.h, '#2fbf71');
                    R(ctx, o.x, oy + 9, 6, 5, '#2fbf71');
                    R(ctx, o.x + 11, oy + 14, 6, 5, '#2fbf71');
                } else if (o.kind === 'tall') {
                    R(ctx, o.x + 7, oy, 9, o.h, '#a44bd6');
                    R(ctx, o.x, oy + 12, 7, 6, '#a44bd6');
                    R(ctx, o.x + 16, oy + 20, 7, 6, '#a44bd6');
                    R(ctx, o.x + 5, oy, 13, 5, P.MAGENTA);
                } else {
                    R(ctx, o.x, oy, o.w, o.h, '#4a4a6a');
                    R(ctx, o.x, oy, o.w, 4, '#6a6a8a');
                    R(ctx, o.x + 8, oy + 10, 14, 5, '#33334d');
                }
            }

            // Flyers
            for (const f of this.flyers) {
                R(ctx, f.x + 10, f.y + 6, 20, 9, '#ff6b9d');
                R(ctx, f.x + 26, f.y + 4, 8, 6, '#ff6b9d');
                R(ctx, f.x + 30, f.y + 7, 6, 3, P.ORANGE);
                R(ctx, f.x + 28, f.y + 5, 3, 3, P.VOID);
                const wy = Math.sin(f.ph) * 7;
                R(ctx, f.x, f.y + 6 + wy, 14, 5, '#d64b7d');
                R(ctx, f.x + 20, f.y + 6 - wy, 12, 5, '#d64b7d');
            }

            if (this.boss) this.drawBoss(ctx, this.boss);

            // Player
            if (!(this.inv > 0 && Math.floor(this.inv * 12) % 2)) this.drawRunner(ctx);

            this.fx.draw(ctx);
            drawHUD(ctx, this, String(Math.floor(this.dist)).padStart(5, '0') + 'm');
            if (this.bossKills > 0) TXT(ctx, '💀' + this.bossKills, 12, 60, 9, P.MAGENTA);
            if (this.boss) drawBossBar(ctx, 'NEON WARDEN', this.boss.hp, this.boss.maxHp);
        }

        drawRunner(ctx) {
            const h = this.crouch ? this.crouchH : this.ph;
            const y = this.crouch ? this.groundY - this.crouchH : this.y;
            const x = 100;
            const step = this.gr ? this.frame % 2 : 0;
            const armor = '#0a8fb0';
            if (this.crouch) {
                panel(ctx, x - 4, y, this.pw + 12, h, P.CYAN, 0.3, 0.3);
                R(ctx, x + 22, y + 4, 6, 5, P.WHITE);
                R(ctx, x + 23, y + 5, 2, 2, '#00e0ff');
                panel(ctx, x - 2 + step * 4, y + h, 6, 5, armor, 0.3, 0.3);
                panel(ctx, x + 16 - step * 4, y + h, 6, 5, armor, 0.3, 0.3);
            } else {
                // Jetpack (behind torso), then torso/head/visor with panel shading.
                panel(ctx, x - 6, y + 14, 6, 16, '#333', 0.3, 0.3);
                R(ctx, x - 5, y + 30, 4, 4 + (this.gr ? 0 : 6), Math.floor(this.anim * 20) % 2 ? P.ORANGE : P.YELLOW);
                panel(ctx, x + 3, y + 12, 20, 20, P.CYAN, 0.35, 0.3);
                R(ctx, x + 3, y + 12, 20, 3, lighten(P.CYAN, 0.35));
                panel(ctx, x + 5, y, 18, 12, P.CYAN, 0.4, 0.25);
                R(ctx, x + 16, y + 4, 5, 4, P.WHITE);
                R(ctx, x + 17, y + 5, 2, 2, '#00e0ff');
                // Chest core light
                R(ctx, x + 10, y + 20, 6, 6, darken(P.CYAN, 0.3));
                R(ctx, x + 11, y + 21, 4, 4, Math.floor(this.anim * 12) % 2 ? P.MAGENTA : P.WHITE);
                panel(ctx, x + 1, y + 14, 6, 12, armor, 0.3, 0.3);
                panel(ctx, x + 3 + step * 4, y + 32, 8, 14, armor, 0.3, 0.3);
                panel(ctx, x + 14 - step * 4, y + 32, 8, 14, armor, 0.3, 0.3);
                R(ctx, x + 2 + step * 4, y + 43, 10, 4, P.MAGENTA);
                R(ctx, x + 13 - step * 4, y + 43, 10, 4, P.MAGENTA);
                R(ctx, x + 2 + step * 4, y + 43, 10, 1, lighten(P.MAGENTA, 0.4));
                R(ctx, x + 13 - step * 4, y + 43, 10, 1, lighten(P.MAGENTA, 0.4));
                // Speed streaks
                if (this.gr) for (let k = 0; k < 3; k++) R(ctx, x - 14 - k * 10, y + 16 + k * 8, 8, 2, 'rgba(60,188,252,0.4)');
            }
        }

        drawBoss(ctx, b) {
            const flash = b.hurt > 0 && Math.floor(b.hurt * 20) % 2;
            const body = flash ? P.WHITE : (b.phase === 2 ? '#c0287a' : '#5a3fa0');
            const dk = darken(body, 0.3);

            panel(ctx, b.x, b.y + 16, b.w, b.h - 16, body, 0.3, 0.35);
            panel(ctx, b.x + 10, b.y, b.w - 20, 20, body, 0.35, 0.3);
            R(ctx, b.x, b.y + b.h - 10, b.w, 3, dk);
            // Chest energy seam
            R(ctx, b.x + b.w / 2 - 2, b.y + 20, 4, b.h - 30, lighten(body, 0.3));
            // Crest — the stomp target, gradient-shaded
            R(ctx, b.x + 16, b.y - 12, 10, 14, P.YELLOW);
            R(ctx, b.x + 16, b.y - 12, 4, 14, lighten(P.YELLOW, 0.35));
            R(ctx, b.x + 42, b.y - 12, 10, 14, P.YELLOW);
            R(ctx, b.x + 42, b.y - 12, 4, 14, lighten(P.YELLOW, 0.35));
            // Eyes — deep sockets with glowing core
            R(ctx, b.x + 14, b.y + 24, 14, 10, P.VOID);
            R(ctx, b.x + 40, b.y + 24, 14, 10, P.VOID);
            const glow = Math.floor(this.anim * 8) % 2;
            R(ctx, b.x + 17, b.y + 27, 8, 5, glow ? P.RED : P.ORANGE);
            R(ctx, b.x + 43, b.y + 27, 8, 5, glow ? P.RED : P.ORANGE);
            R(ctx, b.x + 19, b.y + 28, 3, 2, P.WHITE);
            R(ctx, b.x + 45, b.y + 28, 3, 2, P.WHITE);
            // Arms — segmented with joint highlights
            panel(ctx, b.x - 12, b.y + 34, 14, 30, body, 0.3, 0.3);
            panel(ctx, b.x + b.w - 2, b.y + 34, 14, 30, body, 0.3, 0.3);
            R(ctx, b.x - 10, b.y + 48, 10, 3, dk);
            R(ctx, b.x + b.w, b.y + 48, 10, 3, dk);
            outline(ctx, b.x, b.y + 16, b.w, b.h - 16, 'rgba(0,0,0,0.35)');

            for (const p of b.projectiles) {
                if (p.ground) {
                    R(ctx, p.x, p.y, p.w, p.h, P.CYAN);
                    R(ctx, p.x + 4, p.y + 4, p.w - 8, p.h - 8, P.WHITE);
                } else {
                    R(ctx, p.x, p.y, p.w, p.h, P.MAGENTA);
                    R(ctx, p.x + 4, p.y + 4, p.w - 8, p.h - 8, P.PINK);
                }
            }
        }
    }

    // ═══════════════════════════════════════════════════════════
    // REGISTRY — the single map the Engine reads
    // ═══════════════════════════════════════════════════════════
    window.GAMES = {
        mario: Platformer,
        contra: Shooter,
        snake: SnakeGame,
        pong: PongGame,
        tetris: TetrisGame,
        breakout: BreakoutGame,
        invaders: InvadersGame,
        racer: RacerGame,
        flappy: FlappyGame,
        sonic: RunnerGame
    };

    // Legacy aliases — anything that still refers to the old names keeps working.
    window.Platformer = Platformer;
    window.Shooter = Shooter;
    window.Snake = SnakeGame;
    window.Pong = PongGame;
    window.Tetris = TetrisGame;
    window.Breakout = BreakoutGame;
    window.Invaders = InvadersGame;
    window.Racer = RacerGame;
    window.Flappy = FlappyGame;
    window.Runner = RunnerGame;
    window.Particles = Particles;

    console.log('🕹️ 10 games loaded — bosses armed.');
})();
