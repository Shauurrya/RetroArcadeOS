/**
 * ═══════════════════════════════════════════════════════════════════════
 * WORLD SYSTEM - COMPLEX MULTI-LEVEL DESIGN
 * ═══════════════════════════════════════════════════════════════════════
 * Professional level design with multiple worlds, secret rooms, 
 * checkpoints, and dynamic environments
 */

class WorldSystem {
    constructor() {
        this.currentWorld = 1;
        this.currentLevel = 1;
        this.worlds = this.createWorlds();
        this.checkpoints = [];
        this.secretsFound = [];
        this.totalSecrets = 0;
    }

    /**
     * ═══════════════════════════════════════════════════════════════════════
     * WORLD DEFINITIONS - MARIO-STYLE PLATFORMER
     * ═══════════════════════════════════════════════════════════════════════
     */

    createWorlds() {
        return {
            // WORLD 1: GRASSLAND
            1: {
                name: 'GREEN HILLS',
                theme: 'grass',
                backgroundColor: '#5C94FC',
                groundColor: '#8B4513',
                levels: {
                    1: this.createLevel_1_1(),
                    2: this.createLevel_1_2(),
                    3: this.createLevel_1_3(),
                    4: this.createLevel_1_Boss()
                }
            },
            // WORLD 2: UNDERGROUND
            2: {
                name: 'DARK CAVES',
                theme: 'cave',
                backgroundColor: '#1a1a2e',
                groundColor: '#4a4a5e',
                levels: {
                    1: this.createLevel_2_1(),
                    2: this.createLevel_2_2(),
                    3: this.createLevel_2_3(),
                    4: this.createLevel_2_Boss()
                }
            },
            // WORLD 3: ICE
            3: {
                name: 'FROZEN PEAKS',
                theme: 'ice',
                backgroundColor: '#b3e5fc',
                groundColor: '#e1f5fe',
                levels: {
                    1: this.createLevel_3_1(),
                    2: this.createLevel_3_2(),
                    3: this.createLevel_3_3(),
                    4: this.createLevel_3_Boss()
                }
            },
            // WORLD 4: LAVA
            4: {
                name: 'VOLCANIC CASTLE',
                theme: 'lava',
                backgroundColor: '#2c1810',
                groundColor: '#4a2010',
                levels: {
                    1: this.createLevel_4_1(),
                    2: this.createLevel_4_2(),
                    3: this.createLevel_4_3(),
                    4: this.createLevel_4_Boss()
                }
            }
        };
    }

    /**
     * ═══════════════════════════════════════════════════════════════════════
     * LEVEL 1-1: TUTORIAL GRASSLAND
     * ═══════════════════════════════════════════════════════════════════════
     */

