import { Application, Container, Graphics } from 'pixi.js';
import { GAME_CONFIG, GameState, TimeOfDay } from './utils/constants';
import { PlayerTank } from './entities/PlayerTank';
import { EnemyTank, EnemyType } from './entities/EnemyTank';
import { Bullet } from './entities/Bullet';
import { DayNightCycle } from './systems/DayNightCycle';
import { TerrainSystem } from './systems/TerrainSystem';
import { HUD } from './ui/HUD';
import { ShopUI } from './ui/ShopUI';
import { TitleScreen } from './ui/TitleScreen';
import { GameOverScreen } from './ui/GameOverScreen';
import { PauseMenu } from './ui/PauseMenu';
import { SoundManager } from './systems/SoundManager';
import { FXManager } from './systems/FXManager';
import { SaveManager } from './systems/SaveManager';
import type { RunData } from './systems/SaveManager';
import { UpgradeManager, UpgradeType } from './systems/UpgradeManager';
import { EventManager } from './systems/EventManager';
import { UpgradeShopUI } from './ui/UpgradeShopUI';
import { MobileControls } from './ui/MobileControls';
import { getTankById } from './data/tanks';
import { getItemById } from './data/items';
import { ObjectPool } from './utils/ObjectPool';

// Collision damage when tanks collide
const COLLISION_DAMAGE = 5;
const COLLISION_COOLDOWN_MS = 500;

export class Game {
    private app: Application;
    private gameState: GameState = GameState.TITLE;
    private isPaused: boolean = false;

    // Game containers
    private gameContainer: Container;
    private uiContainer: Container;
    private background: Graphics;

    // Game objects
    private player: PlayerTank;
    private enemies: EnemyTank[] = [];
    private playerBullets: Bullet[] = [];
    private enemyBullets: Bullet[] = [];

    // Systems
    private dayNightCycle: DayNightCycle;
    private terrainSystem: TerrainSystem;
    private terrainContainer: Container;
    private fxManager: FXManager;
    private soundManager: SoundManager;
    private saveManager: SaveManager;
    private upgradeManager: UpgradeManager;
    private eventManager: EventManager;

    // UI
    private hud: HUD;
    private shopUI: ShopUI | null = null;
    private upgradeShopUI: UpgradeShopUI | null = null;
    private titleScreen: TitleScreen | null = null;
    private gameOverScreen: GameOverScreen | null = null;
    private pauseMenu: Container | null = null;

    // Game state
    private coins: { value: number } = { value: 0 };
    private totalKills: number = 0;
    private lastEnemySpawn: number = 0;
    private mouseX: number = 0;
    private mouseY: number = 0;
    private isMouseDown: boolean = false;
    private isSpaceDown: boolean = false;
    private lastMouseMove: number = 0;
    private useManualAim: boolean = false;
    private bossSpawned: boolean = false;
    private lastCollisionTime: number = 0;
    private enemiesFrozen: boolean = false;
    private freezeEndTime: number = 0;
    private lowHpSoundTimer: number = 0;

    private bulletPool: ObjectPool<Bullet>;
    private mobileControls: MobileControls | null = null;

    constructor(app: Application) {
        console.log('Game: Constructor called');
        this.app = app;

        // Initialize containers
        this.gameContainer = new Container();
        this.uiContainer = new Container();
        this.terrainContainer = new Container();

        this.app.stage.addChild(this.gameContainer);

        // Auto-save interval (30s)
        setInterval(() => {
            if (this.gameState === GameState.PLAYING) {
                this.saveSession();
            }
        }, 30000);

        this.app.stage.addChild(this.uiContainer);

        // Initialize terrain system
        console.log('Game: Initializing TerrainSystem...');
        this.terrainSystem = new TerrainSystem();
        this.gameContainer.addChild(this.terrainSystem.getGraphics());
        console.log('Game: TerrainSystem initialized.');

        // Initialize FX Manager (add to game container so it's below UI but above terrain/background)
        this.fxManager = new FXManager(this.gameContainer);
        this.fxManager.setGameContainer(this.gameContainer);

        // Initialize Sound Manager
        this.soundManager = SoundManager.getInstance();

        // Initialize Persistence Managers
        this.saveManager = SaveManager.getInstance();
        this.upgradeManager = UpgradeManager.getInstance();

        // Initialize Bullet Pool
        this.bulletPool = new ObjectPool<Bullet>(
            () => new Bullet(0, 0, 0, 0),
            (b) => { b.removeFromParent(); }
        );

        // Initialize Event Manager
        this.eventManager = new EventManager(this);

        // Background (for additional effects)
        this.background = new Graphics();
        this.gameContainer.addChild(this.background);

        // Initialize player
        this.player = new PlayerTank('basic');
        this.player.x = GAME_CONFIG.CANVAS_WIDTH / 2;
        this.player.y = GAME_CONFIG.CANVAS_HEIGHT / 2;

        // Initialize day/night cycle
        this.dayNightCycle = new DayNightCycle(
            (day) => this.onDayChange(day),
            (time) => this.onTimeChange(time),
            (victory) => this.onGameEnd(victory)
        );

        // Initialize HUD
        this.hud = new HUD(this.dayNightCycle, this.player, this.enemies, this.coins);

        // Initialize Mobile Controls (Always add for now, or check capability)
        // Simple check: if touch/mobile user agent
        const isMobile = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
        if (isMobile) {
            this.mobileControls = new MobileControls(
                () => this.playerShoot(), // Fire
                () => this.openShop(),    // Shop
                () => { // Skill
                    if (this.player.useAbility()) {
                        this.soundManager.playSFX('powerup');
                        this.fxManager.createFloatingText(this.player.x, this.player.y - 50, "ABILITY!", 0x3182ce);
                    }
                }
            );
            this.uiContainer.addChild(this.mobileControls);
        }

        // Setup input
        this.setupInput();

        // Show title screen
        this.showTitleScreen();

        // Start game loop
        console.log('Game: Adding ticker...');
        this.app.ticker.add((time) => {
            this.update(time.deltaTime);
            this.updateLowHpSound(time.deltaTime);
        });
        console.log('Game: Setup complete.');
    }

