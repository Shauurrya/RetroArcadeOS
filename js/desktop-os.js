/**
 * ═══════════════════════════════════════════════════════════════
 * RETRO ARCADE OS — Desktop Window Manager & Shell
 * EmuOS-inspired Windows 95/98 desktop environment
 * ═══════════════════════════════════════════════════════════════
 */

// ═══ GAME REGISTRY ═══
const GAME_REGISTRY = [
    { id: 'mario',    name: 'Super Piper',    icon: '🍄', desc: 'Platformer' },
    { id: 'contra',   name: 'Contra Force',   icon: '🔫', desc: 'Shooter' },
    { id: 'snake',    name: 'Neon Snake',      icon: '🐍', desc: 'Snake' },
    { id: 'pong',     name: 'Pong',            icon: '🏓', desc: 'Pong' },
    { id: 'tetris',   name: 'Tetris',          icon: '🧩', desc: 'Tetris' },
    { id: 'breakout', name: 'Breakout',        icon: '🧱', desc: 'Breakout' },
    { id: 'invaders', name: 'Invaders',        icon: '👾', desc: 'Space Invaders' },
    { id: 'racer',    name: 'Racer',           icon: '🏎️', desc: 'Racing' },
    { id: 'flappy',   name: 'Flap',            icon: '🐦', desc: 'Flappy Bird' },
    { id: 'sonic',    name: 'Runner',          icon: '💨', desc: 'Endless Runner' },
];

const UTIL_ICONS = [
    { id: 'shop',     name: 'Arcade Shop',    icon: '🛒', action: () => openWindow('shop-window') },
    { id: 'settings', name: 'Settings',       icon: '⚙️', action: () => openWindow('settings-window') },
];

let engineRef = null;
let windowZIndex = 100;
let activeWindowId = null;
const openWindows = new Set();

// ═══ BOOT SEQUENCE ═══
function runBootSequence() {
    const fill = document.getElementById('boot-fill');
    const text = document.getElementById('boot-text');
    const msgs = [
        'Loading pixel sprites...',
        'Initializing sound system...',
        'Loading game engines...',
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
                document.getElementById('boot-screen').classList.add('hidden');
                setTimeout(() => document.getElementById('boot-screen').remove(), 600);
            }, 400);
        }
    }, 350);
}

