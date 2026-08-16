/**
 * ═══════════════════════════════════════════════════════════════
 * RETRO ARCADE OS — CORE ENGINE
 * Config · Audio · Storage · Input · Engine · Game base class
 * ═══════════════════════════════════════════════════════════════
 */

// ═══════════════════════════════════════════════════════════════
// CONFIG + NES-ERA PALETTE
// ═══════════════════════════════════════════════════════════════
const CFG = {
    W: 640,
    H: 480,
    FPS: 60,
    GRAVITY: 1500,
    // Authentic NES-family palette — every game draws from this set only.
    PAL: {
        BLACK:   '#0f0f1b',
        VOID:    '#000000',
        DKGRAY:  '#3c3c3c',
        GRAY:    '#7c7c7c',
        LTGRAY:  '#bcbcbc',
        WHITE:   '#fcfcfc',
        RED:     '#d82800',
        DKRED:   '#881400',
        ORANGE:  '#fc9838',
        BROWN:   '#8b4513',
        DKBROWN: '#4a2800',
        YELLOW:  '#f8d800',
        GOLD:    '#fcbc3c',
        LIME:    '#b8f818',
        GREEN:   '#00a800',
        DKGREEN: '#005800',
        CYAN:    '#3cbcfc',
        BLUE:    '#0058f8',
        NAVY:    '#000080',
        PURPLE:  '#6844fc',
        MAGENTA: '#f878f8',
        PINK:    '#fcb4d4',
        SKIN:    '#fcbcb0'
    }
};
// Legacy alias — older code referenced CFG.COLORS.
CFG.COLORS = {
    BG: CFG.PAL.BLACK, WHITE: CFG.PAL.WHITE, RED: CFG.PAL.RED, ORANGE: CFG.PAL.ORANGE,
    YELLOW: CFG.PAL.YELLOW, GREEN: CFG.PAL.GREEN, BLUE: CFG.PAL.BLUE, SKY: CFG.PAL.CYAN,
    BRICK: CFG.PAL.DKRED, GRAY: CFG.PAL.GRAY, SKIN: CFG.PAL.SKIN, PURPLE: CFG.PAL.PURPLE
};
window.CFG = CFG;

// ═══════════════════════════════════════════════════════════════
// PIX — pixel-snapped drawing helpers (keeps everything on-grid)
// ═══════════════════════════════════════════════════════════════
const Ren = {
    /** Pixel-snapped rectangle. */
    r(ctx, x, y, w, h, color) {
        if (color) ctx.fillStyle = color;
        ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    },
    /** Rect with a hard 1px retro bevel (light top-left, dark bottom-right). */
    bevel(ctx, x, y, w, h, color, light, dark) {
        this.r(ctx, x, y, w, h, color);
        this.r(ctx, x, y, w, 2, light);
        this.r(ctx, x, y, 2, h, light);
        this.r(ctx, x, y + h - 2, w, 2, dark);
        this.r(ctx, x + w - 2, y, 2, h, dark);
    },
    /** Arcade text with a hard drop shadow — no anti-aliased glow. */
    text(ctx, str, x, y, size, color, align, shadow) {
        ctx.save();
        ctx.font = `${size}px "Press Start 2P", monospace`;
        ctx.textAlign = align || 'left';
        ctx.textBaseline = 'alphabetic';
        if (shadow !== false) {
            ctx.fillStyle = CFG.PAL.VOID;
            ctx.fillText(str, Math.round(x) + 2, Math.round(y) + 2);
        }
        ctx.fillStyle = color || CFG.PAL.WHITE;
        ctx.fillText(str, Math.round(x), Math.round(y));
        ctx.restore();
    },
    /** Checkerboard dither between two colours — classic 8-bit shading. */
    dither(ctx, x, y, w, h, colorA, colorB, cell) {
        const c = cell || 4;
        this.r(ctx, x, y, w, h, colorA);
        ctx.fillStyle = colorB;
        for (let iy = 0; iy < h; iy += c) {
            for (let ix = ((iy / c) % 2) * c; ix < w; ix += c * 2) {
                ctx.fillRect(Math.round(x + ix), Math.round(y + iy),
                    Math.min(c, w - ix), Math.min(c, h - iy));
            }
        }
    },
    /** In-canvas scanlines — sits under the CSS CRT layer for extra depth. */
    scanlines(ctx, alpha) {
        ctx.save();
        ctx.fillStyle = `rgba(0,0,0,${alpha === undefined ? 0.16 : alpha})`;
        for (let y = 0; y < CFG.H; y += 3) ctx.fillRect(0, y, CFG.W, 1);
        ctx.restore();
    },
    /** Axis-aligned rect overlap. */
    hit(a, b) {
        return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    }
};
window.Ren = Ren;

