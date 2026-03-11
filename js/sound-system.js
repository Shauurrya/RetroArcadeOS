/**
 * ═══════════════════════════════════════════════════════════════════════
 * AAA SOUND SYSTEM - PROFESSIONAL AUDIO ENGINE
 * ═══════════════════════════════════════════════════════════════════════
 * 8-bit authentic sound effects and background music using Web Audio API
 */

class AAASoundSystem {
    constructor() {
        this.audioContext = null;
        this.masterVolume = 0.7;
        this.sfxVolume = 0.8;
        this.musicVolume = 0.5;
        this.enabled = true;
        this.musicEnabled = true;
        this.currentMusic = null;
        this.musicLoop = null;
        this.sounds = {};

        this.init();
    }

    init() {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            this.createAllSounds();
            console.log('🔊 Sound system initialized');
        } catch (e) {
            console.warn('Web Audio API not supported', e);
        }
    }

    /**
     * ═══════════════════════════════════════════════════════════════════════
     * 8-BIT SOUND GENERATION
     * ═══════════════════════════════════════════════════════════════════════
     */

    playTone(frequency, duration, type = 'square', volume = 0.3) {
        if (!this.enabled || !this.audioContext) return;

        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);

        oscillator.type = type;
        oscillator.frequency.value = frequency;

        gainNode.gain.value = volume * this.sfxVolume * this.masterVolume;
        gainNode.gain.exponentialRampToValueAtTime(
            0.01,
            this.audioContext.currentTime + duration
        );

        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + duration);
    }

    playChord(frequencies, duration, type = 'square', volume = 0.2) {
        for (const freq of frequencies) {
            this.playTone(freq, duration, type, volume);
        }
    }

    /**
     * ═══════════════════════════════════════════════════════════════════════
     * SOUND EFFECTS LIBRARY
     * ═══════════════════════════════════════════════════════════════════════
     */

    createAllSounds() {
        // Predefine all sound patterns for instant playback
        this.sounds = {
            jump: () => {
                this.playTone(400, 0.1, 'square');
                setTimeout(() => this.playTone(600, 0.1, 'square'), 50);
            },

            doubleJump: () => {
                this.playTone(500, 0.08, 'square');
                setTimeout(() => this.playTone(700, 0.08, 'square'), 40);
                setTimeout(() => this.playTone(900, 0.08, 'square'), 80);
            },

            shoot: () => {
                this.playTone(800, 0.05, 'square', 0.2);
                setTimeout(() => this.playTone(600, 0.05, 'sawtooth', 0.2), 30);
            },

            enemyHit: () => {
                this.playTone(200, 0.1, 'sawtooth', 0.3);
                setTimeout(() => this.playTone(150, 0.15, 'sawtooth', 0.3), 50);
            },

            enemyDeath: () => {
                for (let i = 0; i < 5; i++) {
                    setTimeout(() => {
                        this.playTone(400 - i * 80, 0.08, 'sawtooth', 0.25);
                    }, i * 40);
                }
            },

            playerHit: () => {
                this.playTone(300, 0.2, 'sawtooth', 0.4);
                setTimeout(() => this.playTone(200, 0.2, 'sawtooth', 0.4), 100);
            },

            playerDeath: () => {
                const notes = [659, 587, 523, 494, 440, 392, 349];
                for (let i = 0; i < notes.length; i++) {
                    setTimeout(() => {
                        this.playTone(notes[i], 0.15, 'triangle', 0.3);
                    }, i * 100);
                }
            },

            coin: () => {
                this.playTone(988, 0.05, 'square', 0.25);
                setTimeout(() => this.playTone(1319, 0.1, 'square', 0.25), 50);
            },

            powerup: () => {
                const notes = [523, 659, 784, 1047];
                for (let i = 0; i < notes.length; i++) {
                    setTimeout(() => {
                        this.playTone(notes[i], 0.1, 'square', 0.3);
                    }, i * 70);
                }
            },

            explosion: () => {
                // White noise explosion
                this.playTone(100, 0.3, 'sawtooth', 0.5);
                setTimeout(() => this.playTone(50, 0.4, 'sawtooth', 0.4), 100);
            },

            levelComplete: () => {
                const melody = [523, 587, 659, 784, 880, 988, 1047];
                for (let i = 0; i < melody.length; i++) {
                    setTimeout(() => {
                        this.playTone(melody[i], 0.15, 'triangle', 0.3);
                    }, i * 100);
                }
            },

            gameOver: () => {
                const notes = [523, 494, 466, 440, 392, 349, 330, 294];
                for (let i = 0; i < notes.length; i++) {
                    setTimeout(() => {
                        this.playTone(notes[i], 0.2, 'triangle', 0.3);
                    }, i * 150);
                }
            },

            bossHit: () => {
                this.playTone(150, 0.1, 'sawtooth', 0.5);
                setTimeout(() => this.playTone(120, 0.15, 'square', 0.4), 60);
            },

            bossPhaseChange: () => {
                this.playChord([200, 300, 400], 0.3, 'sawtooth', 0.35);
                setTimeout(() => {
                    this.playChord([250, 350, 450], 0.3, 'sawtooth', 0.35);
                }, 150);
            },

            bossDeath: () => {
                for (let i = 0; i < 10; i++) {
                    setTimeout(() => {
                        this.playTone(600 - i * 60, 0.1, 'sawtooth', 0.3);
                        this.playTone(300 - i * 30, 0.1, 'square', 0.3);
                    }, i * 100);
                }
            },

            checkpoint: () => {
                const notes = [659, 784, 880, 1047];
                for (let i = 0; i < notes.length; i++) {
                    setTimeout(() => {
                        this.playTone(notes[i], 0.08, 'sine', 0.25);
                    }, i * 60);
                }
            },

            secretFound: () => {
                const notes = [1047, 1319, 1568, 2093];
                for (let i = 0; i < notes.length; i++) {
                    setTimeout(() => {
                        this.playTone(notes[i], 0.1, 'square', 0.3);
                        this.playTone(notes[i] * 1.5, 0.1, 'sine', 0.2);
                    }, i * 80);
                }
            },

            menuSelect: () => {
                this.playTone(800, 0.05, 'square', 0.2);
            },

            menuConfirm: () => {
                this.playTone(1200, 0.08, 'square', 0.25);
                setTimeout(() => this.playTone(1600, 0.12, 'square', 0.25), 60);
            },

            pause: () => {
                this.playTone(440, 0.1, 'square', 0.2);
            },

            unpause: () => {
                this.playTone(880, 0.1, 'square', 0.2);
            }
        };
    }

    /**
     * ═══════════════════════════════════════════════════════════════════════
     * BACKGROUND MUSIC SYSTEM
     * ═══════════════════════════════════════════════════════════════════════
     */

    playBackgroundMusic(theme) {
        if (!this.musicEnabled || !this.audioContext) return;

        this.stopMusic();

        switch (theme) {
            case 'menu':
                this.playMenuMusic();
                break;
            case 'grass':
                this.playGrasslandMusic();
                break;
            case 'cave':
                this.playCaveMusic();
                break;
            case 'ice':
                this.playIceMusic();
                break;
            case 'lava':
                this.playLavaMusic();
                break;
            case 'boss':
                this.playBossMusic();
                break;
        }
    }

    playMenuMusic() {
        const melody = [
            { note: 659, duration: 0.3 },
            { note: 587, duration: 0.3 },
            { note: 523, duration: 0.3 },
            { note: 587, duration: 0.3 },
            { note: 659, duration: 0.3 },
            { note: 659, duration: 0.3 },
            { note: 659, duration: 0.6 },
            { note: 587, duration: 0.3 },
            { note: 587, duration: 0.3 },
            { note: 587, duration: 0.6 },
            { note: 659, duration: 0.3 },
            { note: 784, duration: 0.3 },
            { note: 784, duration: 0.6 }
        ];

        this.playMelodyLoop(melody, 'square', 0.15);
    }

    playGrasslandMusic() {
        const melody = [
            { note: 523, duration: 0.2 },
            { note: 659, duration: 0.2 },
            { note: 784, duration: 0.2 },
            { note: 659, duration: 0.2 },
            { note: 523, duration: 0.4 },
            { note: 587, duration: 0.2 },
            { note: 698, duration: 0.2 },
            { note: 831, duration: 0.2 },
            { note: 698, duration: 0.2 },
            { note: 587, duration: 0.4 }
        ];

        this.playMelodyLoop(melody, 'square', 0.12);
    }

    playCaveMusic() {
        const melody = [
            { note: 294, duration: 0.4 },
            { note: 330, duration: 0.4 },
            { note: 349, duration: 0.4 },
            { note: 392, duration: 0.4 },
            { note: 349, duration: 0.4 },
            { note: 330, duration: 0.4 },
            { note: 294, duration: 0.8 }
        ];

        this.playMelodyLoop(melody, 'triangle', 0.1);
    }

    playIceMusic() {
        const melody = [
            { note: 1047, duration: 0.15 },
            { note: 988, duration: 0.15 },
            { note: 880, duration: 0.15 },
            { note: 784, duration: 0.15 },
            { note: 880, duration: 0.3 },
            { note: 784, duration: 0.15 },
            { note: 659, duration: 0.15 },
            { note: 587, duration: 0.3 }
        ];

        this.playMelodyLoop(melody, 'sine', 0.1);
    }

    playLavaMusic() {
        const melody = [
            { note: 349, duration: 0.25 },
            { note: 392, duration: 0.25 },
            { note: 466, duration: 0.25 },
            { note: 523, duration: 0.25 },
            { note: 466, duration: 0.25 },
            { note: 392, duration: 0.25 },
            { note: 349, duration: 0.5 }
        ];

        this.playMelodyLoop(melody, 'sawtooth', 0.13);
    }

    playBossMusic() {
        const melody = [
            { note: 262, duration: 0.2 },
            { note: 294, duration: 0.2 },
            { note: 330, duration: 0.2 },
            { note: 349, duration: 0.2 },
            { note: 392, duration: 0.2 },
            { note: 440, duration: 0.2 },
            { note: 494, duration: 0.4 },
            { note: 440, duration: 0.2 },
            { note: 392, duration: 0.2 },
            { note: 349, duration: 0.4 }
        ];

        this.playMelodyLoop(melody, 'sawtooth', 0.15);
    }

    playMelodyLoop(melody, type, volume) {
        let noteIndex = 0;
        let totalDuration = 0;

        const playNextNote = () => {
            if (!this.musicEnabled) return;

            const note = melody[noteIndex];
            this.playTone(note.note, note.duration, type, volume * this.musicVolume);

            noteIndex = (noteIndex + 1) % melody.length;

            this.musicLoop = setTimeout(playNextNote, note.duration * 1000);
        };

        playNextNote();
    }

    stopMusic() {
        if (this.musicLoop) {
            clearTimeout(this.musicLoop);
            this.musicLoop = null;
        }
    }

    /**
     * ═══════════════════════════════════════════════════════════════════════
     * SOUND PLAYBACK INTERFACE
     * ═══════════════════════════════════════════════════════════════════════
     */

    play(soundName) {
        if (!this.enabled || !this.sounds[soundName]) return;

        try {
            this.sounds[soundName]();
        } catch (e) {
            console.warn('Error playing sound:', soundName, e);
        }
    }

    toggle() {
        this.enabled = !this.enabled;
        if (!this.enabled) {
            this.stopMusic();
        }
        return this.enabled;
    }

    toggleMusic() {
        this.musicEnabled = !this.musicEnabled;
        if (!this.musicEnabled) {
            this.stopMusic();
        }
        return this.musicEnabled;
    }

    setMasterVolume(volume) {
        this.masterVolume = Math.max(0, Math.min(1, volume));
    }

    setSFXVolume(volume) {
        this.sfxVolume = Math.max(0, Math.min(1, volume));
    }

    setMusicVolume(volume) {
        this.musicVolume = Math.max(0, Math.min(1, volume));
    }
}

// Global instance
window.SoundSystem = new AAASoundSystem();

console.log('🎵 AAA Sound System loaded! 8-bit audio ready.');