    private setupInput(): void {
        this.app.canvas.addEventListener('mousemove', (e) => {
            const rect = this.app.canvas.getBoundingClientRect();
            this.mouseX = e.clientX - rect.left;
            this.mouseY = e.clientY - rect.top;
            // Switch to manual aim when mouse moves
            this.useManualAim = true;
            this.lastMouseMove = Date.now();
        });

        this.app.canvas.addEventListener('mousedown', () => {
            this.isMouseDown = true;
        });

        this.app.canvas.addEventListener('mouseup', () => {
            this.isMouseDown = false;
        });

        window.addEventListener('keydown', (e) => {
            // Spacebar for shooting
            if (e.code === 'Space') {
                e.preventDefault();
                this.isSpaceDown = true;
            }
            // E key for shop
            if (e.code === 'KeyE') {
                if (this.gameState === GameState.PLAYING) {
                    if (this.dayNightCycle.isShopAvailable()) {
                        this.openShop();
                    }
                } else if (this.gameState === GameState.SHOP) {
                    this.closeShop();
                }
            }
            // Q key for ability
            if (e.code === 'KeyQ') {
                if (this.gameState === GameState.PLAYING || this.gameState === GameState.BOSS_BATTLE) {
                    this.player.useAbility();
                }
            }
            // ESC for pause
            if (e.code === 'Escape') {
                if (this.gameState === GameState.PLAYING || this.gameState === GameState.BOSS_BATTLE) {
                    this.togglePause();
                }
            }
        });

        window.addEventListener('keyup', (e) => {
            if (e.code === 'Space') {
                this.isSpaceDown = false;
            }
        });
    }

    private updateBackground(): void {
        this.background.clear();
        const isDaytime = this.dayNightCycle.isDaytime();

        // Draw terrain with day/night colors
        this.terrainSystem.draw(isDaytime);

        // Blood Moon Overlay
        const currentEvent = this.eventManager.getCurrentEvent();
        if (currentEvent && currentEvent.type === 'blood_moon') {
            this.background.rect(0, 0, GAME_CONFIG.CANVAS_WIDTH, GAME_CONFIG.CANVAS_HEIGHT);
            this.background.fill({ color: 0xff0000, alpha: 0.2 });
        }

        // Clear any additional background effects
        // this.background.clear(); // Wait, clears prev rects. Move clear to start.
    }

    private showTitleScreen(): void {
        this.gameState = GameState.TITLE;
        this.titleScreen = new TitleScreen(
            () => this.startGame(),
            () => this.openUpgradeShop(),
            () => this.restoreGame()
        );
        this.uiContainer.addChild(this.titleScreen);
    }

    private openUpgradeShop(): void {
        if (this.titleScreen) {
            this.titleScreen.visible = false;
        }

        this.upgradeShopUI = new UpgradeShopUI(() => {
            if (this.upgradeShopUI) {
                this.uiContainer.removeChild(this.upgradeShopUI);
                this.upgradeShopUI.destroy();
                this.upgradeShopUI = null;
            }
            if (this.titleScreen) {
                this.titleScreen.visible = true;
            }
        });

        this.uiContainer.addChild(this.upgradeShopUI);
    }

    private startGame(): void {
        console.log('Game: startGame called');
        // Remove title screen
        if (this.titleScreen) {
            this.uiContainer.removeChild(this.titleScreen);
            this.titleScreen.destroy();
            this.titleScreen = null;
        }

        // Reset game state
        this.resetGame();

        // Add game elements
        this.gameContainer.addChild(this.player);
        this.uiContainer.addChild(this.hud);

        this.soundManager.playBGM('day');

        this.gameState = GameState.PLAYING;
    }

    private resetGame(): void {
        // Clear existing entities
        // Clear existing entities (keep array reference for HUD)
        this.enemies.forEach(e => e.destroy());
        this.enemies.length = 0;
        this.playerBullets.forEach(b => b.destroy());
        this.playerBullets = [];
        this.enemyBullets.forEach(b => b.destroy());
        this.enemyBullets = [];

        // Reset player
        this.player.changeTank('basic');
        this.player.bonusHp = 0;
        this.player.bonusAttack = 0;
        this.player.bonusSpeed = 0;
        this.player.currentHp = this.player.maxHp;
        this.player.x = GAME_CONFIG.CANVAS_WIDTH / 2;
        this.player.y = GAME_CONFIG.CANVAS_HEIGHT / 2;
        this.player.updateHpBar();

        // Apply Permanent Upgrades
        const hpBonus = this.upgradeManager.getUpgradeValue(UpgradeType.HP);
        const dmgBonus = this.upgradeManager.getUpgradeValue(UpgradeType.DAMAGE);
        const spdBonus = this.upgradeManager.getUpgradeValue(UpgradeType.SPEED);

        this.player.addBonusHp(hpBonus);
        this.player.addBonusAttack(dmgBonus);
        this.player.addBonusSpeed(spdBonus);
        this.player.healPercent(100); // Heal to full including new max HP

        // Reset passive items
        this.player.hasCollisionImmunity = false;
        this.player.hasNightVision = false;
        this.player.hasTerrainBoots = false;
        this.player.hasBushCamo = false;
        this.player.terrainSpeedMultiplier = 1.0;

        // Reset game state
        this.coins.value = 5000; // Debug: Start with coins to test shop
        this.totalKills = 0;
        this.lastEnemySpawn = 0;
        this.bossSpawned = false;
        this.lastCollisionTime = 0;

        // Regenerate terrain for new game
        this.terrainSystem.generateTerrain();

        // Reset day/night cycle
        // Reset day/night cycle
        this.dayNightCycle.reset();

        // Load coins for run (start with 0, earn during run)
        // Note: Permanent coins are stored in SaveManager, in-game coins are session based?
        // Let's make coins persistent across runs! 
        // Actually, usually Roguelite has "Gold" (persistent) and "Run Currency" (temp).
        // For simplicity reusing one currency for now.
        // Sync local coins with saved coins
        // Run coins start at 0 (or restored from save)
        this.coins.value = 0;
    }

