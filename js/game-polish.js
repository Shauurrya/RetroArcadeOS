/**
 * ═══════════════════════════════════════════════════════════
 * GAME POLISH — Visual Enhancements, Difficulty, & Mechanics
 * Overrides all base game classes with premium versions
 * ═══════════════════════════════════════════════════════════
 */

// ═══ DIFFICULTY SYSTEM ═══
function getDiff() {
    const d = (window.engineRef || {}).difficulty || Storage.loadSettings().difficulty || 'medium';
    return { easy: 0, medium: 1, hard: 2 }[d] || 1;
}

// ═══ PARTICLE SYSTEM ═══
class Particles {
    constructor() { this.ps = []; }
    emit(x, y, color, count, spread, life) {
        for (let i = 0; i < count; i++) {
            this.ps.push({
                x, y,
                vx: (Math.random() - 0.5) * spread,
                vy: (Math.random() - 0.8) * spread,
                life: life || 0.6,
                maxLife: life || 0.6,
                color,
                size: Math.random() * 4 + 2
            });
        }
    }
    update(dt) {
        this.ps.forEach(p => {
            p.x += p.vx * dt * 100;
            p.y += p.vy * dt * 100;
            p.vy += dt * 200;
            p.life -= dt;
        });
        this.ps = this.ps.filter(p => p.life > 0);
    }
    draw(ctx) {
        this.ps.forEach(p => {
            ctx.globalAlpha = p.life / p.maxLife;
            ctx.fillStyle = p.color;
            ctx.fillRect(p.x, p.y, p.size, p.size);
        });
        ctx.globalAlpha = 1;
    }
}

