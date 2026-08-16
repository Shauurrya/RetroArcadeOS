/**
 * ═══════════════════════════════════════════════════════════════
 * RETRO ARCADE OS — Desktop Window Manager & Shell
 * Windows 95/98-style desktop environment
 * ═══════════════════════════════════════════════════════════════
 */

// ═══ GAME REGISTRY ═══
const GAME_REGISTRY = [
    { id: 'mario',    name: 'Super Piper',  icon: '🍄', desc: 'Platformer' },
    { id: 'contra',   name: 'Contra Force', icon: '🔫', desc: 'Run & Gun' },
    { id: 'snake',    name: 'Neon Snake',   icon: '🐍', desc: 'Snake' },
    { id: 'pong',     name: 'Pong',         icon: '🏓', desc: 'Paddle' },
    { id: 'tetris',   name: 'Tetris',       icon: '🧩', desc: 'Puzzle' },
    { id: 'breakout', name: 'Breakout',     icon: '🧱', desc: 'Brick Breaker' },
    { id: 'invaders', name: 'Invaders',     icon: '👾', desc: 'Space Invaders' },
    { id: 'racer',    name: 'Turbo Racer',  icon: '🏎️', desc: 'Racing' },
    { id: 'flappy',   name: 'Flap',         icon: '🐦', desc: 'Flappy' },
    { id: 'sonic',    name: 'Neon Runner',  icon: '💨', desc: 'Endless Runner' },
];

const UTIL_ICONS = [
    { id: 'scores',   name: 'High Scores',  icon: '🏆', action: () => openScores() },
    { id: 'shop',     name: 'Arcade Shop',  icon: '🛒', action: () => openWindow('shop-window') },
    { id: 'settings', name: 'Settings',     icon: '⚙️', action: () => openWindow('settings-window') },
];

// Exposed on window — game code and inline handlers both reach for these.
window.engineRef = null;
let windowZIndex = 100;
let activeWindowId = null;
const openWindows = new Set();

// ═══ BOOT SEQUENCE ═══
function runBootSequence() {
    const fill = document.getElementById('boot-fill');
    const text = document.getElementById('boot-text');
    const msgs = [
        'POST ... OK',
        'Loading pixel sprites...',
        'Initializing sound chip...',
        'Mounting arcade cabinet...',
        'Calibrating CRT display...',
        'Loading save data...',
        'System ready!'
    ];
    let step = 0;
    const interval = setInterval(() => {
        if (step < msgs.length) {
            text.textContent = msgs[step];
            fill.style.width = ((step + 1) / msgs.length * 100) + '%';
            step++;
        } else {
            clearInterval(interval);
            setTimeout(() => {
                const screen = document.getElementById('boot-screen');
                if (!screen) return;
                screen.classList.add('hidden');
                setTimeout(() => screen.remove(), 600);
            }, 400);
        }
    }, 300);
}

// ═══ DESKTOP ICONS ═══
function createDesktopIcons() {
    const container = document.getElementById('desktop-icons');
    container.innerHTML = '';

    const makeIcon = (cfg, onOpen) => {
        const icon = document.createElement('button');
        icon.className = 'desktop-icon';
        icon.type = 'button';
        icon.dataset.gameId = cfg.id;
        const hi = cfg.isGame ? Storage.getScore(cfg.id) : 0;
        icon.innerHTML =
            `<div class="icon-image">${cfg.icon}</div>` +
            `<div class="icon-label">${cfg.name}</div>` +
            (cfg.isGame ? `<div class="icon-hiscore" data-hi="${cfg.id}">${hi ? String(hi).padStart(5, '0') : '-----'}</div>` : '');

        const select = () => {
            document.querySelectorAll('.desktop-icon').forEach(i => i.classList.remove('selected'));
            icon.classList.add('selected');
        };
        icon.addEventListener('click', select);
        icon.addEventListener('dblclick', onOpen);
        // Keyboard: Enter/Space opens, matching double-click.
        icon.addEventListener('keydown', e => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(); onOpen(); }
        });
        container.appendChild(icon);
    };

    GAME_REGISTRY.forEach(g => makeIcon({ ...g, isGame: true }, () => launchGame(g.id)));
    UTIL_ICONS.forEach(u => makeIcon(u, u.action));
}