    private saveSession(): void {
        const runData: RunData = {
            day: this.dayNightCycle.currentDay,
            timeRemaining: this.dayNightCycle.timeRemaining,
            timeOfDay: this.dayNightCycle.timeOfDay,
            player: {
                hp: this.player.currentHp,
                x: this.player.x,
                y: this.player.y,
                tankType: this.player.tankType
            },
            stats: {
                kills: this.totalKills,
                dayKills: 0,
                runCoins: 0,
                currentCoins: this.coins.value
            },
            terrain: {
                cells: this.terrainSystem.getCellsPlain()
            },
            enemies: this.enemies.map(e => ({
                type: e.type,
                x: e.x,
                y: e.y,
                hp: e.hp,
                maxHp: e.maxHp
            }))
        };

        this.saveManager.saveRunData(runData);
    }


    public restoreGame(): void {
        const runData = this.saveManager.getRunData();
        if (!runData) return;

        console.log('Restoring game session...');
        this.resetGame(); // Start with clean state

        // Override with saved data
        this.dayNightCycle.currentDay = runData.day;
        this.dayNightCycle.timeRemaining = runData.timeRemaining;
        this.dayNightCycle.timeOfDay = runData.timeOfDay as any;

        this.player.x = runData.player.x;
        this.player.y = runData.player.y;
        this.player.currentHp = runData.player.hp;
        this.player.updateHpBar();

        // Restore run coins
        this.coins.value = runData.stats.currentCoins || 0;
        // Assuming tank type is saved/restored via resetGame (basic) or we need to change it
        // We only support 'basic' upgrade path for now effectively

        this.totalKills = runData.stats.kills;

        // Restore Terrain
        if (runData.terrain && runData.terrain.cells) {
            this.terrainSystem.loadTerrain(runData.terrain.cells as any);
            this.terrainSystem.draw(this.dayNightCycle.isDaytime());
        }

        // Restore Enemies
        // Remove any existing enemies from reset
        this.enemies.forEach(e => {
            this.gameContainer.removeChild(e);
            e.destroy();
        });
        this.enemies = [];

        if (runData.enemies && runData.enemies.length > 0) {
            runData.enemies.forEach(eData => {
                const enemyType = eData.type as EnemyType;
                const enemy = new EnemyTank(runData.day, enemyType);
                enemy.x = eData.x;
                enemy.y = eData.y;
                enemy.maxHp = eData.maxHp;
                enemy.hp = eData.hp;
                enemy.updateHpBar(); // Ensure visual update

                this.enemies.push(enemy);
                this.gameContainer.addChild(enemy);
            });
        }

        this.soundManager.playBGM(this.dayNightCycle.isNighttime() ? 'night' : 'day');
        this.gameState = GameState.PLAYING;

        // Remove title screen
        if (this.titleScreen) {
            this.uiContainer.removeChild(this.titleScreen);
            this.titleScreen.destroy();
            this.titleScreen = null;
        }

        // Add entities
        this.gameContainer.addChild(this.player);
        this.uiContainer.addChild(this.hud);
    }

    private update(deltaTime: number): void {
        // Debug Heartbeat
        if (Math.random() < 0.01) { // Approx once every 100 frames
            console.log(`Heartbeat: FPS=${this.app.ticker.FPS.toFixed(1)}, State=${this.gameState}, Mouse=${this.mouseX},${this.mouseY}`);
        }

        if ((this.gameState !== GameState.PLAYING && this.gameState !== GameState.BOSS_BATTLE) || this.isPaused) {
            return;
        }

        const deltaMs = deltaTime * (1000 / 60);

        // Update systems
        this.dayNightCycle.update(deltaMs);
        this.eventManager.update(deltaMs);
        this.updateBackground();
        this.fxManager.update(deltaTime);

        // Update Mobile Controls
        if (this.mobileControls) {
            this.player.joystickX = this.mobileControls.moveX;
            this.player.joystickY = this.mobileControls.moveY;

            // Also aim with joystick if moving (basic aiming)
            if (this.mobileControls.moveX !== 0 || this.mobileControls.moveY !== 0) {
                this.player.direction = Math.atan2(this.mobileControls.moveY, this.mobileControls.moveX);
                // Disable manual mouse aim if using joystick
                this.useManualAim = false;
            }
        }

        // Update player terrain speed modifier
        this.player.terrainSpeedMultiplier = this.terrainSystem.getSpeedMultiplier(this.player.x, this.player.y);

        // Check if player is hiding in bush
        // Stealth logic is now handled in updateEnemies to coordinate with AI
        const isInBush = this.terrainSystem.canHideAt(this.player.x, this.player.y);

        // Update player movement

        // Update player movement
        this.player.update(deltaTime);

        // Switch back to auto-aim after 1 second of no mouse movement
        if (this.useManualAim && Date.now() - this.lastMouseMove > 1000) {
            this.useManualAim = false;
        }

        // Player aiming: manual (mouse) or auto (nearest enemy)
        if (this.useManualAim) {
            // Manual aim with mouse
            this.player.rotate(this.mouseX, this.mouseY);
        } else {
            // Auto-aim at nearest enemy
            const nearestEnemy = this.findNearestEnemy();
            if (nearestEnemy) {
                this.player.rotate(nearestEnemy.x, nearestEnemy.y);
            }
        }

        // Player shooting with mouse click (auto-aim at nearest enemy)
        if (this.isMouseDown && this.player.canShoot()) {
            this.playerShoot();
        }

        // Spawn and update enemies (both day and night, different rates)
        this.spawnEnemies();
        this.updateEnemies(deltaTime);

        // Update bullets
        this.updateBullets(deltaTime);

        // Check collisions (bullets and tanks)
        this.checkCollisions();
        this.checkTankCollisions();

        // Update HUD
        this.hud.update();

        // Check for unlocks
        this.checkUnlocks();
    }

