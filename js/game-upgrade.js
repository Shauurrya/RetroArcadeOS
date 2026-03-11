/** GAME UPGRADE PATCH - Replaces blocks with pixel sprites + adds effects */
(function () {
    const fx = new FX();

    // ═══ PLATFORMER UPGRADE ═══
    const _platDraw = Platformer.prototype.draw;
    Platformer.prototype.draw = function (ctx) {
        ctx.save(); ctx.translate(-Math.floor(this.cam), 0);
        // Sky gradient
        const g = ctx.createLinearGradient(0, 0, 0, 480);
        g.addColorStop(0, '#3CBCFC'); g.addColorStop(0.6, '#6ED8FF'); g.addColorStop(1, '#A8E8FF');
        ctx.fillStyle = g; ctx.fillRect(this.cam, 0, 640, 480);
        // Clouds
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        for (let i = 0; i < 8; i++) {
            const cx = this.cam * 0.3 + i * 250 + this.bgOffset; const cy = 60 + i * 15 % 80;
            ctx.beginPath(); ctx.arc(cx, cy, 20, 0, Math.PI * 2); ctx.arc(cx + 15, cy - 5, 15, 0, Math.PI * 2); ctx.arc(cx + 30, cy, 18, 0, Math.PI * 2); ctx.fill();
        }
        // Hills
        ctx.fillStyle = '#228B22';
        for (let i = 0; i < 10; i++) { ctx.beginPath(); ctx.arc(this.cam * 0.5 + i * 300, 480, 120, Math.PI, 0); ctx.fill(); }
        ctx.fillStyle = '#2EA82E';
        for (let i = 0; i < 10; i++) { ctx.beginPath(); ctx.arc(this.cam * 0.5 + i * 300 + 150, 480, 80, Math.PI, 0); ctx.fill(); }
        // Map
        this.map.forEach(b => {
            if (b.t === 'floor') {
                ctx.fillStyle = '#8B4513'; ctx.fillRect(b.x, b.y, b.w, b.h); ctx.fillStyle = '#228B22'; ctx.fillRect(b.x, b.y, b.w, 8);
            } else if (b.t === 'pipe') {
                Sprites.draw(ctx, 'pipe', b.x, b.y, b.w, b.h);
            } else if (b.t === 'box') {
                Sprites.draw(ctx, 'qbox', b.x, b.y, b.w, b.h);
            } else { Sprites.draw(ctx, 'brick', b.x, b.y, b.w, b.h); }
        });
        // Coins with animation
        this.coins.forEach(c => { if (!c.taken) Sprites.draw(ctx, 'coin', c.x, c.y, c.w, c.h); });
        // Enemies as goombas
        this.ens.forEach(e => { if (e.alive) Sprites.draw(ctx, 'goomba', e.x, e.y, e.w, e.h, e.vx > 0, Math.floor(Date.now() / 300) % 2); });
        // Players as heroes
        [this.p1, this.p2].forEach(p => {
            if (!p || p.dead) return;
            const spr = p.id === 1 ? 'hero' : 'hero2';
            const flip = p.vx < 0;
            const frame = p.vx !== 0 ? Math.floor(Date.now() / 200) % 2 : 0;
            Sprites.draw(ctx, spr, p.x, p.y, p.w, p.h, flip, frame);
        });
        fx.update(1 / 60); fx.draw(ctx, 0, 0);
        ctx.restore();
    };
    const _platUp = Platformer.prototype.update;
    Platformer.prototype.update = function (dt) {
        _platUp.call(this, dt);
        this.ens.forEach(e => { if (!e.alive && e._fx !== true) { e._fx = true; fx.spawn(e.x + 14, e.y + 14, '#FFD700', 12, 150, 0.4); } });
        this.coins.forEach(c => { if (c.taken && c._fx !== true) { c._fx = true; fx.spawn(c.x + 10, c.y + 10, '#FFD700', 8, 100, 0.3, 2); } });
    };

    // ═══ SHOOTER UPGRADE ═══
    Shooter.prototype.draw = function (ctx) {
        ctx.save(); ctx.translate(-Math.floor(this.cam), 0);
        const g = ctx.createLinearGradient(0, 0, 0, 480);
        g.addColorStop(0, '#051005'); g.addColorStop(1, '#0a200a');
        ctx.fillStyle = g; ctx.fillRect(this.cam, 0, 640, 480);
        // Background trees
        for (let i = 0; i < 30; i++) {
            ctx.fillStyle = '#0a3010'; const tx = this.cam * 0.6 + i * 200;
            ctx.fillRect(tx + 15, 250, 10, 150); ctx.beginPath(); ctx.fillStyle = '#103818';
            ctx.arc(tx + 20, 250, 25, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#1a4020'; ctx.fillRect(this.cam, 400, 640, 80);
        ctx.fillStyle = '#0d2810'; ctx.fillRect(this.cam, 400, 640, 4);
        // Enemies
        this.ens.forEach(e => {
            if (e.hp > 0) {
                Sprites.draw(ctx, 'enemySoldier', e.x, e.y, e.w, e.h, true, 0);
                ctx.fillStyle = '#F00'; ctx.fillRect(e.x, e.y - 6, e.w * (e.hp / 3), 3); ctx.strokeStyle = '#000'; ctx.strokeRect(e.x, e.y - 6, e.w, 3);
            }
        });
        // Boss
        if (this.boss.active && this.boss.hp > 0) {
            Sprites.draw(ctx, 'boss', this.boss.x, this.boss.y, this.boss.w, this.boss.h);
            ctx.fillStyle = '#F00'; ctx.fillRect(this.boss.x, this.boss.y - 10, this.boss.w * (this.boss.hp / 50), 6);
            ctx.strokeStyle = '#FFF'; ctx.strokeRect(this.boss.x, this.boss.y - 10, this.boss.w, 6);
        }
        // Explosions
        this.explosions.forEach(ex => {
            const r = 30 * (1 - ex.t / 0.5);
            ctx.fillStyle = `rgba(255,140,0,${ex.t * 2})`; ctx.beginPath(); ctx.arc(ex.x + 20, ex.y + 20, r, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = `rgba(255,255,0,${ex.t})`; ctx.beginPath(); ctx.arc(ex.x + 20, ex.y + 20, r * 0.5, 0, Math.PI * 2); ctx.fill();
        });
        // Players
        [this.p1, this.p2].forEach(p => { if (p && !p.dead) Sprites.draw(ctx, 'soldier', p.x, p.y, p.w, p.h, p.dir < 0, 0); });
        // Bullets
        this.bullets.forEach(b => {
            if (b.own > 0) { ctx.fillStyle = '#FFD700'; ctx.shadowColor = '#FF0'; ctx.shadowBlur = 6; ctx.fillRect(b.x, b.y, 10, 3); ctx.shadowBlur = 0; }
            else { ctx.fillStyle = '#FF4444'; ctx.fillRect(b.x, b.y, 8, 4); }
        });
        fx.update(1 / 60); fx.draw(ctx, 0, 0);
        ctx.restore();
    };

    // ═══ SNAKE UPGRADE ═══
    Snake.prototype.draw = function (ctx) {
        ctx.fillStyle = '#080818'; ctx.fillRect(0, 0, 640, 480);
        // Grid
        ctx.strokeStyle = 'rgba(0,240,255,0.05)';
        for (let x = 0; x < 32; x++)for (let y = 0; y < 24; y++) { ctx.strokeRect(x * 20, y * 20, 20, 20); }
        // Snake bodies
        const drawSnake = (p, c1, c2) => {
            if (!p || p.dead) return;
            p.b.forEach((b, i) => {
                const a = 1 - i * 0.015; ctx.globalAlpha = a;
                if (i === 0) { Sprites.draw(ctx, 'snake_head', b.x * 20, b.y * 20, 18, 18); }
                else { ctx.fillStyle = c1; ctx.fillRect(b.x * 20 + 1, b.y * 20 + 1, 16, 16); ctx.fillStyle = c2; ctx.fillRect(b.x * 20 + 3, b.y * 20 + 3, 12, 12); }
            }); ctx.globalAlpha = 1;
        };
        drawSnake(this.p1, '#00CC00', '#00FF44');
        drawSnake(this.p2, '#0066FF', '#4488FF');
        Sprites.draw(ctx, 'food', this.food.x * 20, this.food.y * 20, 18, 18);
    };

    // ═══ TETRIS UPGRADE ═══
    const TETRIS_SHAPES = [
        { s: [[1, 1, 1, 1]], c: 0 }, { s: [[1, 1], [1, 1]], c: 1 },
        { s: [[0, 1, 0], [1, 1, 1]], c: 2 }, { s: [[1, 0], [1, 0], [1, 1]], c: 3 },
        { s: [[0, 1], [0, 1], [1, 1]], c: 4 }, { s: [[1, 1, 0], [0, 1, 1]], c: 5 }, { s: [[0, 1, 1], [1, 1, 0]], c: 6 }
    ];
    const _tetReset = Tetris.prototype.reset;
    Tetris.prototype.reset = function () {
        this.grid = []; for (let i = 0; i < 20; i++)this.grid.push(new Array(10).fill(0));
        this.colorGrid = []; for (let i = 0; i < 20; i++)this.colorGrid.push(new Array(10).fill(-1));
        this.lines = 0; this.combo = 0; this.spawnPiece(); this.t = 0;
    };
    Tetris.prototype.spawnPiece = function () {
        const p = TETRIS_SHAPES[Math.floor(Math.random() * TETRIS_SHAPES.length)];
        this.cur = { x: 4, y: 0, s: p.s.map(r => [...r]), c: p.c };
        if (this.chk(0, 0)) this.gameOver();
    };
    const _tetUpdate = Tetris.prototype.update;
    Tetris.prototype.update = function (dt) {
        this.t += dt;
        const i = this.E.input.p1;
        if (i.left && !this.chk(-1, 0)) { this.cur.x--; i.left = false; }
        if (i.right && !this.chk(1, 0)) { this.cur.x++; i.right = false; }
        const speed = Math.max(0.1, 0.5 - this.lines * 0.02);
        if (this.t > (i.down ? 0.03 : speed)) {
            this.t = 0;
            if (!this.chk(0, 1)) this.cur.y++;
            else {
                let cleared = 0;
                this.cur.s.forEach((r, y) => r.forEach((c, x) => { if (c && this.cur.y + y >= 0) { this.grid[this.cur.y + y][this.cur.x + x] = 1; this.colorGrid[this.cur.y + y][this.cur.x + x] = this.cur.c; } }));
                for (let y = 19; y >= 0; y--) {
                    if (this.grid[y].every(c => c)) {
                        this.grid.splice(y, 1); this.grid.unshift(new Array(10).fill(0));
                        this.colorGrid.splice(y, 1); this.colorGrid.unshift(new Array(10).fill(-1));
                        cleared++; y++;
                    }
                }
                if (cleared > 0) { this.combo++; const pts = [0, 100, 300, 500, 800]; this.addScore(1, (pts[cleared] || 800) * this.combo); this.lines += cleared; Sound.coin(); UI.shake(); }
                else { this.combo = 0; }
                this.spawnPiece();
            }
        }
        if (i.up) { let ns = this.cur.s[0].map((_, i) => this.cur.s.map(r => r[i]).reverse()); const old = this.cur.s; this.cur.s = ns; if (this.chk(0, 0)) this.cur.s = old; i.up = false; }
    };
    Tetris.prototype.draw = function (ctx) {
        ctx.fillStyle = '#0a0a1a'; ctx.fillRect(0, 0, 640, 480);
        const off = 200, bs = 24;
        // Border glow
        ctx.strokeStyle = '#00f0ff'; ctx.lineWidth = 2; ctx.shadowColor = '#00f0ff'; ctx.shadowBlur = 15;
        ctx.strokeRect(off - 2, 0 - 2, bs * 10 + 4, bs * 20 + 4); ctx.shadowBlur = 0; ctx.lineWidth = 1;
        // Grid lines
        ctx.strokeStyle = 'rgba(0,240,255,0.08)';
        for (let x = 0; x <= 10; x++)ctx.strokeRect(off + x * bs, 0, 0, bs * 20);
        for (let y = 0; y <= 20; y++)ctx.strokeRect(off, y * bs, bs * 10, 0);
        // Placed blocks
        for (let y = 0; y < 20; y++)for (let x = 0; x < 10; x++)if (this.grid[y][x]) {
            ctx.save(); ctx.translate(off + x * bs, y * bs); ctx.scale(bs / 16, bs / 16);
            Sprites.tetBlock(ctx, this.colorGrid[y][x]); ctx.restore();
        }
        // Current piece
        this.cur.s.forEach((r, y) => r.forEach((c, x) => {
            if (c) {
                ctx.save(); ctx.translate(off + (this.cur.x + x) * bs, (this.cur.y + y) * bs); ctx.scale(bs / 16, bs / 16);
                Sprites.tetBlock(ctx, this.cur.c); ctx.restore();
            }
        }));
        // Ghost piece
        let gy = 0; while (!this.chk(0, gy + 1)) gy++;
        if (gy > 0) this.cur.s.forEach((r, y) => r.forEach((c, x) => { if (c) { ctx.globalAlpha = 0.2; ctx.save(); ctx.translate(off + (this.cur.x + x) * bs, (this.cur.y + y + gy) * bs); ctx.scale(bs / 16, bs / 16); Sprites.tetBlock(ctx, this.cur.c); ctx.restore(); ctx.globalAlpha = 1; } }));
        // Stats
        ctx.fillStyle = '#00f0ff'; ctx.font = '12px "Press Start 2P"';
        ctx.fillText('LINES: ' + this.lines, off + bs * 10 + 20, 30);
        ctx.fillText('COMBO: x' + this.combo, off + bs * 10 + 20, 60);
        ctx.fillText('SPEED: ' + (Math.max(1, Math.floor(this.lines / 5) + 1)), off + bs * 10 + 20, 90);
    };

    // ═══ PONG UPGRADE ═══
    Pong.prototype.draw = function (ctx) {
        ctx.fillStyle = '#080820'; ctx.fillRect(0, 0, 640, 480);
        ctx.setLineDash([8, 8]); ctx.strokeStyle = 'rgba(0,240,255,0.3)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(320, 0); ctx.lineTo(320, 480); ctx.stroke(); ctx.setLineDash([]);
        // Glow paddles
        ctx.shadowColor = '#00f0ff'; ctx.shadowBlur = 15;
        ctx.fillStyle = '#00f0ff'; ctx.fillRect(10, this.y1, 15, 100);
        ctx.fillStyle = '#ff10f0'; ctx.fillRect(615, this.y2, 15, 100);
        // Ball with trail
        ctx.shadowColor = '#fff'; ctx.shadowBlur = 20;
        ctx.fillStyle = '#FFF'; ctx.fillRect(this.b.x - 1, this.b.y - 1, 12, 12);
        ctx.shadowBlur = 0;
        // Scores
        ctx.fillStyle = 'rgba(0,240,255,0.3)'; ctx.font = '48px "Press Start 2P"';
        ctx.fillText(Math.floor(this.score.p1), 200, 80);
        ctx.fillStyle = 'rgba(255,16,240,0.3)'; ctx.fillText(Math.floor(this.score.p2), 380, 80);
    };

    // ═══ INVADERS UPGRADE ═══
    Invaders.prototype.draw = function (ctx) {
        ctx.fillStyle = '#000010'; ctx.fillRect(0, 0, 640, 480);
        // Stars
        for (let i = 0; i < 50; i++) { ctx.fillStyle = `rgba(255,255,255,${0.3 + Math.random() * 0.7})`; ctx.fillRect((i * 97) % 640, (i * 131 + Date.now() * 0.01) % 480, 2, 2); }
        this.ens.forEach(e => { if (e.a) Sprites.draw(ctx, 'invader', e.x, e.y, 30, 20, false, Math.floor(Date.now() / 500) % 2); });
        Sprites.draw(ctx, 'soldier', this.p, 450, 30, 20);
        this.bs.forEach(b => { ctx.fillStyle = '#FFD700'; ctx.shadowColor = '#FF0'; ctx.shadowBlur = 8; ctx.fillRect(b.x, b.y, 4, 10); });
        ctx.shadowBlur = 0;
    };

    // ═══ BREAKOUT UPGRADE ═══
    Breakout.prototype.draw = function (ctx) {
        ctx.fillStyle = '#0a0a2a'; ctx.fillRect(0, 0, 640, 480);
        const colors = ['#FF4444', '#FF8800', '#FFD700', '#44FF44', '#4488FF'];
        this.ks.forEach((k, i) => {
            if (k.a) {
                const c = colors[Math.floor(i / 8) % 5]; ctx.fillStyle = c; ctx.shadowColor = c; ctx.shadowBlur = 8;
                ctx.fillRect(k.x, k.y, 68, 23); ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillRect(k.x, k.y, 68, 4);
            }
        });
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#00f0ff'; ctx.shadowColor = '#00f0ff'; ctx.shadowBlur = 10; ctx.fillRect(this.p, 450, 100, 12);
        ctx.fillStyle = '#FFF'; ctx.shadowColor = '#FFF'; ctx.fillRect(this.b.x - 1, this.b.y - 1, 12, 12);
        ctx.shadowBlur = 0;
    };

    // ═══ RACER UPGRADE ═══
    Racer.prototype.draw = function (ctx) {
        ctx.fillStyle = '#228B22'; ctx.fillRect(0, 0, 640, 480);
        ctx.fillStyle = '#555'; ctx.fillRect(100, 0, 440, 480);
        // Road lines
        const t = Date.now() * 0.003;
        ctx.strokeStyle = '#FFD700'; ctx.lineWidth = 3; ctx.setLineDash([30, 30]);
        ctx.beginPath(); ctx.moveTo(320, 0); ctx.lineTo(320, 480); ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth = 1;
        // White edge lines
        ctx.fillStyle = '#FFF'; ctx.fillRect(100, 0, 4, 480); ctx.fillRect(536, 0, 4, 480);
        [this.p1, this.p2].forEach(p => {
            if (p && !p.dead) {
                const c = p === this.p1 ? '#F00' : '#00F';
                ctx.save(); ctx.translate(p.x, 400); ctx.scale(40 / 16, 70 / 16); Sprites.car(ctx, c); ctx.restore();
            }
        });
        this.ens.forEach(e => { ctx.save(); ctx.translate(e.x, e.y); ctx.scale(40 / 16, 70 / 16); Sprites.car(ctx, '#333'); ctx.restore(); });
    };

    // ═══ FLAPPY UPGRADE ═══
    Flappy.prototype.draw = function (ctx) {
        const g = ctx.createLinearGradient(0, 0, 0, 480);
        g.addColorStop(0, '#87CEEB'); g.addColorStop(1, '#E0F0FF');
        ctx.fillStyle = g; ctx.fillRect(0, 0, 640, 480);
        ctx.fillStyle = '#228B22'; ctx.fillRect(0, 440, 640, 40);
        this.ps.forEach(p => {
            ctx.fillStyle = '#2E8B57'; ctx.fillRect(p.x, 0, 50, p.h - 50); ctx.fillRect(p.x, p.h + 50, 50, 480);
            ctx.fillStyle = '#3CB371'; ctx.fillRect(p.x - 3, p.h - 60, 56, 15); ctx.fillRect(p.x - 3, p.h + 50, 56, 15);
        });
        Sprites.draw(ctx, 'bird', 40, this.y, 30, 30, false, Math.floor(Date.now() / 200) % 2);
    };

    // ═══ RUNNER UPGRADE ═══
    Runner.prototype.draw = function (ctx) {
        ctx.fillStyle = '#1a1a2e'; ctx.fillRect(0, 0, 640, 480);
        // City bg
        ctx.fillStyle = '#111128';
        for (let i = 0; i < 15; i++) { const h = 80 + Math.random() * 100; ctx.fillRect(i * 50, 400 - h, 40, h); }
        ctx.fillStyle = '#2a2a4e'; ctx.fillRect(0, 400, 640, 80);
        ctx.fillStyle = '#3a3a5e'; ctx.fillRect(0, 400, 640, 3);
        Sprites.draw(ctx, 'runner', 100, this.y, 30, 50, false, Math.floor(Date.now() / 150) % 2);
        this.obs.forEach(o => { Sprites.draw(ctx, 'obstacle', o.x, 400 - o.h, 30, o.h); });
    };

    console.log('🎮 Game upgrade patch applied! All sprites active.');
})();