// ═══════════════════════════════════════════════════════════════
// SOUND — chiptune synth with master gain + volume control
// ═══════════════════════════════════════════════════════════════
class SoundManager {
    constructor() {
        this.enabled = true;
        this.musicEnabled = true;
        this.volume = 0.6;
        this.ctx = null;
        this.masterGain = null;
        this.unlocked = false;
        this.musicTimer = null;
        this.init();
    }

    init() {
        try {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return;
            this.ctx = new AC();
            this.masterGain = this.ctx.createGain();
            this.masterGain.gain.value = this.volume;
            this.masterGain.connect(this.ctx.destination);
        } catch (e) {
            console.warn('Web Audio unavailable:', e);
        }
    }

    /**
     * Browsers start the AudioContext suspended until a user gesture.
     * Called from the first keydown / pointerdown / touchstart.
     */
    unlock() {
        if (!this.ctx) return;
        if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => { });
        this.unlocked = true;
    }

    setVolume(v) {
        this.volume = Math.max(0, Math.min(1, v));
        if (this.masterGain) this.masterGain.gain.value = this.volume;
    }

    /** Single oscillator note. */
    tone(freq, dur, type = 'square', vol = 0.25) {
        if (!this.enabled || !this.ctx || !this.masterGain) return;
        if (this.ctx.state === 'suspended') return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
        gain.gain.setValueAtTime(vol, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + dur);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(this.ctx.currentTime);
        osc.stop(this.ctx.currentTime + dur);
    }

    /** Pitch sweep — used for jumps, powerups and explosions. */
    sweep(from, to, dur, type = 'square', vol = 0.25) {
        if (!this.enabled || !this.ctx || !this.masterGain) return;
        if (this.ctx.state === 'suspended') return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(from, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), this.ctx.currentTime + dur);
        gain.gain.setValueAtTime(vol, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + dur);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(this.ctx.currentTime);
        osc.stop(this.ctx.currentTime + dur);
    }

    /** Filtered white noise — explosions, hits, engine rumble. */
    noise(dur, vol = 0.2, filterFreq = 1200) {
        if (!this.enabled || !this.ctx || !this.masterGain) return;
        if (this.ctx.state === 'suspended') return;
        const len = Math.floor(this.ctx.sampleRate * dur);
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = filterFreq;
        const gain = this.ctx.createGain();
        gain.gain.value = vol;
        src.connect(filter); filter.connect(gain); gain.connect(this.masterGain);
        src.start();
    }

    beep(freq, dur) { this.tone(freq, dur); }
    jump() { this.sweep(320, 640, 0.14, 'square', 0.22); }
    doubleJump() { this.sweep(480, 900, 0.12, 'square', 0.2); }
    shoot() { this.sweep(900, 260, 0.07, 'square', 0.16); }
    hit() { this.sweep(300, 90, 0.12, 'sawtooth', 0.22); }
    coin() { this.tone(988, 0.06, 'square', 0.2); setTimeout(() => this.tone(1319, 0.11, 'square', 0.2), 55); }
    explosion() { this.noise(0.38, 0.3, 900); this.sweep(180, 40, 0.35, 'sawtooth', 0.16); }
    powerup() { [523, 659, 784, 1047].forEach((n, i) => setTimeout(() => this.tone(n, 0.09, 'square', 0.2), i * 60)); }
    extraLife() { [659, 784, 988, 1319].forEach((n, i) => setTimeout(() => this.tone(n, 0.11, 'triangle', 0.22), i * 80)); }
    levelUp() { [523, 659, 784, 1047, 1319].forEach((n, i) => setTimeout(() => this.tone(n, 0.1, 'square', 0.2), i * 70)); }
    bossWarn() { [220, 175].forEach((n, i) => setTimeout(() => this.tone(n, 0.3, 'sawtooth', 0.25), i * 300)); }
    bossHit() { this.tone(150, 0.09, 'sawtooth', 0.3); this.noise(0.12, 0.2, 700); }
    bossDie() { for (let i = 0; i < 8; i++) setTimeout(() => { this.noise(0.2, 0.25, 800); this.tone(500 - i * 50, 0.12, 'sawtooth', 0.22); }, i * 110); }
    gameOver() { [523, 494, 440, 392, 330, 262].forEach((n, i) => setTimeout(() => this.tone(n, 0.22, 'triangle', 0.25), i * 160)); }

    toggle() { this.enabled = !this.enabled; if (!this.enabled) this.stopMusic(); return this.enabled; }
    toggleMusic() { this.musicEnabled = !this.musicEnabled; if (!this.musicEnabled) this.stopMusic(); return this.musicEnabled; }

    /** Looping bass arpeggio — deliberately sparse so it never fights the SFX. */
    startMusic(pattern) {
        this.stopMusic();
        if (!this.musicEnabled || !this.enabled || !this.ctx) return;
        const notes = pattern || [131, 165, 196, 165, 147, 175, 208, 175];
        let i = 0;
        const step = () => {
            if (!this.musicEnabled || !this.enabled) return;
            this.tone(notes[i % notes.length], 0.18, 'triangle', 0.07);
            i++;
            this.musicTimer = setTimeout(step, 260);
        };
        step();
    }

    stopMusic() {
        if (this.musicTimer) { clearTimeout(this.musicTimer); this.musicTimer = null; }
    }
}