    createLevel_1_1() {
        return {
            name: 'WORLD 1-1',
            width: 3200,
            platforms: [
                // Ground
                { x: 0, y: 440, w: 3200, h: 40, type: 'ground' },

                // Tutorial jumps
                { x: 200, y: 380, w: 80, h: 20, type: 'block' },
                { x: 350, y: 320, w: 80, h: 20, type: 'block' },
                { x: 500, y: 260, w: 80, h: 20, type: 'block' },

                // Moving platform
                {
                    x: 700, y: 300, w: 100, h: 15, type: 'moving',
                    moveX: 700, moveY: 200, speed: 50, direction: 'vertical'
                },

                // Secret area entrance (pipe)
                { x: 900, y: 360, w: 60, h: 80, type: 'pipe', secret: true },

                // Floating platforms
                { x: 1100, y: 250, w: 60, h: 15, type: 'block' },
                { x: 1200, y: 200, w: 60, h: 15, type: 'block' },
                { x: 1300, y: 250, w: 60, h: 15, type: 'block' },

                // Checkpoint platform
                { x: 1500, y: 440, w: 100, h: 40, type: 'checkpoint' },

                // Staircase
                { x: 1700, y: 400, w: 60, h: 40, type: 'block' },
                { x: 1760, y: 360, w: 60, h: 80, type: 'block' },
                { x: 1820, y: 320, w: 60, h: 120, type: 'block' },

                // Gap challenge
                { x: 2000, y: 300, w: 80, h: 20, type: 'block' },
                { x: 2200, y: 300, w: 80, h: 20, type: 'block' },

                // Final stretch
                { x: 2400, y: 350, w: 200, h: 20, type: 'block' },

                // Flag pole
                { x: 2900, y: 200, w: 20, h: 240, type: 'goal' }
            ],
            enemies: [
                { x: 400, y: 400, type: 'grunt', patrol: [400, 600] },
                { x: 800, y: 400, type: 'grunt', patrol: [750, 900] },
                { x: 1400, y: 400, type: 'runner', patrol: [1300, 1600] },
                { x: 2100, y: 250, type: 'grunt', patrol: [2050, 2250] }
            ],
            coins: [
                // Trail of coins
                { x: 250, y: 340 }, { x: 280, y: 340 }, { x: 310, y: 340 },
                { x: 400, y: 280 }, { x: 430, y: 280 }, { x: 460, y: 280 },
                { x: 550, y: 220 }, { x: 580, y: 220 }, { x: 610, y: 220 },

                // Secret coins above pipe
                { x: 920, y: 200 }, { x: 950, y: 200 }, { x: 980, y: 200 },

                // Floating platform coins
                { x: 1120, y: 210 }, { x: 1220, y: 160 }, { x: 1320, y: 210 },

                // End bonus
                { x: 2450, y: 300 }, { x: 2500, y: 300 }, { x: 2550, y: 300 }
            ],
            powerups: [
                { x: 600, y: 250, type: 'mushroom' },
                { x: 1600, y: 350, type: 'star' }
            ],
            secrets: [
                {
                    trigger: { x: 900, y: 360, w: 60, h: 80 },
                    room: {
                        platforms: [
                            { x: 850, y: 100, w: 200, h: 20, type: 'block' }
                        ],
                        coins: [
                            { x: 870, y: 60 }, { x: 900, y: 60 }, { x: 930, y: 60 },
                            { x: 960, y: 60 }, { x: 990, y: 60 }, { x: 1020, y: 60 }
                        ],
                        exit: { x: 1030, y: 60, returnX: 950, returnY: 350 }
                    }
                }
            ]
        };
    }

    /**
     * ═══════════════════════════════════════════════════════════════════════
     * LEVEL 1-2: UNDERGROUND SECTION
     * ═══════════════════════════════════════════════════════════════════════
     */

    createLevel_1_2() {
        return {
            name: 'WORLD 1-2',
            width: 2800,
            underground: true,
            platforms: [
                { x: 0, y: 440, w: 2800, h: 40, type: 'ground' },

                // Ceiling
                { x: 0, y: 0, w: 2800, h: 40, type: 'ceiling' },

                // Low ceiling sections
                { x: 300, y: 320, w: 200, h: 20, type: 'block' },
                { x: 700, y: 280, w: 150, h: 20, type: 'block' },

                // Pillars
                { x: 1000, y: 300, w: 40, h: 140, type: 'block' },
                { x: 1200, y: 250, w: 40, h: 190, type: 'block' },

                // Water pit with platforms
                { x: 1400, y: 440, w: 400, h: 40, type: 'water' },
                { x: 1500, y: 350, w: 60, h: 15, type: 'platform' },
                { x: 1650, y: 320, w: 60, h: 15, type: 'platform' },

                // Checkpoint
                { x: 1900, y: 440, w: 100, h: 40, type: 'checkpoint' },

                // Final jump challenge
                { x: 2200, y: 380, w: 60, h: 20, type: 'block' },
                { x: 2350, y: 330, w: 60, h: 20, type: 'block' },
                { x: 2500, y: 380, w: 60, h: 20, type: 'block' },

                // Exit pipe
                { x: 2650, y: 360, w: 60, h: 80, type: 'exit' }
            ],
            enemies: [
                { x: 500, y: 400, type: 'grunt', patrol: [400, 650] },
                { x: 1100, y: 400, type: 'shooter', patrol: [1050, 1150] },
                { x: 1550, y: 300, type: 'runner', patrol: [1500, 1700] },
                { x: 2000, y: 400, type: 'grunt', patrol: [1950, 2150] }
            ],
            coins: [
                { x: 350, y: 280 }, { x: 400, y: 280 }, { x: 450, y: 280 },
                { x: 1520, y: 310 }, { x: 1670, y: 280 },
                { x: 2220, y: 340 }, { x: 2370, y: 290 }, { x: 2520, y: 340 }
            ],
            powerups: [
                { x: 1100, y: 350, type: 'mushroom' }
            ]
        };
    }