// ═══════════════════════════════════════════════════════
// RUNNER — Chrome Dino Style with Crouch, Bosses, etc.
// ═══════════════════════════════════════════════════════
Runner = class extends Game {
    constructor(e) { super(e); this.name = "RUNNER" }
    reset() {
        const d = getDiff();
        this.groundY = 380;
        this.playerH = 44;
        this.playerW = 24;
        this.crouching = false;
        this.crouchH = 24;
        this.y = this.groundY - this.playerH;
        this.vy = 0;
        this.gr = true;
        this.obs = [];
        this.flyingObs = [];
        this.t = 0;
        this.spd = [250, 300, 350][d];
        this.maxSpd = [550, 700, 900][d];
        this.dist = 0;
        this.stars = Array.from({length: 40}, () => ({
            x: Math.random() * 640,
            y: Math.random() * 200,
            s: Math.random() * 2 + 0.5,
            b: Math.random()
        }));
        this.clouds = Array.from({length: 5}, () => ({
            x: Math.random() * 800,
            y: Math.random() * 120 + 20,
            w: Math.random() * 50 + 30
        }));
        this.fx = new Particles();
        this.groundTex = Array.from({length: 30}, () => ({
            x: Math.random() * 700,
            w: Math.random() * 3 + 1
        }));
        // Boss system
        this.boss = null;
        this.bossInterval = [2000, 1500, 1000][d];
        this.nextBoss = this.bossInterval;
        this.bossesDefeated = 0;
        this.jumpCount = 0;
        this.maxJumps = [2, 2, 1][d]; // double jump on easy/medium
        this.runFrame = 0;
        this.runTimer = 0;
        this.milestone = 0;
        this.flashTimer = 0;
        this.dayNight = 0; // cycles between day and night
    }

    update(dt) {
        const d = getDiff();
        this.spd = Math.min(this.maxSpd, [250, 300, 350][d] + this.dist * [3, 5, 8][d]);
        this.dist += dt;
        this.fx.update(dt);
        this.dayNight = Math.sin(this.dist * 0.1);

        // Run animation
        this.runTimer += dt;
        if (this.runTimer > 0.08) { this.runTimer = 0; this.runFrame = (this.runFrame + 1) % 4; }

        // Milestone flash
        const newMile = Math.floor(this.dist * 10);
        if (newMile > this.milestone && newMile % 50 === 0) {
            this.milestone = newMile;
            this.flashTimer = 0.5;
            Sound.coin();
        }
        if (this.flashTimer > 0) this.flashTimer -= dt;

        // JUMP
        if ((this.E.input.p1.action || this.E.input.p1.up) && this.jumpCount < this.maxJumps) {
            this.vy = -550;
            this.gr = false;
            this.jumpCount++;
            Sound.jump();
            this.E.input.p1.action = false;
            this.E.input.p1.up = false;
            this.fx.emit(112, this.y + this.playerH, '#888', 5, 3, 0.3);
        }

        // CROUCH (down arrow)
        this.crouching = this.E.input.p1.down;
        if (this.crouching && !this.gr) {
            this.vy += 3000 * dt; // fast fall
        }

        this.vy += 1600 * dt;
        this.y += this.vy * dt;
        const currentH = this.crouching ? this.crouchH : this.playerH;
        const groundLevel = this.groundY - currentH;
        if (this.y > groundLevel) {
            this.y = groundLevel;
            this.vy = 0;
            this.gr = true;
            this.jumpCount = 0;
        }

        // Spawn ground obstacles
        this.t += dt;
        const spawnTime = Math.max(0.35, [1.8, 1.3, 0.9][d] - this.dist * 0.015);
        if (this.t > spawnTime) {
            this.t = 0;
            const r = Math.random();
            if (r < 0.3) this.obs.push({ x: 660, h: 25, w: 14, type: 'cactus_sm' });
            else if (r < 0.55) this.obs.push({ x: 660, h: 45, w: 20, type: 'cactus_lg' });
            else if (r < 0.75) this.obs.push({ x: 660, h: 20, w: 45, type: 'rock' });
            else {
                // Flying obstacle (pterodactyl) — must duck to avoid
                const flyH = this.crouching ? this.groundY - 50 : this.groundY - 30;
                this.flyingObs.push({ x: 660, y: flyH - 15, w: 35, h: 20, wingT: 0 });
            }
        }

        // Move obstacles
        this.obs.forEach(o => o.x -= this.spd * dt);
        this.obs = this.obs.filter(o => o.x > -60);
        this.flyingObs.forEach(o => { o.x -= (this.spd + 50) * dt; o.wingT += dt; });
        this.flyingObs = this.flyingObs.filter(o => o.x > -60);

        // Ground collision
        const pH = this.crouching ? this.crouchH : this.playerH;
        const pTop = this.y;
        const pBot = pTop + pH;
        const pL = 100, pR = 100 + this.playerW;

        this.obs.forEach(o => {
            const oL = o.x, oR = o.x + o.w, oT = this.groundY - o.h, oB = this.groundY;
            if (pR > oL && pL < oR && pBot > oT && pTop < oB) {
                this.fx.emit(o.x, oT, '#e74c3c', 12, 5, 0.5);
                this.gameOver(); UI.shake();
            }
        });

        // Flying obstacle collision
        this.flyingObs.forEach(o => {
            if (pR > o.x && pL < o.x + o.w && pBot > o.y && pTop < o.y + o.h) {
                this.fx.emit(o.x, o.y, '#e74c3c', 12, 5, 0.5);
                this.gameOver(); UI.shake();
            }
        });

        // BOSS
        if (this.dist * 100 > this.nextBoss && !this.boss) {
            this.boss = {
                x: 660, y: this.groundY - 80, w: 60, h: 80, hp: [3, 5, 8][d],
                maxHp: [3, 5, 8][d], attackT: 0, projectiles: [], phase: 0
            };
        }
        if (this.boss) {
            // Boss moves in from right
            if (this.boss.x > 500) this.boss.x -= 150 * dt;
            this.boss.attackT += dt;
            if (this.boss.attackT > [2.0, 1.5, 1.0][d]) {
                this.boss.attackT = 0;
                // Boss shoots projectiles at player
                this.boss.projectiles.push({ x: this.boss.x, y: this.boss.y + 30, vx: -300 });
                if (d >= 2) this.boss.projectiles.push({ x: this.boss.x, y: this.boss.y + 50, vx: -250 });
            }
            this.boss.projectiles.forEach(p => p.x += p.vx * dt);
            this.boss.projectiles = this.boss.projectiles.filter(p => p.x > -20);

            // Player jumps on boss to damage
            if (pR > this.boss.x && pL < this.boss.x + this.boss.w &&
                pBot > this.boss.y && pBot < this.boss.y + 25 && this.vy > 0) {
                this.boss.hp--;
                this.vy = -450;
                Sound.hit();
                this.fx.emit(this.boss.x + 30, this.boss.y, '#ff0', 15, 6, 0.4);
                if (this.boss.hp <= 0) {
                    this.fx.emit(this.boss.x + 30, this.boss.y + 40, '#f80', 25, 8, 0.6);
                    Sound.explosion();
                    this.addScore(1, 500);
                    this.bossesDefeated++;
                    this.nextBoss += this.bossInterval;
                    this.boss = null;
                }
            }

            // Boss projectile collision
            if (this.boss) {
                this.boss.projectiles.forEach(p => {
                    if (pR > p.x && pL < p.x + 12 && pBot > p.y && pTop < p.y + 8) {
                        this.gameOver(); UI.shake();
                    }
                });
                // Player body hits boss side
                if (pR > this.boss.x + 5 && pL < this.boss.x + this.boss.w - 5 &&
                    pBot > this.boss.y + 25 && pTop < this.boss.y + this.boss.h) {
                    this.gameOver(); UI.shake();
                }
            }
        }

        // Scroll scenery
        this.clouds.forEach(c => { c.x -= 25 * dt; if (c.x < -60) c.x = 700; });
        this.groundTex.forEach(g => { g.x -= this.spd * dt; if (g.x < -10) g.x = 650 + Math.random() * 50; });

        this.addScore(1, 1);
    }

    draw(ctx) {
        // Sky gradient (day/night cycle)
        const nightAmt = (this.dayNight + 1) / 2;
        const skyR = Math.floor(30 + nightAmt * 100);
        const skyG = Math.floor(30 + nightAmt * 100);
        const skyB = Math.floor(50 + nightAmt * 120);
        ctx.fillStyle = `rgb(${skyR},${skyG},${skyB})`;
        ctx.fillRect(0, 0, 640, 480);

        // Stars (visible at night)
        if (nightAmt < 0.6) {
            this.stars.forEach(s => {
                ctx.globalAlpha = Math.max(0, (0.6 - nightAmt) * (0.3 + Math.sin(this.dist * 3 + s.b * 10) * 0.3));
                ctx.fillStyle = '#fff';
                ctx.fillRect(s.x, s.y, s.s, s.s);
            });
            ctx.globalAlpha = 1;
        }

        // Moon/Sun
        const celestY = 60 + nightAmt * 30;
        ctx.fillStyle = nightAmt < 0.5 ? '#ffe066' : '#ffee88';
        ctx.beginPath();
        ctx.arc(520, celestY, 20, 0, Math.PI * 2);
        ctx.fill();

        // Clouds
        this.clouds.forEach(c => {
            ctx.fillStyle = `rgba(255,255,255,${0.08 + nightAmt * 0.12})`;
            ctx.beginPath();
            ctx.arc(c.x, c.y, c.w * 0.4, 0, Math.PI * 2);
            ctx.arc(c.x + c.w * 0.3, c.y - 5, c.w * 0.35, 0, Math.PI * 2);
            ctx.arc(c.x + c.w * 0.6, c.y, c.w * 0.3, 0, Math.PI * 2);
            ctx.fill();
        });

        // Background hills
        ctx.fillStyle = `rgb(${Math.floor(40+nightAmt*20)},${Math.floor(40+nightAmt*25)},${Math.floor(55+nightAmt*30)})`;
        for (let i = 0; i < 5; i++) {
            ctx.beginPath();
            ctx.arc(i * 180 + 50 - (this.dist * 8 % 200), this.groundY + 20, 80, Math.PI, 0);
            ctx.fill();
        }

        // Ground
        ctx.fillStyle = `rgb(${Math.floor(50+nightAmt*15)},${Math.floor(48+nightAmt*15)},${Math.floor(60+nightAmt*20)})`;
        ctx.fillRect(0, this.groundY, 640, 100);
        ctx.fillStyle = `rgb(${Math.floor(65+nightAmt*20)},${Math.floor(63+nightAmt*18)},${Math.floor(75+nightAmt*22)})`;
        ctx.fillRect(0, this.groundY, 640, 2);

        // Ground texture dots
        this.groundTex.forEach(g => {
            ctx.fillStyle = `rgba(255,255,255,0.08)`;
            ctx.fillRect(g.x, this.groundY + 6 + Math.random() * 12, g.w, 1);
        });

        // Obstacles (cactus style)
        this.obs.forEach(o => {
            if (o.type === 'cactus_sm') {
                ctx.fillStyle = '#4a7c4f';
                ctx.fillRect(o.x + 4, this.groundY - o.h, 6, o.h);
                ctx.fillRect(o.x, this.groundY - o.h + 8, 14, 5);
            } else if (o.type === 'cactus_lg') {
                ctx.fillStyle = '#3d6b42';
                ctx.fillRect(o.x + 6, this.groundY - o.h, 8, o.h);
                ctx.fillRect(o.x, this.groundY - o.h + 10, 5, 18);
                ctx.fillRect(o.x + 15, this.groundY - o.h + 15, 5, 14);
                ctx.fillRect(o.x + 2, this.groundY - o.h, 16, 6);
            } else {
                ctx.fillStyle = '#666';
                ctx.fillRect(o.x, this.groundY - o.h, o.w, o.h);
                ctx.fillStyle = '#888';
                ctx.fillRect(o.x, this.groundY - o.h, o.w, 3);
            }
        });

        // Flying obstacles (pterodactyl)
        this.flyingObs.forEach(o => {
            ctx.fillStyle = '#8b5e3c';
            ctx.fillRect(o.x + 10, o.y + 6, 18, 8);
            const wingY = Math.sin(o.wingT * 10) * 6;
            ctx.fillRect(o.x, o.y + wingY, 12, 4);
            ctx.fillRect(o.x + 25, o.y + wingY, 10, 4);
            ctx.fillStyle = '#000';
            ctx.fillRect(o.x + 26, o.y + 8, 3, 2);
        });

        // Player (dino style)
        const pH = this.crouching ? this.crouchH : this.playerH;
        const pY = this.crouching ? this.groundY - this.crouchH : this.y;
        ctx.fillStyle = '#535353';

        if (this.crouching) {
            // Crouching dino — wide and short
            ctx.fillRect(100, pY, this.playerW + 10, pH);
            ctx.fillStyle = '#fff';
            ctx.fillRect(125, pY + 3, 4, 3);
            // Legs
            ctx.fillStyle = '#535353';
            const legOff = this.runFrame % 2 === 0 ? 0 : 3;
            ctx.fillRect(105 + legOff, pY + pH, 4, 4);
            ctx.fillRect(120 - legOff, pY + pH, 4, 4);
        } else {
            // Standing dino
            ctx.fillRect(100, pY, this.playerW, pH);
            // Head
            ctx.fillRect(104, pY - 6, 18, 10);
            // Eye
            ctx.fillStyle = '#fff';
            ctx.fillRect(115, pY - 4, 4, 3);
            // Legs animation
            ctx.fillStyle = '#535353';
            if (this.gr) {
                const legOff = this.runFrame % 2 === 0 ? 0 : 4;
                ctx.fillRect(104 + legOff, pY + pH, 5, 6);
                ctx.fillRect(116 - legOff, pY + pH, 5, 6);
            } else {
                ctx.fillRect(104, pY + pH, 5, 4);
                ctx.fillRect(116, pY + pH - 3, 5, 4);
            }
            // Tail
            ctx.fillRect(96, pY + 10, 6, 4);
        }

        // Boss
        if (this.boss) {
            const b = this.boss;
            // Body
            ctx.fillStyle = '#8b0000';
            ctx.fillRect(b.x, b.y, b.w, b.h);
            // Eyes
            ctx.fillStyle = '#ff0';
            ctx.fillRect(b.x + 10, b.y + 15, 8, 6);
            ctx.fillRect(b.x + 35, b.y + 15, 8, 6);
            ctx.fillStyle = '#f00';
            ctx.fillRect(b.x + 13, b.y + 17, 4, 4);
            ctx.fillRect(b.x + 38, b.y + 17, 4, 4);
            // Horns
            ctx.fillStyle = '#555';
            ctx.fillRect(b.x + 5, b.y - 12, 6, 15);
            ctx.fillRect(b.x + b.w - 11, b.y - 12, 6, 15);
            // HP bar
            ctx.fillStyle = '#300';
            ctx.fillRect(b.x, b.y - 18, b.w, 5);
            ctx.fillStyle = '#f00';
            ctx.fillRect(b.x, b.y - 18, b.w * (b.hp / b.maxHp), 5);
            // Projectiles
            b.projectiles.forEach(p => {
                ctx.fillStyle = '#ff4400';
                ctx.fillRect(p.x, p.y, 12, 6);
                ctx.fillStyle = '#ff8800';
                ctx.fillRect(p.x + 2, p.y + 1, 8, 4);
            });
        }

        // Particles
        this.fx.draw(ctx);

        // HUD
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 14px "Press Start 2P", monospace';
        ctx.textAlign = 'right';
        const distStr = String(Math.floor(this.dist * 100)).padStart(5, '0');
        if (this.flashTimer > 0 && Math.floor(this.flashTimer * 10) % 2) {
            ctx.fillStyle = '#ff0';
        }
        ctx.fillText(distStr, 620, 30);
        ctx.fillStyle = '#888';
        ctx.font = '10px monospace';
        ctx.fillText('HI ' + String(Storage.getScore('sonic')).padStart(5, '0'), 620, 48);
        ctx.textAlign = 'left';

        // Boss count
        if (this.bossesDefeated > 0) {
            ctx.fillStyle = '#f00';
            ctx.font = '9px monospace';
            ctx.fillText('💀 ' + this.bossesDefeated, 15, 30);
        }

        // Difficulty indicator
        ctx.fillStyle = '#555';
        ctx.font = '8px monospace';
        ctx.fillText(['EASY','NORMAL','HARD'][getDiff()], 15, 470);
    }
};