// Exposed on window so the desktop shell and games share one instance.
window.Sound = new SoundManager();
const Sound = window.Sound;

// ═══════════════════════════════════════════════════════════════
// STORAGE — high scores + settings, namespaced in localStorage
//
// NOTE: named GameStorage, not Storage — `Storage` is a built-in,
// non-configurable browser global (the DOM Storage interface). A
// top-level `class Storage` or `const Storage` collides with it and
// throws "Identifier 'Storage' has already been declared", silently
// aborting this entire file. Exposing it as `window.Storage` below is
// a plain property assignment, which is safe; every other file in
// this app refers to it as the bare identifier `Storage`, which
// resolves through `window.Storage` at call time.
// ═══════════════════════════════════════════════════════════════
class GameStorage {
    static save(key, val) {
        try { localStorage.setItem('arcade_' + key, JSON.stringify(val)); } catch (e) { }
    }
    static load(key) {
        try { return JSON.parse(localStorage.getItem('arcade_' + key)); } catch (e) { return null; }
    }
    static saveScore(game, score) {
        const saved = this.load('scores') || {};
        if (!saved[game] || score > saved[game]) {
            saved[game] = score;
            this.save('scores', saved);
            return true;
        }
        return false;
    }
    static getScore(game) {
        const saved = this.load('scores') || {};
        return saved[game] || 0;
    }
    static getAllScores() { return this.load('scores') || {}; }
    static resetScores() { this.save('scores', {}); }
    static saveSettings(s) { this.save('settings', s); }
    static loadSettings() {
        const s = this.load('settings') || {};
        return {
            sound: s.sound !== false,
            music: s.music !== false,
            crt: s.crt !== false,
            volume: typeof s.volume === 'number' ? s.volume : 0.6,
            difficulty: s.difficulty || 'medium'
        };
    }
}
window.Storage = GameStorage;

// ═══════════════════════════════════════════════════════════════
// INPUT — keyboard (P1 arrows/space, P2 WASD/F) + touch/mouse pad
// ═══════════════════════════════════════════════════════════════
class InputHandler {
    constructor() {
        this.keys = {};
        this.p1 = this.blank();
        this.p2 = this.blank();
        this.onEscape = null;

        window.addEventListener('keydown', e => this.handleKey(e, true));
        window.addEventListener('keyup', e => this.handleKey(e, false));

        // Audio must be resumed from inside a user gesture (Chrome autoplay policy).
        const unlock = () => window.Sound && window.Sound.unlock();
        ['keydown', 'pointerdown', 'touchstart', 'mousedown'].forEach(ev =>
            window.addEventListener(ev, unlock, { passive: true }));

        this.setupMobile();
    }

    blank() { return { up: false, down: false, left: false, right: false, action: false, alt: false }; }

    /** Clear all held state — used when switching games so keys don't stick. */
    clear() {
        this.keys = {};
        this.p1 = this.blank();
        this.p2 = this.blank();
    }

    handleKey(e, state) {
        const gameKeys = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
        if (gameKeys.includes(e.code) && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '')) {
            e.preventDefault();
        }
        this.keys[e.code] = state;