    private checkUnlocks(): void {
        const data = this.saveManager.getData();
        const unlocked = data.unlockedTanks;

        // Scout (Speedy) - Unlock at Day 2
        if (!unlocked.includes('scout') && this.dayNightCycle.currentDay >= 2) {
            unlocked.push('scout');
            this.saveManager.save();
            this.fxManager.createFloatingText(this.player.x, this.player.y - 80, "Unlocked: Scout Tank!", 0x38a169);
            this.soundManager.playSFX('powerup');
        }

        // Defender (Tanky) - Unlock after 50 Total Kills
        if (!unlocked.includes('defender') && (this.totalKills + data.totalKills) >= 50) {
            unlocked.push('defender');
            this.saveManager.save();
            this.fxManager.createFloatingText(this.player.x, this.player.y - 80, "Unlocked: Defender Tank!", 0x3182ce);
            this.soundManager.playSFX('powerup');
        }

        // Assault (Dmg) - Unlock after surviving 5 Days (lifetime max)
        if (!unlocked.includes('assault') && (this.dayNightCycle.currentDay >= 5 || data.maxDays >= 5)) {
            unlocked.push('assault');
            this.saveManager.save();
            this.fxManager.createFloatingText(this.player.x, this.player.y - 80, "Unlocked: Assault Tank!", 0xd69e2e);
            this.soundManager.playSFX('powerup');
        }
    }

    private findNearestEnemy(): EnemyTank | null {
        if (this.enemies.length === 0) return null;

        let nearest: EnemyTank | null = null;
        let minDist = Infinity;

        for (const enemy of this.enemies) {
            const dx = enemy.x - this.player.x;
            const dy = enemy.y - this.player.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < minDist) {
                minDist = dist;
                nearest = enemy;
            }
        }