    /**
     * ═══════════════════════════════════════════════════════════════════════
     * LEVEL 1-3: TREETOP CHALLENGE
     * ═══════════════════════════════════════════════════════════════════════
     */

    createLevel_1_3() {
        return {
            name: 'WORLD 1-3',
            width: 3500,
            platforms: [
                { x: 0, y: 440, w: 200, h: 40, type: 'ground' },

                // Tree platforms - high altitude level
                { x: 250, y: 350, w: 100, h: 15, type: 'tree' },
                { x: 400, y: 300, w: 100, h: 15, type: 'tree' },
                { x: 550, y: 250, w: 100, h: 15, type: 'tree' },

                // Moving platforms in sky
                {
                    x: 750, y: 280, w: 80, h: 15, type: 'moving',
                    moveX: 750, moveY: 300, speed: 60, direction: 'horizontal'
                },
                {
                    x: 950, y: 250, w: 80, h: 15, type: 'moving',
                    moveX: 950, moveY: 300, speed: 60, direction: 'horizontal'
                },

                // Cloud platforms
                { x: 1200, y: 200, w: 120, h: 15, type: 'cloud' },
                { x: 1400, y: 220, w: 120, h: 15, type: 'cloud' },
                { x: 1600, y: 180, w: 120, h: 15, type: 'cloud' },

                // Checkpoint island
                { x: 1800, y: 300, w: 200, h: 40, type: 'checkpoint' },

                // Descending platforms
                { x: 2100, y: 280, w: 80, h: 15, type: 'block' },
                { x: 2250, y: 320, w: 80, h: 15, type: 'block' },
                { x: 2400, y: 360, w: 80, h: 15, type: 'block' },
                { x: 2550, y: 400, w: 80, h: 15, type: 'block' },

                // Final ground section
                { x: 2700, y: 440, w: 800, h: 40, type: 'ground' },

                // Goal
                { x: 3300, y: 200, w: 20, h: 240, type: 'goal' }
            ],
            enemies: [
                { x: 300, y: 310, type: 'runner', patrol: [250, 350] },
                { x: 1250, y: 160, type: 'grunt', patrol: [1200, 1320] },
                { x: 1850, y: 260, type: 'shooter', patrol: [1800, 2000] },
                { x: 2800, y: 400, type: 'tank', patrol: [2750, 3000] }
            ],
            coins: [
                { x: 300, y: 310 }, { x: 330, y: 310 },
                { x: 450, y: 260 }, { x: 480, y: 260 },
                { x: 600, y: 210 }, { x: 630, y: 210 },
                { x: 1250, y: 160 }, { x: 1450, y: 180 }, { x: 1650, y: 140 },
                { x: 2150, y: 240 }, { x: 2300, y: 280 }, { x: 2450, y: 320 }
            ],
            powerups: [
                { x: 1000, y: 200, type: 'star' },
                { x: 2900, y: 390, type: 'mushroom' }
            ]
        };
    }

    /**
     * ═══════════════════════════════════════════════════════════════════════
     * LEVEL 1-4: BOSS CASTLE
     * ═══════════════════════════════════════════════════════════════════════
     */

    createLevel_1_Boss() {
        return {
            name: 'WORLD 1-4 BOSS',
            width: 1200,
            boss: true,
            platforms: [
                { x: 0, y: 440, w: 1200, h: 40, type: 'ground' },

                // Boss arena platforms
                { x: 200, y: 350, w: 100, h: 20, type: 'block' },
                { x: 500, y: 300, w: 150, h: 20, type: 'block' },
                { x: 900, y: 350, w: 100, h: 20, type: 'block' },

                // Side walls
                { x: 0, y: 0, w: 40, h: 480, type: 'wall' },
                { x: 1160, y: 0, w: 40, h: 480, type: 'wall' }
            ],
            boss: {
                x: 600,
                y: 300,
                type: 'world1_boss',
                health: 10,
                phases: [
                    { healthThreshold: 10, pattern: 'jump_stomp' },
                    { healthThreshold: 5, pattern: 'charge_attack' },
                    { healthThreshold: 2, pattern: 'rage_mode' }
                ]
            },
            coins: [
                { x: 220, y: 310 }, { x: 260, y: 310 },
                { x: 550, y: 260 }, { x: 600, y: 260 }
            ]
        };
    }