        // Player 1 — arrows + space/enter
        if (e.code === 'ArrowUp') this.p1.up = state;
        if (e.code === 'ArrowDown') this.p1.down = state;
        if (e.code === 'ArrowLeft') this.p1.left = state;
        if (e.code === 'ArrowRight') this.p1.right = state;
        if (e.code === 'Space' || e.code === 'Enter') this.p1.action = state;
        if (e.code === 'ShiftRight' || e.code === 'ControlRight') this.p1.alt = state;

        // Player 2 — WASD + F
        if (e.code === 'KeyW') this.p2.up = state;
        if (e.code === 'KeyS') this.p2.down = state;
        if (e.code === 'KeyA') this.p2.left = state;
        if (e.code === 'KeyD') this.p2.right = state;
        if (e.code === 'KeyF' || e.code === 'KeyG') this.p2.action = state;
        if (e.code === 'KeyQ') this.p2.alt = state;

        if (e.code === 'Escape' && state && this.onEscape) this.onEscape();
    }

    /**
     * Touch/mouse D-pad. Uses pointer events so the on-screen pad also works
     * with a mouse, and binds on document so buttons added later still register.
     */
    setupMobile() {
        const setBtn = (action, player, state) => {
            const pad = player === 2 ? this.p2 : this.p1;
            if (action in pad) pad[action] = state;
        };

        const down = (e) => {
            const btn = e.target.closest('.dpad-btn, .action-btn');
            if (!btn) return;
            e.preventDefault();
            btn.classList.add('pressed');
            setBtn(btn.dataset.action, Number(btn.dataset.player) || 1, true);
            if (window.Sound) window.Sound.unlock();
        };
        const up = (e) => {
            // Release every button — pointerup can land outside the original target.
            document.querySelectorAll('.dpad-btn.pressed, .action-btn.pressed').forEach(btn => {
                btn.classList.remove('pressed');
                setBtn(btn.dataset.action, Number(btn.dataset.player) || 1, false);
            });
        };

        document.addEventListener('pointerdown', down, { passive: false });
        document.addEventListener('pointerup', up);
        document.addEventListener('pointercancel', up);
        // Releasing outside the window would otherwise leave a direction stuck on.
        window.addEventListener('blur', () => { this.clear(); up(); });
    }
}

// ═══════════════════════════════════════════════════════════════
// UI — screen shake + toast, shared by every game
// ═══════════════════════════════════════════════════════════════
class UI {
    static shake(intensity) {
        const el = document.querySelector('#game-window .win-content');
        if (!el) return;
        el.style.setProperty('--shake', (intensity || 4) + 'px');
        el.classList.add('shake');
        clearTimeout(UI._shakeTimer);
        UI._shakeTimer = setTimeout(() => el.classList.remove('shake'), 260);
    }
    static toast(msg, type) {
        if (typeof showToast === 'function') showToast(msg, type);
    }
    // No-ops kept so any legacy call sites stay harmless.
    static showMenu() { }
    static showGameSelect() { }
    static showGame() { }
    static showSettings() { }
    static hideSettings() { }
    static updateHighScores() { }
}
window.UI = UI;

// ═══════════════════════════════════════════════════════════════
// ENGINE — game loop, lives, levels, difficulty
// ═══════════════════════════════════════════════════════════════
class Engine {
    constructor() {
        this.cvs = document.getElementById('gameCanvas');
        this.ctx = this.cvs.getContext('2d', { alpha: false });
        this.ctx.imageSmoothingEnabled = false;
        this.input = new InputHandler();

        this.activeGame = null;
        this.activeId = null;
        this.lastTime = 0;
        this.is2P = false;
        this.paused = false;
        this.level = 1;
        this.lives = 3;
        this.maxLives = 3;
        this.survivalTime = 0;
        this.overlay = document.getElementById('game-overlay');

        this.settings = Storage.loadSettings();
        this.difficulty = this.settings.difficulty;
        this.applySettings();

        this.input.onEscape = () => this.togglePause();
        this.loop = this.loop.bind(this);
        requestAnimationFrame(this.loop);
    }

    applySettings() {
        Sound.enabled = this.settings.sound;
        Sound.musicEnabled = this.settings.music;
        Sound.setVolume(this.settings.volume);
        this.difficulty = this.settings.difficulty;
        document.body.classList.toggle('crt', this.settings.crt);
    }