// ═══════════════════════════════════════════════════════
// INVADERS — Fixed + Difficulty + Dodge Attacks
// ═══════════════════════════════════════════════════════
Invaders = class extends Game {
    constructor(e) { super(e); this.name = "INVADERS" }
    reset() {
        const d = getDiff();
        this.p = 300;
        this.lives = [4, 3, 2][d];
        this.ens = [];
        this.wave = (this.wave || 0);
        this.colors = ['#ff4444','#ff8800','#ffcc00','#44ff44','#44ccff'];
        for (let y = 0; y < [4, 5, 6][d]; y++)
            for (let x = 0; x < [7, 8, 9][d]; x++)
                this.ens.push({ x: x * 50 + 80, y: y * 36 + 40, a: true, c: this.colors[y % 5], row: y });
        this.bs = [];
        this.ebs = [];
        this.bombs = [];  // diagonal/homing attacks
        this.dir = 1;
        this.mt = 0;
        this.cd = 0;
        this.moveSpeed = [8, 10, 14][d] + this.wave * 2;
        this.dropAmt = [15, 20, 28][d];
        this.moveInterval = Math.max(0.2, [0.8, 0.6, 0.4][d] - this.wave * 0.05);
        this.shields = [
            { x: 100, w: 60, hp: [6, 4, 2][d] },
            { x: 280, w: 60, hp: [6, 4, 2][d] },
            { x: 460, w: 60, hp: [6, 4, 2][d] }
        ];
        this.fx = new Particles();
        this.starfield = Array.from({length: 60}, () => ({
            x: Math.random() * 640, y: Math.random() * 480, s: Math.random() * 1.5 + 0.5, sp: Math.random() * 30 + 10
        }));
        this.ufo = null;
        this.ufoTimer = 0;
    }

    update(dt) {
        const d = getDiff();
        this.fx.update(dt);

        // Player movement
        if (this.E.input.p1.left) this.p = Math.max(10, this.p - [250, 300, 350][d] * dt);
        if (this.E.input.p1.right) this.p = Math.min(600, this.p + [250, 300, 350][d] * dt);

        // Player shoot
        if (this.E.input.p1.action && this.cd <= 0) {
            this.bs.push({ x: this.p + 15, y: 435 });
            this.cd = [0.4, 0.3, 0.25][d];
            Sound.shoot();
            this.E.input.p1.action = false;
        }
        if (this.cd > 0) this.cd -= dt;

        // Move player bullets
        this.bs = this.bs.filter(b => { b.y -= 550 * dt; return b.y > -10; });

        // Alien formation movement
        this.mt += dt;
        if (this.mt > this.moveInterval) {
            this.mt = 0;
            let minX = 999, maxX = 0;
            this.ens.forEach(e => { if (e.a) { minX = Math.min(minX, e.x); maxX = Math.max(maxX, e.x + 28); } });
            if ((this.dir > 0 && maxX + this.moveSpeed > 620) || (this.dir < 0 && minX - this.moveSpeed < 15)) {
                this.ens.forEach(e => { if (e.a) e.y += this.dropAmt; });
                this.dir *= -1;
            } else {
                this.ens.forEach(e => { if (e.a) e.x += this.moveSpeed * this.dir; });
            }
        }

        // Enemy straight shots
        const shootChance = [0.008, 0.015, 0.025][d];
        if (Math.random() < shootChance) {
            const alive = this.ens.filter(e => e.a);
            if (alive.length) {
                const s = alive[Math.floor(Math.random() * alive.length)];
                this.ebs.push({ x: s.x + 14, y: s.y + 20 });
            }
        }

        // Diagonal/homing bombs (harder difficulties)
        if (d >= 1 && Math.random() < [0, 0.005, 0.012][d]) {
            const alive = this.ens.filter(e => e.a);
            if (alive.length) {
                const s = alive[Math.floor(Math.random() * alive.length)];
                const angle = Math.atan2(445 - s.y, this.p + 15 - s.x);
                this.bombs.push({
                    x: s.x + 14, y: s.y + 20,
                    vx: Math.cos(angle) * [0, 150, 220][d],
                    vy: Math.sin(angle) * [0, 150, 220][d]
                });
            }
        }

        // Move enemy bullets
        this.ebs = this.ebs.filter(b => { b.y += [200, 280, 360][d] * dt; return b.y < 490; });
        this.bombs = this.bombs.filter(b => { b.x += b.vx * dt; b.y += b.vy * dt; return b.y < 490 && b.x > -10 && b.x < 650; });

        // Shield hits
        [...this.ebs, ...this.bombs].forEach((b, i) => {
            this.shields.forEach(s => {
                if (s.hp > 0 && b.x > s.x && b.x < s.x + s.w && b.y > 410 && b.y < 425) {
                    s.hp--;
                    b.y = 999; // remove
                    this.fx.emit(b.x, 415, '#0f0', 4, 2, 0.3);
                }
            });
        });
        this.bs.forEach(b => {
            this.shields.forEach(s => {
                if (s.hp > 0 && b.x > s.x && b.x < s.x + s.w && b.y > 410 && b.y < 425) {
                    s.hp--;
                    b.y = -99;
                }
            });
        });

        // Player hit by enemy bullets
        [...this.ebs, ...this.bombs].forEach(b => {
            if (Math.abs(b.x - this.p - 15) < 16 && Math.abs(b.y - 445) < 12) {
                this.lives--;
                b.y = 999;
                this.fx.emit(this.p + 15, 445, '#f00', 15, 5, 0.5);
                Sound.explosion(); UI.shake();
                if (this.lives <= 0) this.gameOver();
            }
        });

        // Player bullets hit aliens
        this.bs.forEach((b, bi) => {
            this.ens.forEach(e => {
                if (e.a && Math.abs(b.x - e.x - 14) < 16 && Math.abs(b.y - e.y - 10) < 14) {
                    e.a = false;
                    this.bs[bi] = { x: -99, y: -99 };
                    const pts = (5 - e.row) * [15, 20, 30][d];
                    this.addScore(1, pts);
                    this.fx.emit(e.x + 14, e.y + 10, e.c, 10, 4, 0.4);
                    Sound.explosion();
                }
            });
        });
        this.bs = this.bs.filter(b => b.y > -10);

        // UFO bonus
        this.ufoTimer += dt;
        if (!this.ufo && this.ufoTimer > 15) {
            this.ufo = { x: -40, y: 20 };
            this.ufoTimer = 0;
        }
        if (this.ufo) {
            this.ufo.x += 120 * dt;
            if (this.ufo.x > 660) this.ufo = null;
            else {
                this.bs.forEach(b => {
                    if (this.ufo && Math.abs(b.x - this.ufo.x - 20) < 22 && Math.abs(b.y - this.ufo.y - 8) < 12) {
                        this.addScore(1, 300);
                        this.fx.emit(this.ufo.x + 20, this.ufo.y, '#f0f', 20, 6, 0.5);
                        Sound.coin();
                        this.ufo = null;
                        b.y = -99;
                    }
                });
            }
        }

        // Scrolling starfield
        this.starfield.forEach(s => { s.y += s.sp * dt; if (s.y > 480) { s.y = 0; s.x = Math.random() * 640; } });

        // Wave complete
        if (this.ens.every(e => !e.a)) { this.wave++; this.reset(); }

        // Aliens reached player
        if (this.ens.some(e => e.a && e.y > 425)) { this.gameOver(); UI.shake(); }
    }

    draw(ctx) {
        // Space background
        ctx.fillStyle = '#050510';
        ctx.fillRect(0, 0, 640, 480);
        this.starfield.forEach(s => {
            ctx.fillStyle = `rgba(255,255,255,${0.3 + s.s * 0.3})`;
            ctx.fillRect(s.x, s.y, s.s, s.s);
        });

        // Shields
        this.shields.forEach(s => {
            if (s.hp > 0) {
                ctx.globalAlpha = s.hp / 6;
                ctx.fillStyle = '#0f0';
                ctx.fillRect(s.x, 412, s.w, 12);
                ctx.globalAlpha = 1;
            }
        });

        // Aliens
        this.ens.forEach(e => {
            if (!e.a) return;
            ctx.fillStyle = e.c;
            // Pixel art alien body
            ctx.fillRect(e.x + 2, e.y, 24, 16);
            ctx.fillRect(e.x + 6, e.y - 4, 16, 4);
            ctx.fillRect(e.x, e.y + 4, 4, 8);
            ctx.fillRect(e.x + 24, e.y + 4, 4, 8);
            // Eyes
            ctx.fillStyle = '#000';
            ctx.fillRect(e.x + 7, e.y + 4, 4, 4);
            ctx.fillRect(e.x + 17, e.y + 4, 4, 4);
            // Legs wiggle
            const wiggle = Math.floor(this.mt * 5) % 2;
            ctx.fillStyle = e.c;
            ctx.fillRect(e.x + 4 + wiggle * 2, e.y + 16, 4, 4);
            ctx.fillRect(e.x + 20 - wiggle * 2, e.y + 16, 4, 4);
        });

        // UFO
        if (this.ufo) {
            ctx.fillStyle = '#f0f';
            ctx.fillRect(this.ufo.x + 8, this.ufo.y, 24, 10);
            ctx.fillRect(this.ufo.x, this.ufo.y + 6, 40, 6);
            ctx.fillStyle = '#ff0';
            ctx.fillRect(this.ufo.x + 16, this.ufo.y - 4, 8, 6);
        }

        // Player ship
        ctx.fillStyle = '#0f0';
        ctx.fillRect(this.p, 445, 30, 8);
        ctx.fillRect(this.p + 11, 437, 8, 8);
        ctx.fillRect(this.p + 13, 433, 4, 4);

        // Player bullets
        this.bs.forEach(b => { ctx.fillStyle = '#ff0'; ctx.fillRect(b.x - 1, b.y, 3, 10); });

        // Enemy bullets
        this.ebs.forEach(b => { ctx.fillStyle = '#f44'; ctx.fillRect(b.x - 1, b.y, 3, 10); });

        // Homing bombs
        this.bombs.forEach(b => {
            ctx.fillStyle = '#f0f';
            ctx.fillRect(b.x - 2, b.y - 2, 5, 5);
            ctx.fillStyle = '#f8f';
            ctx.fillRect(b.x - 1, b.y - 1, 3, 3);
        });

        // Particles
        this.fx.draw(ctx);

        // Lives display
        for (let i = 0; i < this.lives; i++) {
            ctx.fillStyle = '#0f0';
            ctx.fillRect(15 + i * 22, 465, 12, 5);
            ctx.fillRect(19 + i * 22, 461, 4, 4);
        }

        // Wave indicator
        ctx.fillStyle = '#555';
        ctx.font = '9px monospace';
        ctx.fillText('WAVE ' + (this.wave + 1), 560, 472);
        ctx.fillText(['EASY','NORMAL','HARD'][getDiff()], 560, 462);
    }
};

