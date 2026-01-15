import { Application, Container, Graphics } from 'pixi.js';
import { GAME_CONFIG, GameState, TimeOfDay } from './utils/constants';
import { PlayerTank } from './entities/PlayerTank';
import { EnemyTank } from './entities/EnemyTank';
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
import { getTankById } from './data/tanks';
import { getItemById } from './data/items';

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

    // UI
    private hud: HUD;
    private shopUI: ShopUI | null = null;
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

    constructor(app: Application) {
        this.app = app;

        // Initialize containers
        this.gameContainer = new Container();
        this.uiContainer = new Container();
        this.terrainContainer = new Container();

        this.app.stage.addChild(this.gameContainer);
        this.app.stage.addChild(this.uiContainer);

        // Initialize terrain system
        this.terrainSystem = new TerrainSystem();
        this.gameContainer.addChild(this.terrainSystem.getGraphics());

        // Initialize FX Manager (add to game container so it's below UI but above terrain/background)
        this.fxManager = new FXManager(this.gameContainer);
        this.fxManager.setGameContainer(this.gameContainer);

        // Initialize Sound Manager
        this.soundManager = SoundManager.getInstance();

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

        // Setup input
        this.setupInput();

        // Show title screen
        this.showTitleScreen();

        // Start game loop
        this.app.ticker.add((time) => this.update(time.deltaTime));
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
        const isDaytime = this.dayNightCycle.isDaytime();

        // Draw terrain with day/night colors
        this.terrainSystem.draw(isDaytime);

        // Clear any additional background effects
        this.background.clear();
    }

    private showTitleScreen(): void {
        this.gameState = GameState.TITLE;
        this.titleScreen = new TitleScreen(() => this.startGame());
        this.uiContainer.addChild(this.titleScreen);
    }

    private startGame(): void {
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
        this.dayNightCycle.reset();
    }

    private update(deltaTime: number): void {
        if ((this.gameState !== GameState.PLAYING && this.gameState !== GameState.BOSS_BATTLE) || this.isPaused) {
            return;
        }

        const deltaMs = deltaTime * (1000 / 60);

        // Update systems
        this.dayNightCycle.update(deltaMs);
        this.updateBackground();
        this.fxManager.update(deltaTime);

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
        const bullet = new Bullet(
            this.player.x + Math.cos(this.player.direction) * 35,
            this.player.y + Math.sin(this.player.direction) * 35,
            this.player.direction,
            this.player.getTotalAttack(),
            true,
            this.player.hasNightVision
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
            const boss = new EnemyTank(this.dayNightCycle.currentDay, true);
            boss.x = GAME_CONFIG.CANVAS_WIDTH / 2;
            boss.y = 100;
            this.enemies.push(boss);
            this.gameContainer.addChild(boss);
            this.bossSpawned = true;
            this.gameState = GameState.BOSS_BATTLE;
            return;
        }

        // Determine spawn interval and max enemies based on time of day
        const spawnInterval = isDaytime
            ? GAME_CONFIG.DAY_ENEMY_SPAWN_INTERVAL_MS
            : GAME_CONFIG.ENEMY_SPAWN_INTERVAL_MS;
        const maxEnemies = isDaytime
            ? GAME_CONFIG.DAY_MAX_ENEMIES
            : GAME_CONFIG.MAX_ENEMIES;

        // Regular enemy spawning (slower during day, faster at night)
        if (now - this.lastEnemySpawn >= spawnInterval &&
            this.enemies.length < maxEnemies &&
            !this.dayNightCycle.isBossDay()) {

            this.lastEnemySpawn = now;

            const enemy = new EnemyTank(this.dayNightCycle.currentDay);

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
                    const bullet = new Bullet(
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
                bullet.destroy();
                return false;
            }
            return true;
        });

        // Enemy bullets
        this.enemyBullets = this.enemyBullets.filter(bullet => {
            const outOfBounds = bullet.update(deltaTime);
            if (outOfBounds) {
                this.gameContainer.removeChild(bullet);
                bullet.destroy();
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
                    bullet.destroy();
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

                // FX
                this.fxManager.createParticle(bullet.x, bullet.y, 0xFF0000, 0, 0, 200); // Hit spark
                this.soundManager.playSFX('hit');
                this.fxManager.shakeScreen(5, 200);
                this.fxManager.createFloatingText(this.player.x, this.player.y - 30, `-${bullet.damage}`, 0xFF0000);

                this.gameContainer.removeChild(bullet);
                bullet.destroy();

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
                    bullet.destroy();
                    return false;
                }
            }

            return true;
        });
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
                        // Heal potions
                        this.player.healPercent(item.value);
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
        const menu = new PauseMenu(() => this.togglePause());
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
}