/** Refresh the high-score captions under the desktop icons. */
function refreshIconScores() {
    document.querySelectorAll('.icon-hiscore').forEach(el => {
        const hi = Storage.getScore(el.dataset.hi);
        el.textContent = hi ? String(hi).padStart(5, '0') : '-----';
    });
}

// ═══ WINDOW MANAGER ═══
function openWindow(winId) {
    const win = document.getElementById(winId);
    if (!win) return;
    win.classList.add('active');
    win.classList.remove('minimized');
    focusWindow(winId);
    openWindows.add(winId);
    updateTaskbar();
    closeStartMenu();
}

function closeWindow(winId) {
    const win = document.getElementById(winId);
    if (!win) return;
    win.classList.remove('active', 'focused', 'maximized');
    openWindows.delete(winId);

    // Closing the game window must fully tear the game down — otherwise
    // stale bullets/enemies/particles bleed into the next session.
    if (winId === 'game-window' && window.engineRef) {
        window.engineRef.paused = false;
        window.engineRef.disposeGame();
        window.engineRef.activeId = null;
        window.engineRef.hideOverlay();
        refreshIconScores();
        renderScores();
    }

    updateTaskbar();
}

function minimizeWindow(winId) {
    const win = document.getElementById(winId);
    if (!win) return;
    win.classList.add('minimized');
    win.classList.remove('focused');
    // Pause the game rather than letting it run unseen.
    if (winId === 'game-window' && window.engineRef && !window.engineRef.paused) {
        window.engineRef.togglePause();
    }
    updateTaskbar();
}

function maximizeWindow(winId) {
    const win = document.getElementById(winId);
    if (!win) return;
    win.classList.toggle('maximized');
}

function focusWindow(winId) {
    document.querySelectorAll('.win-window').forEach(w => w.classList.remove('focused'));
    const win = document.getElementById(winId);
    if (!win) return;
    win.classList.add('focused');
    win.style.zIndex = ++windowZIndex;
    activeWindowId = winId;
    updateTaskbar();
}

function minimizeAll() {
    Array.from(openWindows).forEach(id => minimizeWindow(id));
    closeStartMenu();
}

// ═══ DRAGGABLE WINDOWS ═══
function enableDrag(winId) {
    const win = document.getElementById(winId);
    if (!win) return;
    const titlebar = win.querySelector('.win-titlebar');
    if (!titlebar) return;

    let dragging = false, startX = 0, startY = 0, origX = 0, origY = 0;

    titlebar.addEventListener('pointerdown', (e) => {
        if (e.target.closest('.win-btn')) return;
        if (win.classList.contains('maximized')) return;
        dragging = true;
        startX = e.clientX; startY = e.clientY;
        origX = win.offsetLeft; origY = win.offsetTop;
        focusWindow(winId);
        titlebar.setPointerCapture(e.pointerId);
        e.preventDefault();
    });

    titlebar.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        // Keep the title bar on screen so a window can never be lost.
        const maxX = window.innerWidth - 60;
        const maxY = window.innerHeight - 60;
        win.style.left = Math.max(-win.offsetWidth + 80, Math.min(maxX, origX + e.clientX - startX)) + 'px';
        win.style.top = Math.max(0, Math.min(maxY, origY + e.clientY - startY)) + 'px';
    });

    const stop = (e) => {
        if (!dragging) return;
        dragging = false;
        try { titlebar.releasePointerCapture(e.pointerId); } catch (_) { }
    };
    titlebar.addEventListener('pointerup', stop);
    titlebar.addEventListener('pointercancel', stop);
}

// ═══ TASKBAR ═══
function updateTaskbar() {
    const container = document.getElementById('task-buttons');
    container.innerHTML = '';

    openWindows.forEach(winId => {
        const win = document.getElementById(winId);
        if (!win) return;
        const titleText = win.querySelector('.win-title-text');
        const titleIcon = win.querySelector('.win-title-icon');
        const btn = document.createElement('button');
        btn.className = 'task-btn' + (winId === activeWindowId && !win.classList.contains('minimized') ? ' active' : '');
        btn.innerHTML = `<span class="task-icon">${titleIcon?.textContent || '📁'}</span> ${titleText?.textContent || winId}`;
        btn.onclick = () => {
            if (win.classList.contains('minimized')) {
                win.classList.remove('minimized');
                focusWindow(winId);
            } else if (win.classList.contains('focused')) {
                minimizeWindow(winId);
            } else {
                focusWindow(winId);
            }
        };
        container.appendChild(btn);
    });
}

