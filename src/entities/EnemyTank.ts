import { Container, Graphics } from 'pixi.js';
import { GAME_CONFIG } from '../utils/constants';

export class EnemyTank extends Container {
    public hp: number;
    public maxHp: number;
    public attack: number;
    public speed: number;
    public isBoss: boolean;

    private body: Graphics;
    private turret: Graphics;
    private barrel: Graphics;
    private hpBar: Graphics;
    private hpBarBg: Graphics;

    public direction: number = 0;
    public lastShootTime: number = 0;
    public shootCooldown: number = 1500;

    private targetX: number = 0;
    private targetY: number = 0;
    private wanderTimer: number = 0;

    constructor(day: number, isBoss: boolean = false) {
        super();

        this.isBoss = isBoss;

        if (isBoss) {
            // 100일 보스 스탯
            this.maxHp = 500 + (day * 5);
            this.hp = this.maxHp;
            this.attack = 30;
            this.speed = 2;
            this.shootCooldown = 800;
        } else {
            // 일반 적 (날이 갈수록 강해짐)
            const scaleFactor = 1 + (day * 0.02);
            this.maxHp = Math.floor(30 * scaleFactor);
            this.hp = this.maxHp;
            this.attack = Math.floor(5 * scaleFactor);
            this.speed = 1.5 + Math.random() * 1.5;
            this.shootCooldown = 1500 - Math.min(day * 5, 500);
        }

        this.body = new Graphics();
        this.turret = new Graphics();
        this.barrel = new Graphics();
        this.hpBarBg = new Graphics();
        this.hpBar = new Graphics();

        this.draw();

        this.addChild(this.body);
        this.addChild(this.turret);
        this.addChild(this.barrel);
        this.addChild(this.hpBarBg);
        this.addChild(this.hpBar);

        this.setRandomTarget();
    }

    private draw(): void {
        const size = this.isBoss ? 1.5 : 1;
        const color = this.isBoss ? 0x8b0000 : 0xc53030;
        const trackColor = this.isBoss ? 0x4a0000 : 0x742a2a;

        // Enemy body
        this.body.clear();
        this.body.roundRect(-20 * size, -16 * size, 40 * size, 32 * size, 6);
        this.body.fill({ color: color });
        this.body.stroke({ width: 2, color: 0x000000 });

        // Tracks
        this.body.rect(-23 * size, -18 * size, 5 * size, 36 * size);
        this.body.fill({ color: trackColor });
        this.body.rect(18 * size, -18 * size, 5 * size, 36 * size);
        this.body.fill({ color: trackColor });

        // Evil eye decoration for boss
        if (this.isBoss) {
            this.body.circle(0, 0, 8);
            this.body.fill({ color: 0xff0000 });
            this.body.circle(0, 0, 4);
            this.body.fill({ color: 0x000000 });
        }

        // Turret
        this.turret.clear();
        this.turret.circle(0, 0, 12 * size);
        this.turret.fill({ color: this.isBoss ? 0x660000 : 0x9b2c2c });

        // Barrel
        this.barrel.clear();
        this.barrel.rect(0, -3 * size, 28 * size, 6 * size);
        this.barrel.fill({ color: 0x2d3748 });

        // HP bar
        const barWidth = 40 * size;
        this.hpBarBg.clear();
        this.hpBarBg.rect(-barWidth / 2, -30 * size, barWidth, 5);
        this.hpBarBg.fill({ color: 0x1a1a2e, alpha: 0.8 });

        this.updateHpBar();
    }

    private updateHpBar(): void {
        const size = this.isBoss ? 1.5 : 1;
        const barWidth = 40 * size;
        const hpPercent = Math.max(0, this.hp / this.maxHp);

        this.hpBar.clear();
        this.hpBar.rect(-barWidth / 2, -30 * size, barWidth * hpPercent, 5);
        this.hpBar.fill({ color: this.isBoss ? 0xff4444 : 0xe53e3e });
    }

    private setRandomTarget(): void {
        const padding = 100;
        this.targetX = padding + Math.random() * (GAME_CONFIG.CANVAS_WIDTH - padding * 2);
        this.targetY = padding + Math.random() * (GAME_CONFIG.CANVAS_HEIGHT - padding * 2);
        this.wanderTimer = 2000 + Math.random() * 3000;
    }