    /**
     * ═══════════════════════════════════════════════════════════════════════
     * WORLD 2: CAVE LEVELS (Underground Theme)
     * ═══════════════════════════════════════════════════════════════════════
     */

    createLevel_2_1() {
        return {
            name: 'WORLD 2-1',
            width: 3000,
            theme: 'cave',
            platforms: [
                { x: 0, y: 440, w: 3000, h: 40, type: 'ground' },
                { x: 0, y: 0, w: 3000, h: 60, type: 'ceiling' },

                // Stalactites (hanging from ceiling)
                { x: 300, y: 60, w: 40, h: 100, type: 'spike_top' },
                { x: 600, y: 60, w: 40, h: 120, type: 'spike_top' },
                { x: 900, y: 60, w: 40, h: 100, type: 'spike_top' },

                // Crystal platforms
                { x: 400, y: 350, w: 80, h: 20, type: 'crystal' },
                { x: 700, y: 300, w: 80, h: 20, type: 'crystal' },
                { x: 1000, y: 250, w: 80, h: 20, type: 'crystal' },

                // Underground lake
                { x: 1200, y: 400, w: 400, h: 80, type: 'dark_water' },

                // Checkpoint
                { x: 1700, y: 440, w: 100, h: 40, type: 'checkpoint' },

                // Final section
                { x: 2000, y: 380, w: 200, h: 20, type: 'block' },
                { x: 2300, y: 320, w: 150, h: 20, type: 'block' },
                { x: 2600, y: 360, w: 200, h: 20, type: 'block' },

                // Exit
                { x: 2850, y: 360, w: 60, h: 80, type: 'exit' }
            ],
            enemies: [
                { x: 500, y: 400, type: 'grunt', patrol: [450, 650] },
                { x: 1100, y: 400, type: 'shooter', patrol: [1000, 1180] },
                { x: 2100, y: 340, type: 'runner', patrol: [2000, 2200] }
            ],
            coins: [
                { x: 420, y: 310 }, { x: 450, y: 310 },
                { x: 720, y: 260 }, { x: 750, y: 260 },
                { x: 1020, y: 210 }, { x: 1050, y: 210 }
            ]
        };
    }

    createLevel_2_2() {
        return {
            name: 'WORLD 2-2',
            width: 2600,
            theme: 'cave',
            platforms: [
                { x: 0, y: 440, w: 2600, h: 40, type: 'ground' },

                // Narrow passages
                { x: 0, y: 250, w: 500, h: 30, type: 'low_ceiling' },
                { x: 700, y: 200, w: 400, h: 30, type: 'low_ceiling' },

                // Vertical shaft section
                { x: 1200, y: 300, w: 100, h: 20, type: 'block' },
                { x: 1350, y: 220, w: 100, h: 20, type: 'block' },
                { x: 1500, y: 150, w: 100, h: 20, type: 'block' },

                // Checkpoint
                { x: 1700, y: 440, w: 100, h: 40, type: 'checkpoint' },

                // Lava pit with platforms
                { x: 1900, y: 440, w: 300, h: 40, type: 'lava' },
                { x: 1950, y: 350, w: 60, h: 15, type: 'platform' },
                { x: 2050, y: 320, w: 60, h: 15, type: 'platform' },
                { x: 2150, y: 350, w: 60, h: 15, type: 'platform' },

                // Exit
                { x: 2450, y: 360, w: 60, h: 80, type: 'exit' }
            ],
            enemies: [
                { x: 300, y: 400, type: 'grunt', patrol: [250, 480] },
                { x: 850, y: 400, type: 'shooter', patrol: [800, 1080] },
                { x: 2000, y: 310, type: 'runner', patrol: [1950, 2200] }
            ],
            coins: [
                { x: 1250, y: 260 }, { x: 1400, y: 180 }, { x: 1550, y: 110 },
                { x: 1970, y: 310 }, { x: 2070, y: 280 }, { x: 2170, y: 310 }
            ]
        };
    }