    /** Difficulty as a speed/spawn-rate multiplier (easy .8 / med 1.0 / hard 1.2). */
    get diffMul() { return { easy: 0.8, medium: 1.0, hard: 1.2 }[this.difficulty] ?? 1.0; }
    /** Difficulty as an index for per-tier lookup tables. */
    get diffIndex() { return { easy: 0, medium: 1, hard: 2 }[this.difficulty] ?? 1; }
    /** Starting lives shrink as difficulty rises. */
    get startLives() { return [5, 3, 2][this.diffIndex]; }

    setMode(n) {
        this.is2P = n === 2;
        if (this.activeId) this.loadGame(this.activeId);
    }

    loadGame(id) {
        const GAMES = window.GAMES || {};
        if (!GAMES[id]) { console.warn('Unknown game:', id); return; }

        // Full teardown so nothing survives from the previous session.
        this.disposeGame();

        this.activeId = id;
        this.input.clear();
        this.paused = false;
        this.level = 1;
        this.maxLives = this.startLives;
        this.lives = this.maxLives;
        this.survivalTime = 0;

        this.activeGame = new GAMES[id](this);
        this.updateUI();
        this.updateScore(0, 0);
        const hi = Storage.getScore(id);
        this.showOverlay(this.activeGame.name,
            `PRESS <span class="blink">SPACE</span> TO START<br><br>` +
            `<small>HI-SCORE ${String(hi).padStart(6, '0')}</small>`);
    }

    /** Stop the current game and release its state. */
    disposeGame() {
        if (this.activeGame) {
            if (typeof this.activeGame.dispose === 'function') this.activeGame.dispose();
            this.activeGame.state = 'OVER';
        }
        this.activeGame = null;
        Sound.stopMusic();
        this.ctx.fillStyle = CFG.PAL.BLACK;
        this.ctx.fillRect(0, 0, CFG.W, CFG.H);
    }

    /** Restart the current game from a clean slate. */
    restart() {
        if (!this.activeId) return;
        this.loadGame(this.activeId);
    }

    togglePause() {
        if (!this.activeGame || this.activeGame.state !== 'PLAYING') return;
        this.paused = !this.paused;
        if (this.paused) {
            Sound.stopMusic();
            this.showOverlay('PAUSED', 'PRESS <span class="blink">ESC</span> TO RESUME');
        } else {
            this.hideOverlay();
            if (this.activeGame.musicPattern) Sound.startMusic(this.activeGame.musicPattern);
        }
    }

    showOverlay(title, msg) {
        if (!this.overlay) return;
        this.overlay.style.display = 'flex';
        const t = document.getElementById('overlay-title');
        const m = document.getElementById('overlay-message');
        if (t) t.textContent = title;
        if (m) m.innerHTML = msg;
    }

    hideOverlay() {
        if (this.overlay) this.overlay.style.display = 'none';
    }

    updateScore(p1, p2) {
        const el = document.getElementById('status-score');
        const hiEl = document.getElementById('status-hiscore');
        const best = Math.max(Math.floor(p1 || 0), Math.floor(p2 || 0));
        if (el) el.textContent = 'Score: ' + best;
        if (hiEl) hiEl.textContent = 'Hi: ' + Math.max(Storage.getScore(this.activeId), best);
    }

    updateUI() {
        const lives = document.getElementById('status-lives');
        const lvl = document.getElementById('status-level');
        if (lives) lives.textContent = '❤️ ' + Math.max(0, this.lives);
        if (lvl) lvl.textContent = 'Lvl ' + this.level;
    }

    loop(timestamp) {
        // Clamp dt so an alt-tab pause doesn't teleport everything.
        const dt = Math.min((timestamp - this.lastTime) / 1000, 1 / 20) || 0;
        this.lastTime = timestamp;

        const ctx = this.ctx;
        ctx.fillStyle = CFG.PAL.BLACK;
        ctx.fillRect(0, 0, CFG.W, CFG.H);

        const g = this.activeGame;
        if (g) {
            if (g.state === 'READY' || g.state === 'OVER') {
                if (this.input.p1.action || this.input.p2.action) {
                    this.input.p1.action = false;
                    this.input.p2.action = false;
                    this.restartRun();
                }
                if (g.drawAttract) g.drawAttract(ctx);
            } else if (g.state === 'PLAYING' && !this.paused) {
                this.survivalTime += dt;
                g.update(dt);
                // update() may have ended the run; only draw a live game.
                if (this.activeGame === g) g.draw(ctx);
            } else if (this.paused) {
                g.draw(ctx);
            }
        }
        requestAnimationFrame(this.loop);
    }