// ═══ DESKTOP ICONS ═══
function createDesktopIcons() {
    const container = document.getElementById('desktop-icons');
    container.innerHTML = '';

    GAME_REGISTRY.forEach(game => {
        const icon = document.createElement('div');
        icon.className = 'desktop-icon';
        icon.dataset.gameId = game.id;
        icon.innerHTML = `
            <div class="icon-image">${game.icon}</div>
            <div class="icon-label">${game.name}</div>
        `;
        icon.addEventListener('click', (e) => {
            document.querySelectorAll('.desktop-icon').forEach(i => i.classList.remove('selected'));
            icon.classList.add('selected');
        });
        icon.addEventListener('dblclick', () => launchGame(game.id));
        container.appendChild(icon);
    });

    // Utility icons
    UTIL_ICONS.forEach(util => {
        const icon = document.createElement('div');
        icon.className = 'desktop-icon';
        icon.innerHTML = `
            <div class="icon-image">${util.icon}</div>
            <div class="icon-label">${util.name}</div>
        `;
        icon.addEventListener('dblclick', () => util.action());
        icon.addEventListener('click', () => {
            document.querySelectorAll('.desktop-icon').forEach(i => i.classList.remove('selected'));
            icon.classList.add('selected');
        });
        container.appendChild(icon);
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

    if (winId === 'game-window' && engineRef) {
        engineRef.paused = true;
        engineRef.activeGame = null;
    }

    updateTaskbar();
}

function minimizeWindow(winId) {
    const win = document.getElementById(winId);
    if (!win) return;
    win.classList.add('minimized');
    win.classList.remove('focused');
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
    openWindows.forEach(id => minimizeWindow(id));
}

// ═══ DRAGGABLE WINDOWS ═══
function enableDrag(winId) {
    const win = document.getElementById(winId);
    const titlebar = win.querySelector('.win-titlebar');
    if (!titlebar) return;

    let isDragging = false, startX, startY, origX, origY;

    titlebar.addEventListener('mousedown', (e) => {
        if (e.target.closest('.win-btn')) return;
        if (win.classList.contains('maximized')) return;
        isDragging = true;
        startX = e.clientX;
        startY = e.clientY;
        origX = win.offsetLeft;
        origY = win.offsetTop;
        focusWindow(winId);
        e.preventDefault();
    });

    document.addEventListener('mousemove', (e) => {
        if (!isDragging) return;
        win.style.left = (origX + e.clientX - startX) + 'px';
        win.style.top = (origY + e.clientY - startY) + 'px';
    });

    document.addEventListener('mouseup', () => { isDragging = false; });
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

function openAllGamesView() {
    closeStartMenu();
    // Deselect and just show desktop
}

function openAbout() {
    closeStartMenu();
    showToast('RetroArcade OS v2.0 — 10 Classic Games!', 'success');
}

// ═══ CLOCK ═══
function updateClock() {
    const el = document.getElementById('tray-clock');
    if (!el) return;
    const now = new Date();
    el.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// ═══ SOUND TOGGLE ═══
function toggleSound() {
    if (window.Sound) Sound.toggle();
    const icon = document.getElementById('tray-sound');
    icon.textContent = (window.Sound && window.Sound.enabled) ? '🔊' : '🔇';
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
    }, 2500);
}

// ═══ GAME LAUNCHER ═══
function launchGame(gameId) {
    closeStartMenu();
    const game = GAME_REGISTRY.find(g => g.id === gameId);
    if (!game) return;

    document.getElementById('game-title-text').textContent = game.name;
    document.querySelector('#game-window .win-title-icon').textContent = game.icon;
    openWindow('game-window');

    if (engineRef) {
        engineRef.loadGame(gameId);
    }
}

function restartGame() {
    if (engineRef && engineRef.activeGame) {
        engineRef.activeGame.start();
        engineRef.hideOverlay();
    }
}

function togglePause() {
    if (engineRef) engineRef.togglePause();
}

function setPlayerMode(n) {
    if (engineRef) {
        engineRef.setMode(n);
        if (engineRef.activeId) engineRef.loadGame(engineRef.activeId);
    }
}

function resetAllScores() {
    if (confirm('Reset all high scores?')) {
        Storage.resetScores();
        showToast('All scores reset!', 'success');
    }
}

// ═══ SHOP INTEGRATION ═══
function loadShopTab(category, btnEl) {
    if (!window.ShopSystem) return;
    document.querySelectorAll('.shop-tab-btn').forEach(b => b.classList.remove('active'));
    if (btnEl) btnEl.classList.add('active');

    const items = window.ShopSystem.getShopItems()[category];
    const grid = document.getElementById('shop-grid');
    if (!items || !grid) return;

    grid.innerHTML = items.map(item => `
        <div class="shop-card ${item.unlocked ? 'owned' : ''}">
            <div style="font-size:24px;margin:4px 0;">${item.id === 'default' ? '👤' : '🎭'}</div>
            <div class="shop-card-name">${item.name}</div>
            <div class="shop-card-cost">${item.unlocked ? '✔ Owned' : item.cost + ' 🪙'}</div>
            ${item.unlocked
                ? `<button class="win-button" style="margin-top:4px;font-size:9px;" onclick="ShopSystem.equipItem('${category}','${item.id}')">Equip</button>`
                : `<button class="win-button" style="margin-top:4px;font-size:9px;" onclick="buyShopItem('${category}','${item.id}')">Buy</button>`
            }
        </div>
    `).join('');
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

function updateShopHeader() {
    if (!window.ShopSystem) return;
    const c = document.getElementById('shop-coins');
    const l = document.getElementById('shop-level');
    if (c) c.textContent = ShopSystem.coins;
    if (l) l.textContent = ShopSystem.playerLevel;
}

// ═══ SETTINGS INTEGRATION ═══
function initSettings() {
    const settings = typeof Storage !== 'undefined' ? Storage.loadSettings() : { sound: true, music: true, crt: true, difficulty: 'medium' };

    document.getElementById('chk-sound').checked = settings.sound;
    document.getElementById('chk-music').checked = settings.music;
    document.getElementById('chk-crt').checked = settings.crt;

    document.getElementById('chk-sound').addEventListener('change', function() {
        settings.sound = this.checked;
        if (window.Sound) Sound.enabled = this.checked;
        Storage.saveSettings(settings);
    });
    document.getElementById('chk-music').addEventListener('change', function() {
        settings.music = this.checked;
        if (window.Sound) Sound.musicEnabled = this.checked;
        Storage.saveSettings(settings);
    });
    document.getElementById('chk-crt').addEventListener('change', function() {
        settings.crt = this.checked;
        Storage.saveSettings(settings);
    });

    document.querySelectorAll('.diff-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.diff-btn').forEach(b => { b.style.fontWeight = 'normal'; b.classList.remove('active'); });
            this.style.fontWeight = 'bold';
            this.classList.add('active');
            settings.difficulty = this.dataset.diff;
            if (engineRef) engineRef.difficulty = settings.difficulty;
            Storage.saveSettings(settings);
        });
    });
}