    createLevel_2_3() {
        return {
            name: 'WORLD 2-3',
            width: 3200,
            theme: 'cave',
            platforms: [
                { x: 0, y: 440, w: 3200, h: 40, type: 'ground' },

                // Moving platforms in darkness
                {
                    x: 300, y: 350, w: 80, h: 15, type: 'moving',
                    moveX: 300, moveY: 500, speed: 40, direction: 'horizontal'
                },
                {
                    x: 700, y: 300, w: 80, h: 15, type: 'moving',
                    moveX: 700, moveY: 200, speed: 50, direction: 'vertical'
                },

                // Crystal maze
                { x: 1000, y: 380, w: 100, h: 20, type: 'crystal' },
                { x: 1150, y: 320, w: 100, h: 20, type: 'crystal' },
                { x: 1300, y: 260, w: 100, h: 20, type: 'crystal' },
                { x: 1450, y: 320, w: 100, h: 20, type: 'crystal' },
                { x: 1600, y: 380, w: 100, h: 20, type: 'crystal' },

                // Checkpoint
                { x: 1800, y: 440, w: 100, h: 40, type: 'checkpoint' },

                // Final challenge - collapsing platforms
                { x: 2100, y: 350, w: 60, h: 15, type: 'crumble' },
                { x: 2220, y: 350, w: 60, h: 15, type: 'crumble' },
                { x: 2340, y: 350, w: 60, h: 15, type: 'crumble' },
                { x: 2460, y: 350, w: 60, h: 15, type: 'crumble' },

                // Safe ground
                { x: 2600, y: 440, w: 600, h: 40, type: 'ground' },

                // Goal
                { x: 3000, y: 200, w: 20, h: 240, type: 'goal' }
            ],
            enemies: [
                { x: 1100, y: 340, type: 'runner', patrol: [1050, 1650] },
                { x: 1850, y: 400, type: 'tank', patrol: [1800, 2000] },
                { x: 2700, y: 400, type: 'shooter', patrol: [2650, 2950] }
            ],
            coins: [
                { x: 1020, y: 340 }, { x: 1170, y: 280 }, { x: 1320, y: 220 },
                { x: 1470, y: 280 }, { x: 1620, y: 340 }
            ]
        };
    }

    createLevel_2_Boss() {
        return {
            name: 'WORLD 2-4 BOSS',
            width: 1200,
            theme: 'cave',
            boss: true,
            platforms: [
                { x: 0, y: 440, w: 1200, h: 40, type: 'ground' },
                { x: 0, y: 0, w: 1200, h: 60, type: 'ceiling' },

                // Boss arena platforms
                { x: 150, y: 360, w: 120, h: 20, type: 'block' },
                { x: 930, y: 360, w: 120, h: 20, type: 'block' },
                { x: 500, y: 280, w: 200, h: 20, type: 'block' },

                // Lava hazards
                { x: 400, y: 440, w: 100, h: 40, type: 'lava' },
                { x: 700, y: 440, w: 100, h: 40, type: 'lava' }
            ],
            boss: {
                x: 600,
                y: 240,
                type: 'world2_boss',
                health: 15,
                phases: [
                    { healthThreshold: 15, pattern: 'ground_pound' },
                    { healthThreshold: 10, pattern: 'summon_minions' },
                    { healthThreshold: 5, pattern: 'lava_eruption' }
                ]
            }
        };
    }

    /**
     * ═══════════════════════════════════════════════════════════════════════
     * WORLD 3: ICE LEVELS
     * ═══════════════════════════════════════════════════════════════════════
     */