// ═══ START MENU ═══
function toggleStartMenu() {
    const menu = document.getElementById('start-menu');
    const btn = document.getElementById('start-button');
    const isOpen = menu.classList.contains('active');
    menu.classList.toggle('active');
    btn.classList.toggle('pressed', !isOpen);
}

function closeStartMenu() {
    document.getElementById('start-menu').classList.remove('active');
    document.getElementById('start-button').classList.remove('pressed');
}

function openAbout() {
    closeStartMenu();
    showToast('RetroArcade OS v3.0 — 10 games, 10 bosses', 'success');
}

// ═══ CLOCK ═══
function updateClock() {
    const el = document.getElementById('tray-clock');
    if (!el) return;
    el.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// ═══ AUDIO ═══
function toggleSound() {
    if (!window.Sound) return;
    window.Sound.unlock();
    const on = window.Sound.toggle();
    document.getElementById('tray-sound').textContent = on ? '🔊' : '🔇';
    const chk = document.getElementById('chk-sound');
    if (chk) chk.checked = on;
    saveSetting('sound', on);
}

// ═══ FULLSCREEN ═══
function requestFs(el) {
    const fn = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
    if (fn) fn.call(el).catch(err => showToast('Fullscreen blocked: ' + err.message, 'error'));
}

function exitFs() {
    const fn = document.exitFullscreen || document.webkitExitFullscreen || document.msExitFullscreen;
    if (fn) fn.call(document);
}

/** Whole desktop fullscreen (system tray button). */
function toggleFullscreen() {
    if (document.fullscreenElement) exitFs();
    else requestFs(document.documentElement);
}

/** Just the game window (menu bar button). */
function toggleGameFullscreen() {
    const win = document.getElementById('game-window');
    if (document.fullscreenElement) exitFs();
    else if (win) requestFs(win);
}

// ═══ TOUCH CONTROLS ═══
function toggleTouchControls() {
    const el = document.getElementById('touch-controls');
    if (!el) return;
    // On coarse-pointer devices the pad is on by default, so the toggle
    // flips a force-hidden flag instead of a visible one.
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    if (coarse) {
        el.classList.toggle('force-hidden');
        showToast(el.classList.contains('force-hidden') ? 'Touch pad hidden' : 'Touch pad shown');
    } else {
        el.classList.toggle('visible');
        showToast(el.classList.contains('visible') ? 'Touch pad shown' : 'Touch pad hidden');
    }
}

// ═══ TOAST ═══
function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = 'game-toast ' + type;
    toast.textContent = message;
    document.body.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('show'));
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 400);
    }, 2200);
}

// ═══ GAME LAUNCHER ═══
function launchGame(gameId) {
    closeStartMenu();
    const game = GAME_REGISTRY.find(g => g.id === gameId);
    if (!game) return;

    document.getElementById('game-title-text').textContent = game.name;
    document.querySelector('#game-window .win-title-icon').textContent = game.icon;
    openWindow('game-window');

    if (window.engineRef) window.engineRef.loadGame(gameId);
    // Focus the canvas so keyboard input goes straight to the game.
    const cvs = document.getElementById('gameCanvas');
    if (cvs) cvs.focus();
}

function restartGame() {
    if (window.engineRef) window.engineRef.restart();
}

function togglePause() {
    if (window.engineRef) window.engineRef.togglePause();
}

function setPlayerMode(n) {
    if (!window.engineRef) return;
    window.engineRef.setMode(n);   // setMode reloads the game itself
    document.getElementById('menu-1p').classList.toggle('active', n === 1);
    document.getElementById('menu-2p').classList.toggle('active', n === 2);
    showToast(n === 2 ? '2 Players — P2 uses WASD + F' : '1 Player mode');
}

function resetAllScores() {
    if (!confirm('Reset all high scores?')) return;
    Storage.resetScores();
    refreshIconScores();
    renderScores();
    showToast('All scores reset!', 'success');
}

// ═══ HIGH SCORES ═══
function openScores() {
    renderScores();
    openWindow('scores-window');
}