    /** Begin (or begin again) a run of the loaded game. */
    restartRun() {
        if (!this.activeGame) return;
        this.level = 1;
        this.maxLives = this.startLives;
        this.lives = this.maxLives;
        this.survivalTime = 0;
        this.updateUI();
        this.activeGame.start();
        this.hideOverlay();
    }
}
window.Engine = Engine;

// ═══════════════════════════════════════════════════════════════
// GAME — base class every game extends
// ═══════════════════════════════════════════════════════════════
class Game {
    constructor(e) {
        this.E = e;
        this.name = 'GAME';
        this.state = 'READY';
        this.score = { p1: 0, p2: 0 };
        this.is2P = e.is2P;
        this.musicPattern = null;
    }

    // ── Difficulty helpers ──────────────────────────────────────
    /** Multiplier: easy 0.8 · medium 1.0 · hard 1.2 */
    get D() { return this.E.diffMul; }
    /** Index: easy 0 · medium 1 · hard 2 */
    get DI() { return this.E.diffIndex; }
    /** Pick a per-difficulty value from a 3-element table. */
    pick(table) { return table[this.DI]; }
    /** Seconds survived this run — drives every difficulty ramp. */
    get elapsed() { return this.E.survivalTime; }
    /** Current level (1-based). */
    get level() { return this.E.level; }
    /**
     * Ramp a value with playtime and difficulty:
     *   base grows by `per` each second, capped at `cap`, scaled by difficulty.
     */
    ramp(base, per, cap) {
        return Math.min(cap, base + this.elapsed * per) * this.D;
    }

    // ── Run lifecycle ───────────────────────────────────────────
    start() {
        this.score = { p1: 0, p2: 0 };
        this.E.updateScore(0, 0);
        this.reset();
        this.state = 'PLAYING';
        if (this.musicPattern) Sound.startMusic(this.musicPattern);
    }

    /**
     * Spend a life. Returns true if the player is still alive (so the caller
     * can respawn) and false once the run is over.
     */
    loseLife() {
        if (this.state !== 'PLAYING') return false;
        this.E.lives--;
        this.E.updateUI();
        UI.shake(6);
        if (this.E.lives <= 0) {
            this.gameOver();
            return false;
        }
        Sound.hit();
        if (typeof this.respawn === 'function') this.respawn();
        return true;
    }

    gainLife() {
        this.E.lives++;
        this.E.updateUI();
        Sound.extraLife();
    }

    /** Advance a stage/wave — bumps the shared level counter. */
    nextLevel() {
        this.E.level++;
        this.E.updateUI();
        Sound.levelUp();
        UI.toast('LEVEL ' + this.E.level, 'success');
    }

    addScore(p, amt) {
        if (p === 2) this.score.p2 += amt; else this.score.p1 += amt;
        this.E.updateScore(this.score.p1, this.score.p2);
    }

    gameOver() {
        if (this.state === 'OVER') return;
        this.state = 'OVER';
        Sound.stopMusic();
        Sound.gameOver();

        const best = Math.max(this.score.p1, this.score.p2);
        const isNew = Storage.saveScore(this.E.activeId, Math.floor(best));
        const hi = Storage.getScore(this.E.activeId);

        // Convert the run into shop currency + XP so progression means something.
        this.awardProgress(best);

        this.E.showOverlay(isNew ? 'NEW HIGH SCORE!' : 'GAME OVER',
            `SCORE ${String(Math.floor(best)).padStart(6, '0')}<br>` +
            `HI-SCORE ${String(hi).padStart(6, '0')}<br>` +
            `LEVEL ${this.E.level}<br><br>` +
            `PRESS <span class="blink">SPACE</span> TO RETRY`);
    }

    /** Coins + XP from score & level reached. */
    awardProgress(score) {
        const coins = Math.max(1, Math.floor(score / 100) + this.E.level * 2);
        if (window.ShopSystem && typeof window.ShopSystem.addCoins === 'function') {
            window.ShopSystem.addCoins(coins);
            if (typeof window.ShopSystem.addXP === 'function') {
                window.ShopSystem.addXP(Math.max(10, Math.floor(score / 20)));
            }
        }
        if (typeof updateShopHeader === 'function') updateShopHeader();
        UI.toast(`+${coins} 🪙 EARNED`, 'success');
    }

    // ── Hooks ───────────────────────────────────────────────────
    reset() { }
    update(dt) { }
    draw(ctx) { }
    /** Optional: release timers/listeners when the game is torn down. */
    dispose() { }
}
window.Game = Game;