    createLevel_3_1() {
        return {
            name: 'WORLD 3-1',
            width: 3400,
            theme: 'ice',
            friction: 0.95, // Slippery!
            platforms: [
                { x: 0, y: 440, w: 3400, h: 40, type: 'ice' },

                // Icy platforms
                { x: 300, y: 360, w: 100, h: 15, type: 'ice' },
                { x: 500, y: 300, w: 100, h: 15, type: 'ice' },
                { x: 700, y: 240, w: 100, h: 15, type: 'ice' },

                // Frozen spikes
                { x: 900, y: 420, w: 40, h: 20, type: 'ice_spike' },
                { x: 1000, y: 420, w: 40, h: 20, type: 'ice_spike' },

                // Checkpoint
                { x: 1500, y: 440, w: 100, h: 40, type: 'checkpoint' },

                // Slippery slope section
                { x: 1700, y: 400, w: 300, h: 40, type: 'ice_slope' },

                // Final platforms
                { x: 2200, y: 350, w: 80, h: 15, type: 'ice' },
                { x: 2400, y: 300, w: 80, h: 15, type: 'ice' },
                { x: 2600, y: 250, w: 80, h: 15, type: 'ice' },

                // Goal
                { x: 3200, y: 200, w: 20, h: 240, type: 'goal' }
            ],
            enemies: [
                { x: 600, y: 400, type: 'runner', patrol: [500, 780] },
                { x: 1200, y: 400, type: 'grunt', patrol: [1100, 1400] },
                { x: 2300, y: 310, type: 'shooter', patrol: [2200, 2450] }
            ],
            coins: [
                { x: 330, y: 320 }, { x: 530, y: 260 }, { x: 730, y: 200 },
                { x: 2230, y: 310 }, { x: 2430, y: 260 }, { x: 2630, y: 210 }
            ]
        };
    }

    createLevel_3_2() {
        return {
            name: 'WORLD 3-2',
            width: 3000,
            theme: 'ice',
            friction: 0.95,
            platforms: [
                { x: 0, y: 440, w: 3000, h: 40, type: 'ice' },

                // Ice blocks puzzle
                { x: 300, y: 380, w: 60, h: 60, type: 'ice_block' },
                { x: 400, y: 320, w: 60, h: 60, type: 'ice_block' },
                { x: 500, y: 260, w: 60, h: 60, type: 'ice_block' },

                // Checkpoint
                { x: 1000, y: 440, w: 100, h: 40, type: 'checkpoint' },

                // Breakable ice platforms
                { x: 1300, y: 350, w: 100, h: 15, type: 'breakable_ice' },
                { x: 1500, y: 320, w: 100, h: 15, type: 'breakable_ice' },
                { x: 1700, y: 350, w: 100, h: 15, type: 'breakable_ice' },

                // Goal
                { x: 2800, y: 200, w: 20, h: 240, type: 'goal' }
            ],
            enemies: [
                { x: 700, y: 400, type: 'runner', patrol: [600, 900] },
                { x: 1400, y: 310, type: 'grunt', patrol: [1300, 1780] },
                { x: 2200, y: 400, type: 'tank', patrol: [2100, 2500] }
            ]
        };
    }

    createLevel_3_3() {
        return {
            name: 'WORLD 3-3',
            width: 3200,
            theme: 'ice',
            friction: 0.95,
            platforms: [
                { x: 0, y: 440, w: 3200, h: 40, type: 'ice' },

                // Icicle obstacles
                { x: 400, y: 60, w: 30, h: 150, type: 'icicle' },
                { x: 700, y: 60, w: 30, h: 180, type: 'icicle' },
                { x: 1000, y: 60, w: 30, h: 160, type: 'icicle' },

                // Snowstorm section (reduced visibility)
                { x: 1200, y: 0, w: 800, h: 480, type: 'snowstorm_zone' },

                // Checkpoint
                { x: 2100, y: 440, w: 100, h: 40, type: 'checkpoint' },

                // Final climb
                { x: 2400, y: 380, w: 100, h: 20, type: 'ice' },
                { x: 2550, y: 320, w: 100, h: 20, type: 'ice' },
                { x: 2700, y: 260, w: 100, h: 20, type: 'ice' },

                // Goal
                { x: 3000, y: 200, w: 20, h: 240, type: 'goal' }
            ],
            enemies: [
                { x: 600, y: 400, type: 'runner', patrol: [500, 900] },
                { x: 1400, y: 400, type: 'shooter', patrol: [1300, 1900] },
                { x: 2500, y: 340, type: 'grunt', patrol: [2400, 2750] }
            ]
        };
    }