// ═══════════════════════════════════════════════════════
// Enhanced visuals for remaining games
// ═══════════════════════════════════════════════════════

// SNAKE — Enhanced with glow, grid, particles
const OrigSnake = Snake;
Snake = class extends OrigSnake {
    constructor(e) { super(e); this.fx = new Particles(); }
    reset() { super.reset(); this.fx = new Particles(); this.trail = []; }
    update(dt) {
        super.update(dt);
        this.fx.update(dt);
    }
    draw(ctx) {
        ctx.fillStyle = '#0a0a15';
        ctx.fillRect(0, 0, 640, 480);
        // Grid
        ctx.strokeStyle = 'rgba(0,255,100,0.04)';
        for (let x = 0; x < 640; x += 20) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 480); ctx.stroke(); }
        for (let y = 0; y < 480; y += 20) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(640, y); ctx.stroke(); }
        // Snake body with glow
        const drawGlowSnake = (p, c, gc) => {
            if (!p || p.dead) return;
            p.b.forEach((b, i) => {
                const alpha = 1 - i * 0.008;
                ctx.shadowColor = gc;
                ctx.shadowBlur = i === 0 ? 12 : 4;
                ctx.fillStyle = c;
                ctx.globalAlpha = alpha;
                ctx.fillRect(b.x * 20 + 1, b.y * 20 + 1, 18, 18);
                if (i === 0) {
                    // Head eyes
                    ctx.fillStyle = '#000';
                    ctx.fillRect(b.x * 20 + 4, b.y * 20 + 5, 4, 4);
                    ctx.fillRect(b.x * 20 + 12, b.y * 20 + 5, 4, 4);
                }
            });
            ctx.globalAlpha = 1;
            ctx.shadowBlur = 0;
        };
        drawGlowSnake(this.p1, '#39ff14', '#39ff14');
        drawGlowSnake(this.p2, '#00d4ff', '#00d4ff');
        // Food with pulse
        const pulse = Math.sin(Date.now() * 0.005) * 3;
        ctx.shadowColor = '#ff0040';
        ctx.shadowBlur = 10 + pulse;
        ctx.fillStyle = '#ff0040';
        ctx.fillRect(this.food.x * 20 + 2 - pulse/2, this.food.y * 20 + 2 - pulse/2, 16 + pulse, 16 + pulse);
        ctx.shadowBlur = 0;
        // Particles
        this.fx.draw(ctx);
        // Difficulty
        ctx.fillStyle = '#333';
        ctx.font = '8px monospace';
        ctx.fillText(['EASY','NORMAL','HARD'][getDiff()], 5, 475);
    }
};