function renderScores() {
    const table = document.getElementById('scores-table');
    if (!table) return;
    const scores = Storage.getAllScores();
    const rows = GAME_REGISTRY
        .map(g => ({ ...g, score: scores[g.id] || 0 }))
        .sort((a, b) => b.score - a.score);
    const best = rows[0] ? rows[0].score : 0;

    table.innerHTML = rows.map(r => `
        <tr class="${r.score > 0 && r.score === best ? 'top-score' : ''}">
            <td>${r.icon}</td>
            <td>${r.name}</td>
            <td>${r.score ? String(r.score).padStart(6, '0') : '------'}</td>
        </tr>
    `).join('');
}

// ═══ SHOP ═══
function loadShopTab(category, btnEl) {
    if (!window.ShopSystem) return;
    document.querySelectorAll('.shop-tab-btn').forEach(b => b.classList.remove('active'));
    if (btnEl) btnEl.classList.add('active');

    const items = window.ShopSystem.getShopItems()[category];
    const grid = document.getElementById('shop-grid');
    if (!items || !grid) return;

    const equippedId = {
        characters: window.ShopSystem.currentCharacter,
        skins: window.ShopSystem.currentSkin,
        weapons: window.ShopSystem.currentWeapon
    }[category];

    const emoji = { characters: '🦸', skins: '🎨', weapons: '🔫' }[category] || '📦';

    grid.innerHTML = items.map(item => {
        const equipped = item.unlocked && item.id === equippedId;
        const locked = item.requiresLevel && window.ShopSystem.playerLevel < item.requiresLevel;
        return `
        <div class="shop-card ${item.unlocked ? 'owned' : ''} ${equipped ? 'equipped' : ''}">
            <div style="font-size:22px;">${item.color && item.color !== 'rainbow'
                ? `<span style="color:${item.color}">■</span>` : emoji}</div>
            <div class="shop-card-name">${item.name}</div>
            <div class="shop-card-cost">${item.unlocked ? (equipped ? '★ Equipped' : '✔ Owned') : item.cost + ' 🪙'}</div>
            ${locked && !item.unlocked ? `<div class="shop-card-locked">Lv ${item.requiresLevel}</div>` : ''}
            ${item.unlocked
                ? (equipped ? '' : `<button class="win-button" style="margin-top:4px;font-size:9px;" onclick="equipShopItem('${category}','${item.id}')">Equip</button>`)
                : `<button class="win-button" style="margin-top:4px;font-size:9px;" onclick="buyShopItem('${category}','${item.id}')">Buy</button>`
            }
        </div>`;
    }).join('');
}

function buyShopItem(category, itemId) {
    if (!window.ShopSystem) return;
    const result = window.ShopSystem.purchaseItem(category, itemId);
    showToast(result.message, result.success ? 'success' : 'error');
    if (result.success) {
        loadShopTab(category, document.querySelector('.shop-tab-btn.active'));
        updateShopHeader();
    }
}

function equipShopItem(category, itemId) {
    if (!window.ShopSystem) return;
    if (window.ShopSystem.equipItem(category, itemId)) {
        showToast('Equipped!', 'success');
        loadShopTab(category, document.querySelector('.shop-tab-btn.active'));
    }
}

function updateShopHeader() {
    if (!window.ShopSystem) return;
    const c = document.getElementById('shop-coins');
    const l = document.getElementById('shop-level');
    const r = document.getElementById('shop-rank');
    if (c) c.textContent = window.ShopSystem.coins;
    if (l) l.textContent = window.ShopSystem.playerLevel;
    if (r) r.textContent = window.ShopSystem.getRank();
}

// ═══ SETTINGS ═══
const DIFF_HINTS = {
    easy:   'Easy — 0.8× speed, 5 lives, gentler bosses.',
    medium: 'Normal — standard speed, 3 lives.',
    hard:   'Hard — 1.2× speed, 2 lives, extra enemies & attacks.'
};

function saveSetting(key, value) {
    const s = Storage.loadSettings();
    s[key] = value;
    Storage.saveSettings(s);
    if (window.engineRef) {
        window.engineRef.settings = s;
        window.engineRef.applySettings();
    }
    return s;
}