    createLevel_3_Boss() {
        return {
            name: 'WORLD 3-4 BOSS',
            width: 1200,
            theme: 'ice',
            boss: true,
            friction: 0.95,
            platforms: [
                { x: 0, y: 440, w: 1200, h: 40, type: 'ice' },

                // Boss arena platforms
                { x: 200, y: 350, w: 100, h: 20, type: 'ice' },
                { x: 500, y: 280, w: 200, h: 20, type: 'ice' },
                { x: 900, y: 350, w: 100, h: 20, type: 'ice' }
            ],
            boss: {
                x: 600,
                y: 240,
                type: 'world3_boss',
                health: 20,
                phases: [
                    { healthThreshold: 20, pattern: 'ice_breath' },
                    { healthThreshold: 13, pattern: 'icicle_rain' },
                    { healthThreshold: 6, pattern: 'blizzard_rage' }
                ]
            }
        };
    }

    /**
     * ═══════════════════════════════════════════════════════════════════════
     * WORLD 4: LAVA CASTLE LEVELS
     * ═══════════════════════════════════════════════════════════════════════
     */

    createLevel_4_1() {
        return {
            name: 'WORLD 4-1',
            width: 3600,
            theme: 'lava',
            platforms: [
                { x: 0, y: 440, w: 3600, h: 40, type: 'castle_floor' },

                // Lava pits
                { x: 300, y: 440, w: 200, h: 40, type: 'lava' },
                { x: 800, y: 440, w: 250, h: 40, type: 'lava' },
                { x: 1400, y: 440, w: 300, h: 40, type: 'lava' },

                // Fire bars
                { x: 550, y: 350, w: 100, h: 15, type: 'block' },
                { x: 1100, y: 320, w: 100, h: 15, type: 'block' },

                // Checkpoint
                { x: 1800, y: 440, w: 100, h: 40, type: 'checkpoint' },

                // Rising lava section
                { x: 2000, y: 0, w: 600, h: 480, type: 'rising_lava_zone' },

                // Final platforms
                { x: 2700, y: 380, w: 100, h: 20, type: 'block' },
                { x: 2900, y: 320, w: 100, h: 20, type: 'block' },
                { x: 3100, y: 260, w: 100, h: 20, type: 'block' },

                // Goal
                { x: 3400, y: 200, w: 20, h: 240, type: 'goal' }
            ],
            enemies: [
                { x: 700, y: 400, type: 'runner', patrol: [600, 780] },
                { x: 1200, y: 400, type: 'shooter', patrol: [1100, 1380] },
                { x: 2100, y: 400, type: 'tank', patrol: [2000, 2600] }
            ]
        };
    }

    createLevel_4_2() {
        return {
            name: 'WORLD 4-2',
            width: 3400,
            theme: 'lava',
            platforms: [
                { x: 0, y: 440, w: 3400, h: 40, type: 'castle_floor' },

                // Moving platforms over lava
                {
                    x: 400, y: 350, w: 80, h: 15, type: 'moving',
                    moveX: 400, moveY: 600, speed: 60, direction: 'horizontal'
                },
                {
                    x: 900, y: 320, w: 80, h: 15, type: 'moving',
                    moveX: 900, moveY: 300, speed: 50, direction: 'vertical'
                },

                // Lava everywhere
                { x: 300, y: 440, w: 900, h: 40, type: 'lava' },

                // Checkpoint
                { x: 1500, y: 440, w: 100, h: 40, type: 'checkpoint' },

                // Crumbling bridges
                { x: 1800, y: 380, w: 200, h: 15, type: 'crumble_bridge' },
                { x: 2100, y: 350, w: 200, h: 15, type: 'crumble_bridge' },

                // Goal
                { x: 3200, y: 200, w: 20, h: 240, type: 'goal' }
            ],
            enemies: [
                { x: 1600, y: 400, type: 'shooter', patrol: [1500, 1780] },
                { x: 2500, y: 400, type: 'tank', patrol: [2400, 2900] }
            ]
        };
    }