// PONG — Enhanced with glow, trails, particles
const OrigPong = Pong;
Pong = class extends OrigPong {
    constructor(e) { super(e); this.fx = new Particles(); this.trail = []; }
    reset() { super.reset(); this.fx = new Particles(); this.trail = []; }
    update(dt) {
        const d = getDiff();
        // Adjust AI based on difficulty
        const origY2 = this.y2;
        super.update(dt);
        if (!this.is2P) {
            // Override AI speed based on difficulty
            this.y2 = origY2 + (this.b.y - origY2 - 50) * [1.5, 3, 6][d] * dt;
            this.y2 = Math.max(0, Math.min(380, this.y2));
        }
        this.trail.push({ x: this.b.x, y: this.b.y, life: 0.3 });
        this.trail = this.trail.filter(t => { t.life -= dt; return t.life > 0; });
        this.fx.update(dt);
    }
    draw(ctx) {
        ctx.fillStyle = '#0a0a18';
        ctx.fillRect(0, 0, 640, 480);
        // Center line
        for (let y = 0; y < 480; y += 20) {
            ctx.fillStyle = 'rgba(255,255,255,0.15)';
            ctx.fillRect(318, y, 4, 10);
        }
        // Ball trail
        this.trail.forEach(t => {
            ctx.globalAlpha = t.life;
            ctx.fillStyle = '#fff';
            ctx.fillRect(t.x, t.y, 10, 10);
        });
        ctx.globalAlpha = 1;
        // Paddles with glow
        ctx.shadowColor = '#00f0ff';
        ctx.shadowBlur = 15;
        ctx.fillStyle = '#00f0ff';
        ctx.fillRect(10, this.y1, 15, 100);
        ctx.shadowColor = '#ff3366';
        ctx.fillStyle = '#ff3366';
        ctx.fillRect(615, this.y2, 15, 100);
        ctx.shadowBlur = 0;
        // Ball
        ctx.shadowColor = '#fff';
        ctx.shadowBlur = 10;
        ctx.fillStyle = '#fff';
        ctx.fillRect(this.b.x, this.b.y, 10, 10);
        ctx.shadowBlur = 0;
        // Score display
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        ctx.font = '48px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(Math.floor(this.score.p1), 220, 60);
        ctx.fillText(Math.floor(this.score.p2), 420, 60);
        ctx.textAlign = 'left';
        this.fx.draw(ctx);
    }
};