        return nearest;
    }

    private playerShoot(): void {
        const bullet = this.bulletPool.get();
        bullet.reset(
            this.player.x + Math.cos(this.player.direction) * 35,
            this.player.y + Math.sin(this.player.direction) * 35,
            this.player.direction,
            this.player.getTotalAttack(),
            true,
            this.player.hasNightVision,
            null
        );
        this.soundManager.playSFX('shoot');
        this.playerBullets.push(bullet);
        this.gameContainer.addChild(bullet);
    }

    private checkTankCollisions(): void {
        const now = Date.now();

        // Skip if collision cooldown is active
        if (now - this.lastCollisionTime < COLLISION_COOLDOWN_MS) {
            return;
        }

        // Player vs Enemy collisions
        for (const enemy of this.enemies) {
            const dx = enemy.x - this.player.x;
            const dy = enemy.y - this.player.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const collisionDist = 50; // Combined radius of tanks

            if (dist < collisionDist) {
                this.lastCollisionTime = now;

                // Push tanks apart
                const pushStrength = 20;
                const angle = Math.atan2(dy, dx);
                enemy.x += Math.cos(angle) * pushStrength;
                enemy.y += Math.sin(angle) * pushStrength;
                this.player.x -= Math.cos(angle) * pushStrength;
                this.player.y -= Math.sin(angle) * pushStrength;

                // Apply collision damage to enemy
                const enemyKilled = enemy.takeDamage(COLLISION_DAMAGE);
                if (enemyKilled) {
                    this.coins.value += GAME_CONFIG.COIN_PER_KILL;
                    this.totalKills++;
                    this.gameContainer.removeChild(enemy);
                    enemy.destroy();
                    const idx = this.enemies.indexOf(enemy);
                    if (idx > -1) this.enemies.splice(idx, 1);
                }

                // Apply collision damage to player (if no immunity)
                if (!this.player.hasCollisionImmunity) {
                    const playerKilled = this.player.takeDamage(COLLISION_DAMAGE);
                    if (playerKilled) {
                        this.soundManager.playSFX('explosion');
                        this.fxManager.createExplosion(this.player.x, this.player.y, 0xFF0000);
                        this.onGameEnd(false);
                    } else {
                        this.soundManager.playSFX('hit');
                        this.fxManager.shakeScreen(5, 200);
                        this.fxManager.createFloatingText(this.player.x, this.player.y - 30, `-${COLLISION_DAMAGE}`, 0xFF0000);
                    }
                }

                break; // Only handle one collision per frame
            }
        }

        // Enemy vs Enemy collisions
        for (let i = 0; i < this.enemies.length; i++) {
            for (let j = i + 1; j < this.enemies.length; j++) {
                const enemy1 = this.enemies[i];
                const enemy2 = this.enemies[j];

                const dx = enemy2.x - enemy1.x;
                const dy = enemy2.y - enemy1.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                const collisionDist = 45; // Smaller threshold for enemies

                if (dist < collisionDist && dist > 0) {
                    // Push enemies apart
                    const pushStrength = 15;
                    const angle = Math.atan2(dy, dx);
                    enemy2.x += Math.cos(angle) * pushStrength;
                    enemy2.y += Math.sin(angle) * pushStrength;
                    enemy1.x -= Math.cos(angle) * pushStrength;
                    enemy1.y -= Math.sin(angle) * pushStrength;

                    // Apply collision damage to both enemies
                    const enemy1Killed = enemy1.takeDamage(COLLISION_DAMAGE);
                    const enemy2Killed = enemy2.takeDamage(COLLISION_DAMAGE);

                    // Handle deaths (backwards to avoid index issues)
                    if (enemy2Killed) {
                        this.coins.value += GAME_CONFIG.COIN_PER_KILL;
                        this.totalKills++;
                        this.gameContainer.removeChild(enemy2);
                        enemy2.destroy();
                        this.enemies.splice(j, 1);
                    }
                    if (enemy1Killed) {
                        this.coins.value += GAME_CONFIG.COIN_PER_KILL;
                        this.totalKills++;
                        this.gameContainer.removeChild(enemy1);
                        enemy1.destroy();
                        this.enemies.splice(i, 1);
                        break; // Exit inner loop since enemy1 was removed
                    }
                }
            }
        }
    }

    private spawnEnemies(): void {
        const now = Date.now();
        const isDaytime = this.dayNightCycle.isDaytime();

        // Boss on day 100 (only at night)
        if (this.dayNightCycle.isBossDay() && this.dayNightCycle.isNighttime() && !this.bossSpawned) {
            this.spawnBoss(true); // Final Boss
            return;
        }

        // Mid-Boss every 10 days (Day 10, 20... but not 100)
        if (this.dayNightCycle.currentDay % 10 === 0 &&
            !this.dayNightCycle.isBossDay() &&
            this.dayNightCycle.isNighttime() &&
            !this.bossSpawned) {

            // Only spawn once per night cycle? 
            // We need a flag tracked per day or reset properly.
            // Using bossSpawned for now, assuming reset on day change.
            this.spawnBoss(false); // Mid Boss
            return;
        }

        const currentEvent = this.eventManager.getCurrentEvent();
        const isBloodMoon = currentEvent?.type === 'blood_moon';

        let interval = isDaytime ? GAME_CONFIG.DAY_ENEMY_SPAWN_INTERVAL_MS : GAME_CONFIG.ENEMY_SPAWN_INTERVAL_MS;
        let max = isDaytime ? GAME_CONFIG.DAY_MAX_ENEMIES : GAME_CONFIG.MAX_ENEMIES;

        if (isBloodMoon) {
            interval /= 2; // Double spawn rate
            max *= 1.5;    // More enemies
        }

        const spawnInterval = interval;
        const maxEnemies = max;

        // Regular enemy spawning (slower during day, faster at night)
        if (now - this.lastEnemySpawn >= spawnInterval &&
            this.enemies.length < maxEnemies &&
            !this.dayNightCycle.isBossDay()) {

            this.lastEnemySpawn = now;

            // Determine Enemy Type based on day
            // Day 1-2: Standard only
            // Day 3+: Add Scout
            // Day 5+: Add heavy
            // Day 8+: Add Sniper
            // Day 12+: Add Kamikaze
            // Night: Higher chance of specialized units

            let type = EnemyType.STANDARD;
            const rand = Math.random();
            const day = this.dayNightCycle.currentDay;
            const isNight = !isDaytime;

            if (day >= 12) {
                // Full roster
                if (rand < 0.1) type = EnemyType.KAMIKAZE;
                else if (rand < 0.2) type = EnemyType.SNIPER;
                else if (rand < 0.35) type = EnemyType.HEAVY;
                else if (rand < 0.55) type = EnemyType.SCOUT;
            } else if (day >= 8) {
                if (rand < 0.15) type = EnemyType.SNIPER;
                else if (rand < 0.3) type = EnemyType.HEAVY;
                else if (rand < 0.5) type = EnemyType.SCOUT;
            } else if (day >= 5) {
                if (rand < 0.2) type = EnemyType.HEAVY;
                else if (rand < 0.4) type = EnemyType.SCOUT;
            } else if (day >= 3) {
                if (rand < 0.3) type = EnemyType.SCOUT;
            }

            // Nighttime modifier: Increase specialized units chance? 
            // For now keep simple.

            const enemy = new EnemyTank(day, type);

            // Spawn from edges
            const side = Math.floor(Math.random() * 4);
            switch (side) {
                case 0: // Top
                    enemy.x = Math.random() * GAME_CONFIG.CANVAS_WIDTH;
                    enemy.y = -30;
                    break;
                case 1: // Right
                    enemy.x = GAME_CONFIG.CANVAS_WIDTH + 30;
                    enemy.y = Math.random() * GAME_CONFIG.CANVAS_HEIGHT;
                    break;
                case 2: // Bottom
                    enemy.x = Math.random() * GAME_CONFIG.CANVAS_WIDTH;
                    enemy.y = GAME_CONFIG.CANVAS_HEIGHT + 30;
                    break;
                case 3: // Left
                    enemy.x = -30;
                    enemy.y = Math.random() * GAME_CONFIG.CANVAS_HEIGHT;
                    break;
            }

            this.enemies.push(enemy);
            this.gameContainer.addChild(enemy);
        }
    }

    private updateEnemies(deltaTime: number): void {
        const now = Date.now();
        if (this.enemiesFrozen) {
            if (now >= this.freezeEndTime) {
                this.enemiesFrozen = false;
                this.fxManager.createFloatingText(this.player.x, this.player.y - 50, "Freeze Ended", 0xAAAAFF);
            } else {
                return; // Skip updates if frozen
            }
        }

        // Calculate player stealth state
        const isInBush = this.terrainSystem.canHideAt(this.player.x, this.player.y);
        // Player is hidden if: in bush + has camo item + hasn't shot recently (1s cooldown)
        const isPlayerHidden = isInBush && this.player.hasBushCamo && (Date.now() - this.player.lastShootTime > 1000);

        // Update visual transparency based on stealth
        if (isPlayerHidden) {
            this.player.alpha = 0.4;
        } else if (isInBush && this.player.hasBushCamo) {
            this.player.alpha = 0.7; // Exposed by shooting but still in bush
        } else {
            this.player.alpha = 1.0;
        }

        this.enemies.forEach(enemy => {
            // Determine visibility specific to this enemy (considering distance)
            const dx = enemy.x - this.player.x;
            const dy = enemy.y - this.player.y;
            const distToPlayer = Math.sqrt(dx * dx + dy * dy);

            // Update enemy AI with stealth info
            enemy.update(deltaTime, this.player.x, this.player.y, isPlayerHidden);

            // Enemy shooting
            if (enemy.canShoot(isPlayerHidden, distToPlayer)) {
                const bulletConfigs = enemy.getShootConfigs(this.player.x, this.player.y);

                bulletConfigs.forEach(config => {
                    const bullet = this.bulletPool.get();
                    bullet.reset(
                        config.x,
                        config.y,
                        config.direction,
                        config.damage,
                        false, // isPlayerBullet
                        false, // hasNightVision
                        config.color || null // customColor
                    );

                    this.soundManager.playSFX('shoot');

                    // Apply custom speed if defined
                    if (config.speed) {
                        bullet.speed = config.speed;
                    }

                    this.enemyBullets.push(bullet);
                    this.gameContainer.addChild(bullet);
                });
            }
        });
    }

    private updateBullets(deltaTime: number): void {
        // Player bullets
        this.playerBullets = this.playerBullets.filter(bullet => {
            const outOfBounds = bullet.update(deltaTime);
            if (outOfBounds) {
                this.gameContainer.removeChild(bullet);
                this.bulletPool.return(bullet);
                return false;
            }
            return true;
        });

        // Enemy bullets
        this.enemyBullets = this.enemyBullets.filter(bullet => {
            const outOfBounds = bullet.update(deltaTime);
            if (outOfBounds) {
                this.gameContainer.removeChild(bullet);
                this.bulletPool.return(bullet);
                return false;
            }
            return true;
        });
    }

    private checkCollisions(): void {
        // Player bullets vs enemies
        this.playerBullets = this.playerBullets.filter(bullet => {
            for (let i = this.enemies.length - 1; i >= 0; i--) {
                const enemy = this.enemies[i];
                const dx = bullet.x - enemy.x;
                const dy = bullet.y - enemy.y;
                const dist = Math.sqrt(dx * dx + dy * dy);

                if (dist < 30) {
                    const killed = enemy.takeDamage(bullet.damage);

                    if (killed) {
                        // 1 coin per kill
                        this.coins.value += GAME_CONFIG.COIN_PER_KILL;
                        this.fxManager.createFloatingText(enemy.x, enemy.y - 40, `+${GAME_CONFIG.COIN_PER_KILL}`, 0xFFFF00);
                        this.fxManager.createExplosion(enemy.x, enemy.y);
                        this.soundManager.playSFX('explosion');
                        this.totalKills++;

                        // 50% chance to drop heal item
                        if (Math.random() < GAME_CONFIG.HEAL_DROP_CHANCE) {
                            this.player.healPercent(20); // Heal 20% HP
                        }

                        this.gameContainer.removeChild(enemy);
                        enemy.destroy();
                        this.enemies.splice(i, 1);

                        // If boss was killed, end game with victory
                        if (enemy.isBoss) {
                            this.onGameEnd(true);
                        }
                    }

                    this.gameContainer.removeChild(bullet);
                    this.bulletPool.return(bullet);
                    return false;
                }
            }
            return true;
        });

        // Enemy bullets vs player
        this.enemyBullets = this.enemyBullets.filter(bullet => {
            // Check vs player
            const dx = bullet.x - this.player.x;
            const dy = bullet.y - this.player.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < 25) {
                const killed = this.player.takeDamage(bullet.damage);
                this.fxManager.flashSprite(this.player);

                // FX
                this.fxManager.createParticle(bullet.x, bullet.y, 0xFF0000, 0, 0, 200); // Hit spark

                // Critical Hit Logic (Random 10% chance for now, or based on damage)
                const isCrit = Math.random() < 0.1;
                if (isCrit) {
                    this.soundManager.playSFX('critical_hit');
                    this.fxManager.createFloatingText(this.player.x, this.player.y - 40, `CRIT! -${bullet.damage}`, 0xFF0000);
                } else {
                    this.soundManager.playSFX('hit');
                    this.fxManager.createFloatingText(this.player.x, this.player.y - 30, `-${bullet.damage}`, 0xFF0000);
                }

                this.fxManager.shakeScreen(5, 200);

                this.gameContainer.removeChild(bullet);
                this.bulletPool.return(bullet);

                if (killed) {
                    this.fxManager.createExplosion(this.player.x, this.player.y, 0xFF0000, 50);
                    this.soundManager.playSFX('explosion');
                    this.onGameEnd(false);
                }

                return false;
            }

            // Check vs other enemies (friendly fire!)
            for (let i = this.enemies.length - 1; i >= 0; i--) {
                const enemy = this.enemies[i];
                const edx = bullet.x - enemy.x;
                const edy = bullet.y - enemy.y;
                const eDist = Math.sqrt(edx * edx + edy * edy);

                if (eDist < 25) {
                    const killed = enemy.takeDamage(bullet.damage);
                    this.fxManager.flashSprite(enemy);

                    if (killed) {
                        // Player gets coin even for friendly fire kills!
                        this.coins.value += GAME_CONFIG.COIN_PER_KILL;
                        this.totalKills++;

                        // 50% heal drop chance
                        if (Math.random() < GAME_CONFIG.HEAL_DROP_CHANCE) {
                            this.player.healPercent(20);
                        }

                        this.gameContainer.removeChild(enemy);
                        enemy.destroy();
                        this.enemies.splice(i, 1);

                        if (enemy.isBoss) {
                            this.onGameEnd(true);
                        }
                    }

                    this.gameContainer.removeChild(bullet);
                    this.bulletPool.return(bullet);
                    return false;
                }
            }

            return true;
        });

        // Bullet vs Bullet Collisions
        this.checkBulletToBulletCollisions();
    }

    private checkBulletToBulletCollisions(): void {
        for (let i = this.playerBullets.length - 1; i >= 0; i--) {
            const pBullet = this.playerBullets[i];

            for (let j = this.enemyBullets.length - 1; j >= 0; j--) {
                const eBullet = this.enemyBullets[j];

                const dx = pBullet.x - eBullet.x;
                const dy = pBullet.y - eBullet.y;
                const dist = Math.sqrt(dx * dx + dy * dy);

                // Bullet radius approx 4-5, so 10 is a good hit radius
                if (dist < 12) {
                    // Collision!

                    // Create effect at midpoint
                    const midX = (pBullet.x + eBullet.x) / 2;
                    const midY = (pBullet.y + eBullet.y) / 2;

                    this.fxManager.createParticle(midX, midY, 0xFFFF00, 0, 0, 100); // Spark
                    this.soundManager.playSFX('hit');

                    // Destroy both bullets
                    this.gameContainer.removeChild(pBullet);
                    this.bulletPool.return(pBullet);
                    this.playerBullets.splice(i, 1);

                    this.gameContainer.removeChild(eBullet);
                    this.bulletPool.return(eBullet);
                    this.enemyBullets.splice(j, 1);

                    // Break inner loop as pBullet is gone
                    break;
                }
            }
        }
    }

    private openShop(): void {
        this.gameState = GameState.SHOP;

        this.shopUI = new ShopUI(
            this.player,
            this.coins,
            () => this.closeShop(),
            (type, id) => this.handlePurchase(type, id)
        );

        this.uiContainer.addChild(this.shopUI);
    }

    private updateLowHpSound(deltaTime: number): void {
        if (this.gameState !== GameState.PLAYING) return;

        const hpPercent = this.player.currentHp / this.player.maxHp;
        if (hpPercent <= 0.3) {
            // Heartbeat faster as HP gets lower
            const interval = 60 - (1 - hpPercent) * 40; // Approx 20-60 frames
            this.lowHpSoundTimer += deltaTime;

            if (this.lowHpSoundTimer >= interval) {
                this.soundManager.playSFX('low_hp');
                this.lowHpSoundTimer = 0;
            }
        }
    }

    private closeShop(): void {
        if (this.shopUI) {
            this.uiContainer.removeChild(this.shopUI);
            this.shopUI.destroy();
            this.shopUI = null;
        }
        this.gameState = GameState.PLAYING;
    }

    private handlePurchase(type: string, id: string): boolean {
        if (type === 'tank') {
            const tank = getTankById(id);
            if (tank && this.coins.value >= tank.price) {
                this.coins.value -= tank.price;
                this.player.changeTank(id);
                return true;
            }
        } else if (type === 'item') {
            const item = getItemById(id);
            if (item && this.coins.value >= item.price) {
                this.coins.value -= item.price;

                switch (item.type) {
                    case 'hp':
                        this.player.addBonusHp(item.value);
                        break;
                    case 'attack':
                        this.player.addBonusAttack(item.value);
                        break;
                    case 'speed':
                        this.player.addBonusSpeed(item.value);
                        break;
                    case 'special':
                        // Heal potions and special items
                        if (item.id === 'nuke') {
                            this.activateNuke();
                        } else if (item.id === 'freeze') {
                            this.activateFreeze(item.value);
                        } else {
                            this.player.healPercent(item.value);
                        }
                        break;
                    case 'passive':
                        // Permanent passive items
                        switch (item.id) {
                            case 'collision_immunity':
                                this.player.hasCollisionImmunity = true;
                                break;
                            case 'night_vision':
                                this.player.hasNightVision = true;
                                break;
                            case 'terrain_boots':
                                this.player.hasTerrainBoots = true;
                                break;
                            case 'bush_camo':
                                this.player.hasBushCamo = true;
                                break;
                        }
                        break;
                }

                return true;
            }
        }
        return false;
    }

    private onDayChange(day: number): void {
        console.log(`Day ${day} started!`);

        // Auto-save on day change
        if (this.saveManager && this.coins) {
            const saveData = this.saveManager.getData();
            saveData.coins = this.coins.value;
            this.saveManager.updateStats(this.totalKills, day);
            this.saveManager.save();
            this.fxManager.createFloatingText(this.player.x, this.player.y - 60, "Game Saved", 0x48bb78);
        }

        // Trigger Random Event
        if (day > 1) { // Don't trigger on day 1
            this.eventManager.triggerRandomEvent();
        }
    }

    private onTimeChange(time: TimeOfDay): void {
        // Don't clear enemies on day change anymore - they persist
        // Just log the transition
        console.log(`Time changed to: ${time}`);
        this.soundManager.playBGM(time === TimeOfDay.DAY ? 'day' : 'night');
    }

    private onGameEnd(victory: boolean): void {
        if (this.gameState === GameState.GAME_OVER || this.gameState === GameState.VICTORY) {
            return;
        }

        this.gameState = victory ? GameState.VICTORY : GameState.GAME_OVER;

        // Clear shop if open
        if (this.shopUI) {
            this.closeShop();
        }

        // Show game over screen
        // Update Persistence
        this.saveManager.addCoins(this.coins.value - this.saveManager.getData().coins); // Add *new* coins (wait, this logic is tricky if we synced earlier)
        // Simplification: In resetGame we set this.coins.value = saveManager.coins.
        // During game we add to this.coins.value.
        // So at end, we just save the final value.
        // Wait, SaveManager.addCoins adds to the saved value.
        // Let's just update the save data directly with current value.

        // Better approach: 
        // 1. Sync on start: this.coins.value = save.coins
        // 2. Play game: this.coins.value increases
        // 3. Save on end: save.coins = this.coins.value

        // Add run coins to bank
        this.saveManager.addCoins(this.coins.value);
        this.saveManager.updateStats(this.totalKills, this.dayNightCycle.currentDay);
        this.saveManager.clearRunData();

        this.soundManager.playSFX('game_over');

        this.gameOverScreen = new GameOverScreen(
            victory,
            this.dayNightCycle.currentDay,
            this.totalKills,
            this.coins.value,
            () => this.restartGame()
        );

        this.uiContainer.addChild(this.gameOverScreen);
    }

    private togglePause(): void {
        this.isPaused = !this.isPaused;

        if (this.isPaused) {
            this.showPauseMenu();
        } else {
            this.hidePauseMenu();
        }
    }

    private showPauseMenu(): void {
        if (this.pauseMenu) return;

        this.pauseMenu = new Container();
        this.pauseMenu = new Container();
        const menu = new PauseMenu(
            () => this.togglePause(), // Resume
            () => { // Save
                this.saveSession();
                menu.showSaveFeedback();
                this.soundManager.playSFX('powerup');
            }
        );
        this.pauseMenu.addChild(menu);

        this.uiContainer.addChild(this.pauseMenu);
    }

    private hidePauseMenu(): void {
        if (this.pauseMenu) {
            this.uiContainer.removeChild(this.pauseMenu);
            this.pauseMenu.destroy();
            this.pauseMenu = null;
        }
    }

    private restartGame(): void {
        // Remove game over screen
        if (this.gameOverScreen) {
            this.uiContainer.removeChild(this.gameOverScreen);
            this.gameOverScreen.destroy();
            this.gameOverScreen = null;
        }

        this.resetGame();
        this.gameState = GameState.PLAYING;
    }

    private spawnBoss(isFinal: boolean): void {
        const boss = new EnemyTank(this.dayNightCycle.currentDay, EnemyType.BOSS);
        boss.x = GAME_CONFIG.CANVAS_WIDTH / 2;
        boss.y = 100;

        // Scale mid-boss down slightly compared to Final
        if (!isFinal) {
            boss.scale.set(0.8); // Visual scale
            boss.maxHp *= 0.6;
            boss.hp = boss.maxHp;
        }

        this.enemies.push(boss);
        this.gameContainer.addChild(boss);
        this.bossSpawned = true;

        // Don't switch to BOSS_BATTLE state for mid-bosses to allow other events/enemies?
        // Or treat it as a major event. Let's start boss battle state to show HP bar UI if implemented.
        // For now, let's keep playing state but maybe announce.
        if (isFinal) {
            this.gameState = GameState.BOSS_BATTLE;
        } else {
            this.fxManager.createFloatingText(GAME_CONFIG.CANVAS_WIDTH / 2, 200, "MID-BOSS APPEARED!", 0xFF0000);
        }
    }

    private activateNuke(): void {
        this.fxManager.createExplosion(GAME_CONFIG.CANVAS_WIDTH / 2, GAME_CONFIG.CANVAS_HEIGHT / 2, 0xFFFFFF, 100);
        this.soundManager.playSFX('explosion');
        this.fxManager.shakeScreen(20, 1000); // Big shake

        // Kill all non-boss enemies
        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const enemy = this.enemies[i];
            if (enemy.type !== EnemyType.BOSS) {
                enemy.takeDamage(9999);
                this.fxManager.createExplosion(enemy.x, enemy.y, 0xFF4400);

                this.totalKills++;
                this.gameContainer.removeChild(enemy);
                enemy.destroy();
                this.enemies.splice(i, 1);
            } else {
                // Damage boss significantly
                enemy.takeDamage(500);
                this.fxManager.createFloatingText(enemy.x, enemy.y, "-500 (NUKE)", 0xFF0000);
            }
        }
    }

    private activateFreeze(duration: number): void {
        this.enemiesFrozen = true;
        this.freezeEndTime = Date.now() + duration;
        this.soundManager.playSFX('powerup');
        this.fxManager.createFloatingText(this.player.x, this.player.y - 80, "TIME FREEZE!", 0x00FFFF);

        // Visual cue? Blue tint?
        // Maybe draw a blue rect over everything (or under UI)
        // For simple iteration, trust the text and stopped movement.
    }

    public getFXManager(): FXManager { return this.fxManager; }
    public getSoundManager(): SoundManager { return this.soundManager; }
    public getDayNightCycle(): DayNightCycle { return this.dayNightCycle; }
    public getPlayer(): PlayerTank { return this.player; }

    public addCoins(amount: number): void {
        this.coins.value += amount;
        // Don't save to bank immediately. Only on game over/save.
        // this.saveManager.addCoins(amount); 
        this.fxManager.createFloatingText(this.player.x, this.player.y - 40, `+${amount} G`, 0xFFFF00);
    }

    public spawnEnemyForce(): void {
        const enemy = new EnemyTank(this.dayNightCycle.currentDay, EnemyType.STANDARD);

        // Random edge spawn
        const side = Math.floor(Math.random() * 4);
        switch (side) {
            case 0: enemy.x = Math.random() * GAME_CONFIG.CANVAS_WIDTH; enemy.y = -30; break;
            case 1: enemy.x = GAME_CONFIG.CANVAS_WIDTH + 30; enemy.y = Math.random() * GAME_CONFIG.CANVAS_HEIGHT; break;
            case 2: enemy.x = Math.random() * GAME_CONFIG.CANVAS_WIDTH; enemy.y = GAME_CONFIG.CANVAS_HEIGHT + 30; break;
            case 3: enemy.x = -30; enemy.y = Math.random() * GAME_CONFIG.CANVAS_HEIGHT; break;
        }

        this.enemies.push(enemy);
        this.gameContainer.addChild(enemy);
    }
}