    createLevel_4_3() {
        return {
            name: 'WORLD 4-3',
            width: 3000,
            theme: 'lava',
            platforms: [
                { x: 0, y: 440, w: 3000, h: 40, type: 'castle_floor' },

                // Vertical shaft climb
                { x: 400, y: 380, w: 100, h: 20, type: 'block' },
                { x: 550, y: 320, w: 100, h: 20, type: 'block' },
                { x: 700, y: 260, w: 100, h: 20, type: 'block' },
                { x: 850, y: 200, w: 100, h: 20, type: 'block' },
                { x: 1000, y: 140, w: 100, h: 20, type: 'block' },

                // Checkpoint
                { x: 1200, y: 440, w: 100, h: 40, type: 'checkpoint' },

                // Lava waterfall section
                { x: 1500, y: 0, w: 400, h: 480, type: 'lava_fall_zone' },

                // Final stretch
                { x: 2000, y: 440, w: 1000, h: 40, type: 'castle_floor' },

                // Goal
                { x: 2800, y: 200, w: 20, h: 240, type: 'goal' }
            ],
            enemies: [
                { x: 500, y: 340, type: 'runner', patrol: [450, 550] },
                { x: 750, y: 220, type: 'shooter', patrol: [700, 800] },
                { x: 2200, y: 400, type: 'tank', patrol: [2100, 2600] }
            ]
        };
    }

    createLevel_4_Boss() {
        return {
            name: 'WORLD 4-4 FINAL BOSS',
            width: 1400,
            theme: 'lava',
            boss: true,
            finalBoss: true,
            platforms: [
                { x: 0, y: 440, w: 1400, h: 40, type: 'castle_floor' },

                // Boss arena platforms
                { x: 100, y: 360, w: 120, h: 20, type: 'block' },
                { x: 1180, y: 360, w: 120, h: 20, type: 'block' },
                { x: 400, y: 280, w: 150, h: 20, type: 'block' },
                { x: 850, y: 280, w: 150, h: 20, type: 'block' },
                { x: 625, y: 200, w: 150, h: 20, type: 'block' },

                // Lava hazards
                { x: 300, y: 440, w: 100, h: 40, type: 'lava' },
                { x: 1000, y: 440, w: 100, h: 40, type: 'lava' }
            ],
            boss: {
                x: 700,
                y: 160,
                type: 'final_boss',
                health: 30,
                phases: [
                    { healthThreshold: 30, pattern: 'fireball_barrage' },
                    { healthThreshold: 20, pattern: 'lava_summon' },
                    { healthThreshold: 10, pattern: 'meteor_shower' },
                    { healthThreshold: 5, pattern: 'ultimate_rage' }
                ]
            }
        };
    }

    /**
     * ═══════════════════════════════════════════════════════════════════════
     * LEVEL MANAGEMENT
     * ═══════════════════════════════════════════════════════════════════════
     */

    getCurrentLevel() {
        if (!this.worlds[this.currentWorld]) return null;
        return this.worlds[this.currentWorld].levels[this.currentLevel];
    }

    getCurrentWorldData() {
        return this.worlds[this.currentWorld];
    }

    nextLevel() {
        const world = this.worlds[this.currentWorld];
        if (!world) return false;

        if (this.currentLevel < Object.keys(world.levels).length) {
            this.currentLevel++;
            return true;
        } else {
            // Next world
            this.currentLevel = 1;
            this.currentWorld++;
            return this.worlds[this.currentWorld] !== undefined;
        }
    }

    setLevel(world, level) {
        if (this.worlds[world] && this.worlds[world].levels[level]) {
            this.currentWorld = world;
            this.currentLevel = level;
            return true;
        }
        return false;
    }

    addCheckpoint(x, y) {
        this.checkpoints.push({ world: this.currentWorld, level: this.currentLevel, x, y });
    }

    getLastCheckpoint() {
        return this.checkpoints[this.checkpoints.length - 1];
    }

    markSecretFound(secretId) {
        if (!this.secretsFound.includes(secretId)) {
            this.secretsFound.push(secretId);
        }
    }

    getCompletionPercentage() {
        let totalLevels = 0;
        for (const world in this.worlds) {
            totalLevels += Object.keys(this.worlds[world].levels).length;
        }

        const levelsCompleted = (this.currentWorld - 1) * 4 + (this.currentLevel - 1);
        return Math.floor((levelsCompleted / totalLevels) * 100);
    }
}

// Global instance
window.WorldSystem = new WorldSystem();

console.log('🗺️ World System loaded! Multi-world adventure ready.');