    public update(deltaTime: number, playerX: number, playerY: number, isPlayerHidden: boolean): void {
        const speed = this.speed * deltaTime;
        const now = Date.now();

        // Check distance to player
        const dx = playerX - this.x;
        const dy = playerY - this.y;
        const distToPlayer = Math.sqrt(dx * dx + dy * dy);

        // AI Behavior Logic
        let targetX = playerX;
        let targetY = playerY;
        let shouldChase = true;

        // If player is hidden relative to this enemy
        if (isPlayerHidden) {
            // Bosses have better detection (200 radius), normal enemies (100)
            const detectionRange = this.isBoss ? 200 : 100;

            if (distToPlayer > detectionRange) {
                // Can't see player, wander randomly
                shouldChase = false;
            }
        }

        if (shouldChase) {
            // Chasing behavior
            this.direction = Math.atan2(dy, dx);

            if (distToPlayer > 200) {
                // Move towards player
                this.x += Math.cos(this.direction) * speed;
                this.y += Math.sin(this.direction) * speed;
            } else if (distToPlayer < 150) {
                // Back away
                this.x -= Math.cos(this.direction) * speed * 0.5;
                this.y -= Math.sin(this.direction) * speed * 0.5;
            } else {
                // Strafe
                this.wanderTimer -= deltaTime * 16.67;
                if (this.wanderTimer <= 0) {
                    this.setRandomTarget();
                    // Keep facing player but move randomly
                }
                const strafeAngle = this.direction + Math.PI / 2 * (Math.random() > 0.5 ? 1 : -1);
                this.x += Math.cos(strafeAngle) * speed * 0.3;
                this.y += Math.sin(strafeAngle) * speed * 0.3;
            }
        } else {
            // Wandering behavior (Player hidden)
            this.wanderTimer -= deltaTime * 16.67;
            if (this.wanderTimer <= 0) {
                this.setRandomTarget();
            }

            const wanderDx = this.targetX - this.x;
            const wanderDy = this.targetY - this.y;
            const distToTarget = Math.sqrt(wanderDx * wanderDx + wanderDy * wanderDy);

            if (distToTarget < 10) {
                this.setRandomTarget();
            } else {
                this.direction = Math.atan2(wanderDy, wanderDx);
                this.x += Math.cos(this.direction) * speed * 0.5; // Walk slower when wandering
                this.y += Math.sin(this.direction) * speed * 0.5;
            }
        }

        // Update turret rotation
        // If chasing, look at player. If wandering, look forward.
        this.barrel.rotation = this.direction;

        // Keep in bounds
        const padding = 50;
        this.x = Math.max(padding, Math.min(GAME_CONFIG.CANVAS_WIDTH - padding, this.x));
        this.y = Math.max(padding, Math.min(GAME_CONFIG.CANVAS_HEIGHT - padding, this.y));
    }

    public canShoot(isPlayerHidden: boolean, distToPlayer: number): boolean {
        const now = Date.now();

        // Don't shoot if target is hidden and far away
        if (isPlayerHidden) {
            const detectionRange = this.isBoss ? 200 : 100;
            if (distToPlayer > detectionRange) return false;
        }

        if (now - this.lastShootTime >= this.shootCooldown) {
            this.lastShootTime = now;
            return true;
        }
        return false;
    }

    // Returns array of bullets to spawn
    public getShootConfigs(targetX: number, targetY: number): { x: number, y: number, direction: number, damage: number, speed: number, color?: number }[] {
        const dx = targetX - this.x;
        const dy = targetY - this.y;
        const baseAngle = Math.atan2(dy, dx);
        const configs = [];

        if (this.isBoss) {
            // Boss Patterns based on random chance
            const pattern = Math.random();

            if (pattern < 0.4) {
                // Pattern A: Spread Shot (3 bullets)
                for (let i = -1; i <= 1; i++) {
                    configs.push({
                        x: this.x + Math.cos(baseAngle) * 30,
                        y: this.y + Math.sin(baseAngle) * 30,
                        direction: baseAngle + (i * 0.3), // 17 degree spread
                        damage: this.attack,
                        speed: 5,
                        color: 0xff0000
                    });
                }
            } else if (pattern < 0.7) {
                // Pattern B: Fast Shot (1 fast high damage)
                configs.push({
                    x: this.x + Math.cos(baseAngle) * 30,
                    y: this.y + Math.sin(baseAngle) * 30,
                    direction: baseAngle,
                    damage: this.attack * 1.5,
                    speed: 8, // Very fast
                    color: 0xff00ff // Purple
                });
            } else {
                // Pattern C: 360 Burst (8 directions)
                for (let i = 0; i < 8; i++) {
                    const angle = baseAngle + (i * (Math.PI / 4));
                    configs.push({
                        x: this.x,
                        y: this.y,
                        direction: angle,
                        damage: this.attack * 0.8,
                        speed: 4,
                        color: 0xffff00 // Yellow
                    });
                }
            }
        } else {
            // Normal Enemy: Single Shot
            configs.push({
                x: this.x + Math.cos(baseAngle) * 30,
                y: this.y + Math.sin(baseAngle) * 30,
                direction: baseAngle,
                damage: this.attack,
                speed: 4,
                color: 0xff3333
            });
        }

        return configs;
    }

    public takeDamage(damage: number): boolean {
        this.hp -= damage;
        this.updateHpBar();

        // Flash effect
        this.alpha = 0.6;
        setTimeout(() => {
            this.alpha = 1;
        }, 100);

        return this.hp <= 0;
    }
}