// ═══ OVERRIDE ENGINE UI METHODS ═══
function patchEngineUI() {
    if (!engineRef) return;

    // Override score/UI updates to use the window statusbar
    const origUpdateScore = engineRef.updateScore.bind(engineRef);
    engineRef.updateScore = function(p1, p2) {
        origUpdateScore(p1, p2);
        const el = document.getElementById('status-score');
        const hi = document.getElementById('status-hiscore');
        if (el) el.textContent = 'Score: ' + Math.floor(p1);
        if (hi) hi.textContent = 'Hi: ' + Math.max(Storage.getScore(this.activeId), Math.floor(p1));
    };

    const origUpdateUI = engineRef.updateUI.bind(engineRef);
    engineRef.updateUI = function() {
        origUpdateUI();
        const lives = document.getElementById('status-lives');
        const lvl = document.getElementById('status-level');
        if (lives) lives.textContent = '❤️ ' + this.lives;
        if (lvl) lvl.textContent = 'Lvl ' + this.level;
    };

    // Override showOverlay/hideOverlay
    engineRef.showOverlay = function(title, msg) {
        const overlay = document.getElementById('game-overlay');
        if (overlay) {
            overlay.style.display = 'flex';
            document.getElementById('overlay-title').textContent = title;
            document.getElementById('overlay-message').innerHTML = msg;
        }
    };
    engineRef.hideOverlay = function() {
        const overlay = document.getElementById('game-overlay');
        if (overlay) overlay.style.display = 'none';
    };

    // UI class overrides to prevent errors from old HTML structure
    UI.showMenu = function() {};
    UI.showGameSelect = function() {};
    UI.showGame = function() {};
    UI.showSettings = function() {};
    UI.hideSettings = function() {};
    UI.updateHighScores = function() {};
}

// ═══ INITIALIZATION ═══
document.addEventListener('DOMContentLoaded', () => {
    runBootSequence();
    createDesktopIcons();
    updateClock();
    setInterval(updateClock, 30000);

    // Enable dragging on all windows
    enableDrag('game-window');
    enableDrag('settings-window');
    enableDrag('shop-window');

    // Close start menu when clicking elsewhere
    document.addEventListener('click', (e) => {
        if (!e.target.closest('#start-menu') && !e.target.closest('#start-button')) {
            closeStartMenu();
        }
        if (!e.target.closest('.desktop-icon')) {
            document.querySelectorAll('.desktop-icon').forEach(i => i.classList.remove('selected'));
        }
    });

    // Focus windows on click
    document.querySelectorAll('.win-window').forEach(win => {
        win.addEventListener('mousedown', () => focusWindow(win.id));
    });

    // Init settings UI
    setTimeout(() => {
        initSettings();
        if (window.ShopSystem) {
            loadShopTab('characters', document.querySelector('.shop-tab-btn.active'));
            updateShopHeader();
        }
    }, 500);
});

// Engine init — override the original window.onload
window.onload = () => {
    // Don't call UI.showMenu() from old code — we handle display ourselves
    engineRef = new Engine();
    patchEngineUI();
    console.log('🖥️ RetroArcade OS initialized!');
};