function initSettings() {
    const s = Storage.loadSettings();

    const chkSound = document.getElementById('chk-sound');
    const chkMusic = document.getElementById('chk-music');
    const chkCrt = document.getElementById('chk-crt');
    const rngVol = document.getElementById('rng-volume');
    const volVal = document.getElementById('volume-value');

    chkSound.checked = s.sound;
    chkMusic.checked = s.music;
    chkCrt.checked = s.crt;
    rngVol.value = Math.round(s.volume * 100);
    volVal.textContent = Math.round(s.volume * 100) + '%';
    document.body.classList.toggle('crt', s.crt);
    document.getElementById('tray-sound').textContent = s.sound ? '🔊' : '🔇';

    chkSound.addEventListener('change', function () {
        if (window.Sound) window.Sound.enabled = this.checked;
        document.getElementById('tray-sound').textContent = this.checked ? '🔊' : '🔇';
        saveSetting('sound', this.checked);
    });

    chkMusic.addEventListener('change', function () {
        if (window.Sound) {
            window.Sound.musicEnabled = this.checked;
            if (!this.checked) window.Sound.stopMusic();
            else if (window.engineRef?.activeGame?.musicPattern &&
                     window.engineRef.activeGame.state === 'PLAYING') {
                window.Sound.startMusic(window.engineRef.activeGame.musicPattern);
            }
        }
        saveSetting('music', this.checked);
    });

    chkCrt.addEventListener('change', function () {
        document.body.classList.toggle('crt', this.checked);
        saveSetting('crt', this.checked);
    });

    rngVol.addEventListener('input', function () {
        const v = Number(this.value) / 100;
        volVal.textContent = this.value + '%';
        if (window.Sound) { window.Sound.unlock(); window.Sound.setVolume(v); }
        saveSetting('volume', v);
    });
    // Audible preview once the drag ends.
    rngVol.addEventListener('change', () => window.Sound && window.Sound.coin());

    const applyDiff = (diff) => {
        document.querySelectorAll('.diff-btn').forEach(b =>
            b.classList.toggle('active', b.dataset.diff === diff));
        document.getElementById('diff-hint').textContent = DIFF_HINTS[diff];
        saveSetting('difficulty', diff);
        if (window.engineRef) window.engineRef.difficulty = diff;
    };

    document.querySelectorAll('.diff-btn').forEach(btn => {
        btn.addEventListener('click', function () {
            applyDiff(this.dataset.diff);
            showToast('Difficulty: ' + this.dataset.diff.toUpperCase());
            // Difficulty changes lives and spawn tables — reload so it takes hold now.
            if (window.engineRef && window.engineRef.activeId) window.engineRef.restart();
        });
    });
    applyDiff(s.difficulty);
}

// ═══ INITIALIZATION ═══
document.addEventListener('DOMContentLoaded', () => {
    runBootSequence();
    createDesktopIcons();
    updateClock();
    setInterval(updateClock, 20000);

    ['game-window', 'settings-window', 'shop-window', 'scores-window'].forEach(enableDrag);

    document.addEventListener('click', (e) => {
        if (!e.target.closest('#start-menu') && !e.target.closest('#start-button')) closeStartMenu();
        if (!e.target.closest('.desktop-icon')) {
            document.querySelectorAll('.desktop-icon').forEach(i => i.classList.remove('selected'));
        }
    });

    document.querySelectorAll('.win-window').forEach(win => {
        win.addEventListener('pointerdown', () => focusWindow(win.id));
    });

    // Single tap/click opens on touch devices (no dblclick there).
    if (window.matchMedia('(pointer: coarse)').matches) {
        document.getElementById('desktop-icons').addEventListener('click', (e) => {
            const icon = e.target.closest('.desktop-icon');
            if (!icon) return;
            const id = icon.dataset.gameId;
            if (GAME_REGISTRY.some(g => g.id === id)) launchGame(id);
            else UTIL_ICONS.find(u => u.id === id)?.action();
        });
    }
});

// Engine starts once every script and the DOM are ready.
window.addEventListener('load', () => {
    window.engineRef = new Engine();
    initSettings();
    renderScores();
    if (window.ShopSystem) {
        loadShopTab('characters', document.querySelector('.shop-tab-btn.active'));
        updateShopHeader();
    }
    document.getElementById('menu-1p').classList.add('active');

    // Honour PWA shortcut / deep links like index.html?game=mario
    const requested = new URLSearchParams(location.search).get('game');
    if (requested && GAME_REGISTRY.some(g => g.id === requested)) launchGame(requested);

    console.log('🖥️ RetroArcade OS initialized!');
});