// BREAKOUT — Rainbow bricks, particles
const OrigBreakout = Breakout;
Breakout = class extends OrigBreakout {
    constructor(e) { super(e); this.fx = new Particles(); }
    reset() {
        const d = getDiff();
        this.p = 280;
        this.b = { x: 320, y: 400, vx: [180, 220, 280][d], vy: [-250, -300, -380][d] };
        this.ks = [];
        const colors = ['#ff3366','#ff6633','#ffcc33','#33ff66','#3366ff','#cc33ff','#ff3366'];
        for (let r = 0; r < [4, 5, 7][d]; r++)
            for (let c = 0; c < 8; c++)
                this.ks.push({ x: c * 75 + 20, y: r * 28 + 40, a: true, c: colors[r % 7], hp: r < 2 && d >= 2 ? 2 : 1 });
        this.fx = new Particles();
        this.combo = 0;
    }
    update(dt) {
        const d = getDiff();
        if (this.E.input.p1.left) this.p -= [400, 500, 600][d] * dt;
        if (this.E.input.p1.right) this.p += [400, 500, 600][d] * dt;
        this.p = Math.max(0, Math.min(540, this.p));
        this.b.x += this.b.vx * dt;
        this.b.y += this.b.vy * dt;
        if (this.b.x < 5 || this.b.x > 625) this.b.vx *= -1;
        if (this.b.y < 5) this.b.vy *= -1;
        if (this.b.y > 440 && this.b.x > this.p && this.b.x < this.p + 100) {
            this.b.vy = -Math.abs(this.b.vy);
            const offset = (this.b.x - this.p - 50) / 50;
            this.b.vx += offset * 100;
            Sound.hit();
            this.combo = 0;
            this.fx.emit(this.b.x, this.b.y, '#0ff', 5, 3, 0.3);
        }
        if (this.b.y > 490) this.gameOver();
        this.ks.forEach(k => {
            if (k.a && this.b.x > k.x - 5 && this.b.x < k.x + 72 && this.b.y > k.y - 5 && this.b.y < k.y + 28) {
                k.hp--;
                if (k.hp <= 0) {
                    k.a = false;
                    this.combo++;
                    this.addScore(1, 100 * this.combo);
                    this.fx.emit(k.x + 35, k.y + 12, k.c, 12, 5, 0.5);
                }
                this.b.vy *= -1;
                Sound.coin();
            }
        });
        if (this.ks.every(k => !k.a)) this.reset();
        this.fx.update(dt);
    }
    draw(ctx) {
        ctx.fillStyle = '#0a0a20';
        ctx.fillRect(0, 0, 640, 480);
        this.ks.forEach(k => {
            if (!k.a) return;
            ctx.fillStyle = k.c;
            ctx.fillRect(k.x, k.y, 70, 22);
            ctx.fillStyle = 'rgba(255,255,255,0.3)';
            ctx.fillRect(k.x, k.y, 70, 3);
            ctx.fillStyle = 'rgba(0,0,0,0.2)';
            ctx.fillRect(k.x, k.y + 19, 70, 3);
            if (k.hp > 1) {
                ctx.fillStyle = 'rgba(255,255,255,0.5)';
                ctx.fillRect(k.x + 32, k.y + 8, 6, 6);
            }
        });
        // Paddle with glow
        ctx.shadowColor = '#00f0ff';
        ctx.shadowBlur = 12;
        ctx.fillStyle = '#00f0ff';
        ctx.fillRect(this.p, 450, 100, 12);
        ctx.shadowBlur = 0;
        // Ball
        ctx.shadowColor = '#fff';
        ctx.shadowBlur = 8;
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(this.b.x + 5, this.b.y + 5, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        // Combo
        if (this.combo > 1) {
            ctx.fillStyle = '#ff0';
            ctx.font = '12px monospace';
            ctx.fillText('x' + this.combo + ' COMBO!', 280, 470);
        }
        this.fx.draw(ctx);
    }
};

// TETRIS — Colorful pieces, ghost, grid
const OrigTetris = Tetris;
Tetris = class extends OrigTetris {
    constructor(e) { super(e); }
    reset() {
        this.grid = [];
        for (let i = 0; i < 20; i++) this.grid.push(new Array(10).fill(0));
        this.pieces = [
            { s: [[1,1,1,1]], c: '#00f0f0' },
            { s: [[1,0],[1,0],[1,1]], c: '#f0a000' },
            { s: [[0,1],[0,1],[1,1]], c: '#0000f0' },
            { s: [[1,1],[1,1]], c: '#f0f000' },
            { s: [[0,1,1],[1,1,0]], c: '#00f000' },
            { s: [[1,1,0],[0,1,1]], c: '#f00000' },
            { s: [[0,1,0],[1,1,1]], c: '#a000f0' }
        ];
        this.spawnPiece();
        this.t = 0;
        this.linesCleared = 0;
    }
    spawnPiece() {
        const p = this.pieces[Math.floor(Math.random() * this.pieces.length)];
        this.cur = { x: 4, y: 0, s: p.s.map(r => [...r]), c: p.c };
        if (this.chk(0, 0)) this.gameOver();
    }
    spawn() { this.spawnPiece(); }
    update(dt) {
        const d = getDiff();
        this.t += dt;
        let i = this.E.input.p1;
        if (i.left && !this.chk(-1, 0)) { this.cur.x--; i.left = false; }
        if (i.right && !this.chk(1, 0)) { this.cur.x++; i.right = false; }
        const dropSpeed = i.down ? 0.03 : Math.max(0.1, [0.7, 0.5, 0.3][d] - this.linesCleared * 0.01);
        if (this.t > dropSpeed) {
            this.t = 0;
            if (!this.chk(0, 1)) this.cur.y++;
            else {
                this.cur.s.forEach((r, y) => r.forEach((c, x) => {
                    if (c && this.cur.y + y >= 0) this.grid[this.cur.y + y][this.cur.x + x] = this.cur.c;
                }));
                let cleared = 0;
                this.grid = this.grid.filter(r => {
                    if (r.every(c => c)) { cleared++; return false; }
                    return true;
                });
                while (this.grid.length < 20) this.grid.unshift(new Array(10).fill(0));
                if (cleared > 0) {
                    this.linesCleared += cleared;
                    const pts = [0, 100, 300, 500, 800][cleared] * [1, 1.5, 2][d];
                    this.addScore(1, pts);
                    Sound.coin();
                }
                this.spawnPiece();
            }
        }
        if (i.up) {
            let ns = this.cur.s[0].map((_, i) => this.cur.s.map(r => r[i]).reverse());
            const old = this.cur.s;
            this.cur.s = ns;
            if (this.chk(0, 0)) this.cur.s = old;
            i.up = false;
        }
    }
    draw(ctx) {
        ctx.fillStyle = '#0a0a18';
        ctx.fillRect(0, 0, 640, 480);
        const off = 200, cs = 23;
        // Grid lines
        ctx.strokeStyle = 'rgba(255,255,255,0.05)';
        for (let x = 0; x <= 10; x++) { ctx.beginPath(); ctx.moveTo(off + x * cs, 0); ctx.lineTo(off + x * cs, 460); ctx.stroke(); }
        for (let y = 0; y <= 20; y++) { ctx.beginPath(); ctx.moveTo(off, y * cs); ctx.lineTo(off + 10 * cs, y * cs); ctx.stroke(); }
        // Placed blocks
        for (let y = 0; y < 20; y++) for (let x = 0; x < 10; x++) {
            if (this.grid[y][x]) {
                ctx.fillStyle = this.grid[y][x];
                ctx.fillRect(off + x * cs + 1, y * cs + 1, cs - 2, cs - 2);
                ctx.fillStyle = 'rgba(255,255,255,0.2)';
                ctx.fillRect(off + x * cs + 1, y * cs + 1, cs - 2, 3);
            }
        }
        // Ghost piece
        let ghostY = this.cur.y;
        while (!this.cur.s.some((r, gy) => r.some((c, gx) => c && (this.cur.y + gy + (ghostY - this.cur.y + 1) >= 20 || (this.cur.y + gy + (ghostY - this.cur.y + 1) >= 0 && this.grid[this.cur.y + gy + (ghostY - this.cur.y + 1)]?.[this.cur.x + gx]))))) ghostY++;
        this.cur.s.forEach((r, y) => r.forEach((c, x) => {
            if (c) {
                ctx.globalAlpha = 0.15;
                ctx.fillStyle = this.cur.c;
                ctx.fillRect(off + (this.cur.x + x) * cs + 1, (ghostY + y) * cs + 1, cs - 2, cs - 2);
                ctx.globalAlpha = 1;
            }
        }));
        // Current piece
        this.cur.s.forEach((r, y) => r.forEach((c, x) => {
            if (c) {
                ctx.fillStyle = this.cur.c;
                ctx.fillRect(off + (this.cur.x + x) * cs + 1, (this.cur.y + y) * cs + 1, cs - 2, cs - 2);
                ctx.fillStyle = 'rgba(255,255,255,0.3)';
                ctx.fillRect(off + (this.cur.x + x) * cs + 1, (this.cur.y + y) * cs + 1, cs - 2, 3);
            }
        }));
        // Border
        ctx.strokeStyle = 'rgba(255,255,255,0.15)';
        ctx.strokeRect(off, 0, 10 * cs, 20 * cs);
        // Info
        ctx.fillStyle = '#666';
        ctx.font = '10px monospace';
        ctx.fillText('LINES: ' + this.linesCleared, off + 10 * cs + 15, 30);
        ctx.fillText(['EASY','NORMAL','HARD'][getDiff()], off + 10 * cs + 15, 50);
    }
};

console.log('🎮 Game Polish loaded — all games enhanced!');
