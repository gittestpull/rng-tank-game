import { Container, Graphics } from 'pixi.js';
import { GAME_CONFIG } from '../utils/constants';

export enum EnemyType {
    STANDARD = 'standard',
    SCOUT = 'scout',
    HEAVY = 'heavy',
    SNIPER = 'sniper',
    KAMIKAZE = 'kamikaze',
    BOSS = 'boss'
}

export class EnemyTank extends Container {
    public hp: number;
    public maxHp: number;
    public attack: number;
    public speed: number;
    public type: EnemyType;

    private body: Graphics;
    private turret: Graphics;
    private barrel: Graphics;
    private hpBar: Graphics;
    private hpBarBg: Graphics;

    // For Sniper
    private laserSight: Graphics | null = null;

    public direction: number = 0;
    public lastShootTime: number = 0;
    public shootCooldown: number = 1500;

    private targetX: number = 0;
    private targetY: number = 0;
    private wanderTimer: number = 0;

    constructor(day: number, type: EnemyType = EnemyType.STANDARD) {
        super();
        this.type = type;

        const scaleFactor = 1 + (day * 0.05); // General scaling

        // Base Stats Configuration
        switch (type) {
            case EnemyType.SCOUT: // Fast, weak, rapid fire
                this.maxHp = Math.floor(15 * scaleFactor);
                this.attack = Math.floor(3 * scaleFactor);
                this.speed = 3.0 + Math.random();
                this.shootCooldown = 800;
                break;
            case EnemyType.HEAVY: // Slow, tanky, hard hitting
                this.maxHp = Math.floor(80 * scaleFactor);
                this.attack = Math.floor(10 * scaleFactor);
                this.speed = 0.6;
                this.shootCooldown = 2500;
                break;
            case EnemyType.SNIPER: // Static/Slow, high damage, long range
                this.maxHp = Math.floor(25 * scaleFactor);
                this.attack = Math.floor(20 * scaleFactor);
                this.speed = 0.5;
                this.shootCooldown = 3000;
                break;
            case EnemyType.KAMIKAZE: // Fast, explodes, no gun
                this.maxHp = Math.floor(20 * scaleFactor);
                this.attack = Math.floor(30 * scaleFactor); // Explosion damage
                this.speed = 3.5;
                this.shootCooldown = Infinity; // Cannot shoot
                break;
            case EnemyType.BOSS: // Huge stats
                this.maxHp = 400 + (day * 8);
                this.attack = 30;
                this.speed = 1.5;
                this.shootCooldown = 1000;
                break;
            case EnemyType.STANDARD:
            default:
                this.maxHp = Math.floor(30 * scaleFactor);
                this.attack = Math.floor(5 * scaleFactor);
                this.speed = 1.5 + Math.random();
                this.shootCooldown = 1500;
                break;
        }

        this.hp = this.maxHp;

        this.body = new Graphics();
        this.turret = new Graphics();
        this.barrel = new Graphics();
        this.hpBarBg = new Graphics();
        this.hpBar = new Graphics();

        if (this.type === EnemyType.SNIPER) {
            this.laserSight = new Graphics();
            this.addChild(this.laserSight); // Add behind tank or logic handles render order? Add to tank 
            // Actually laser should be drawn from barrel.
            // Let's draw it in update.
            this.laserSight.alpha = 0;
            this.addChild(this.laserSight);
        }

        this.draw();

        this.addChild(this.body);
        if (this.type !== EnemyType.KAMIKAZE) {
            this.addChild(this.barrel); // Kamikaze has no barrel
            this.addChild(this.turret);
        }

        this.addChild(this.hpBarBg);
        this.addChild(this.hpBar);

        this.setRandomTarget();
    }

    private draw(): void {
        const size = this.type === EnemyType.BOSS ? 2.0 : (this.type === EnemyType.HEAVY ? 1.3 : (this.type === EnemyType.SCOUT ? 0.8 : 1.0));

        let color = 0xc53030; // Red (Standard)
        let trackColor = 0x742a2a;

        switch (this.type) {
            case EnemyType.SCOUT: color = 0xffa500; break; // Orange
            case EnemyType.HEAVY: color = 0x2d3748; break; // Dark Blue/Grey
            case EnemyType.SNIPER: color = 0x006400; break; // Dark Green
            case EnemyType.KAMIKAZE: color = 0x000000; break; // Black (Bomb)
            case EnemyType.BOSS: color = 0x8b0000; break; // Dark Red
        }

        // Enemy body
        this.body.clear();
        this.body.roundRect(-20 * size, -16 * size, 40 * size, 32 * size, 6);
        this.body.fill({ color: color });
        this.body.stroke({ width: 2, color: 0xffffff });

        // Tracks
        this.body.rect(-23 * size, -18 * size, 5 * size, 36 * size);
        this.body.fill({ color: trackColor });
        this.body.rect(18 * size, -18 * size, 5 * size, 36 * size);
        this.body.fill({ color: trackColor });

        // Decorations
        if (this.type === EnemyType.KAMIKAZE) {
            // Bomb icon or flashing light?
            this.body.circle(0, 0, 8 * size);
            this.body.fill({ color: 0xff0000 }); // Red core
        } else {
            // Turret
            this.turret.clear();
            this.turret.circle(0, 0, 12 * size);
            this.turret.fill({ color: this.type === EnemyType.BOSS ? 0x660000 : 0x9b2c2c });

            // Barrel
            this.barrel.clear();
            const barrelLen = this.type === EnemyType.SNIPER ? 45 : 28;
            const barrelW = this.type === EnemyType.HEAVY ? 10 : 6;
            this.barrel.rect(0, -barrelW / 2 * size, barrelLen * size, barrelW * size);
            this.barrel.fill({ color: 0x2d3748 });
        }

        // HP bar configuration
        const barWidth = 40 * size;
        this.hpBarBg.clear();
        this.hpBarBg.rect(-barWidth / 2, -30 * size, barWidth, 5);
        this.hpBarBg.fill({ color: 0x1a1a2e, alpha: 0.8 });

        this.updateHpBar();
    }

    public get isBoss(): boolean {
        return this.type === EnemyType.BOSS;
    }

    public updateHpBar(): void {
        const size = this.type === EnemyType.BOSS ? 2.0 : 1.0;
        const barWidth = 40 * size;
        const hpPercent = Math.max(0, this.hp / this.maxHp);

        this.hpBar.clear();
        this.hpBar.rect(-barWidth / 2, -30 * size, barWidth * hpPercent, 5);
        this.hpBar.fill({ color: 0xe53e3e });
    }

    private setRandomTarget(): void {
        const padding = 100;
        this.targetX = padding + Math.random() * (GAME_CONFIG.CANVAS_WIDTH - padding * 2);
        this.targetY = padding + Math.random() * (GAME_CONFIG.CANVAS_HEIGHT - padding * 2);
        this.wanderTimer = 2000 + Math.random() * 3000;
    }

    public update(deltaTime: number, playerX: number, playerY: number, isPlayerHidden: boolean): void {
        const speed = this.speed * deltaTime;

        // Calculate Distance
        const dx = playerX - this.x;
        const dy = playerY - this.y;
        const distToPlayer = Math.sqrt(dx * dx + dy * dy);

        // AI Logic
        let shouldChase = true;
        let detectionRange = 150; // Default

        switch (this.type) {
            case EnemyType.SCOUT: detectionRange = 250; break;
            case EnemyType.SNIPER: detectionRange = 400; break;
            case EnemyType.BOSS: detectionRange = 9999; break; // Always knows
            case EnemyType.KAMIKAZE: detectionRange = 300; break;
        }

        if (isPlayerHidden && distToPlayer > detectionRange) {
            shouldChase = false;
        }

        // Behavior Override
        if (this.type === EnemyType.KAMIKAZE) {
            // Kamikaze always rushes if detected
            if (shouldChase) {
                this.direction = Math.atan2(dy, dx);
                this.x += Math.cos(this.direction) * speed;
                this.y += Math.sin(this.direction) * speed;
            }
        } else if (this.type === EnemyType.SNIPER) {
            // Sniper tries to keep distance
            if (shouldChase) {
                this.direction = Math.atan2(dy, dx);
                if (distToPlayer < 300) {
                    // Retreat
                    this.x -= Math.cos(this.direction) * speed;
                    this.y -= Math.sin(this.direction) * speed;
                } else if (distToPlayer > 500) {
                    // Advance slowly
                    this.x += Math.cos(this.direction) * speed;
                    this.y += Math.sin(this.direction) * speed;
                }
                // Update Laser Sight
                if (this.laserSight) {
                    this.laserSight.clear();
                    this.laserSight.moveTo(0, 0);
                    // Draw line towards player
                    this.laserSight.lineTo(distToPlayer, 0); // Local coordinates, rotated by container
                    this.laserSight.stroke({ width: 1, color: 0xff0000, alpha: 0.5 });
                    this.laserSight.rotation = this.direction; // Wait, barrel is rotated.
                    // Actually, if we add laserSight to container, we need to rotate it matching logic or attach to barrel?
                    // Let's simplest: draw from 0,0 to rotated point.
                    // Or since we set barrel.rotation = this.direction
                    // We can rotate laserSight too.
                    this.laserSight.rotation = this.direction;
                    this.laserSight.alpha = (Date.now() % 500 < 250) ? 0.3 : 0.6; // Flicker
                }
            } else {
                if (this.laserSight) this.laserSight.clear();
            }
        } else {
            // Standard / Heavy / Scout / Boss Logic
            if (shouldChase) {
                this.direction = Math.atan2(dy, dx);
                const optimalRange = (this.type === EnemyType.SCOUT) ? 100 : 200;

                if (distToPlayer > optimalRange) {
                    this.x += Math.cos(this.direction) * speed;
                    this.y += Math.sin(this.direction) * speed;
                } else if (distToPlayer < (optimalRange - 50)) {
                    this.x -= Math.cos(this.direction) * speed * 0.5;
                    this.y -= Math.sin(this.direction) * speed * 0.5;
                } else {
                    // Strafe
                    this.wanderTimer -= deltaTime * 16.67;
                    if (this.wanderTimer <= 0) {
                        this.setRandomTarget();
                    }
                    const strafeAngle = this.direction + Math.PI / 2 * (Math.random() > 0.5 ? 1 : -1);
                    this.x += Math.cos(strafeAngle) * speed * 0.3;
                    this.y += Math.sin(strafeAngle) * speed * 0.3;
                }
            } else {
                // Wandering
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
                    this.x += Math.cos(this.direction) * speed * 0.5;
                    this.y += Math.sin(this.direction) * speed * 0.5;
                }
            }
        }

        // Barrel Rotation (Always face player if chasing, else face movement)
        if (this.type !== EnemyType.KAMIKAZE) {
            this.barrel.rotation = this.direction;
        }

        // Bounds check
        const padding = 50;
        this.x = Math.max(padding, Math.min(GAME_CONFIG.CANVAS_WIDTH - padding, this.x));
        this.y = Math.max(padding, Math.min(GAME_CONFIG.CANVAS_HEIGHT - padding, this.y));
    }

    public canShoot(isPlayerHidden: boolean, distToPlayer: number): boolean {
        if (this.type === EnemyType.KAMIKAZE) return false; // Never shoots

        const now = Date.now();
        if (isPlayerHidden) {
            const range = (this.type === EnemyType.SNIPER) ? 400 : 150;
            if (distToPlayer > range) return false;
        }

        if (now - this.lastShootTime >= this.shootCooldown) {
            this.lastShootTime = now;
            return true;
        }
        return false;
    }

    public getShootConfigs(targetX: number, targetY: number): { x: number, y: number, direction: number, damage: number, speed: number, color?: number }[] {
        const dx = targetX - this.x;
        const dy = targetY - this.y;
        const baseAngle = Math.atan2(dy, dx);
        const configs = [];

        // Type specific firing patterns
        if (this.type === EnemyType.BOSS) {
            // Boss Patterns (Keep existing logic or enhance)
            const pattern = Math.random();
            if (pattern < 0.4) { // Spread
                for (let i = -1; i <= 1; i++) {
                    configs.push({
                        x: this.x + Math.cos(baseAngle) * 30,
                        y: this.y + Math.sin(baseAngle) * 30,
                        direction: baseAngle + (i * 0.3),
                        damage: this.attack,
                        speed: 5, color: 0xff0000
                    });
                }
            } else { // Rapid Burst
                configs.push({
                    x: this.x + Math.cos(baseAngle) * 30,
                    y: this.y + Math.sin(baseAngle) * 30,
                    direction: baseAngle,
                    damage: this.attack,
                    speed: 6, color: 0xff00ff
                });
            }
        } else if (this.type === EnemyType.HEAVY) {
            // Heavy: Slow, big bullet, high damage
            configs.push({
                x: this.x + Math.cos(baseAngle) * 40,
                y: this.y + Math.sin(baseAngle) * 40,
                direction: baseAngle,
                damage: this.attack,
                speed: 3,
                color: 0x000000 // Black cannonball
            });
        } else if (this.type === EnemyType.SCOUT) {
            // Scout: Fast, low damage, inaccurate
            const spread = (Math.random() - 0.5) * 0.2;
            configs.push({
                x: this.x + Math.cos(baseAngle) * 20,
                y: this.y + Math.sin(baseAngle) * 20,
                direction: baseAngle + spread,
                damage: this.attack,
                speed: 6,
                color: 0xffa500
            });
        } else if (this.type === EnemyType.SNIPER) {
            // Sniper: Very fast, precise
            configs.push({
                x: this.x + Math.cos(baseAngle) * 50,
                y: this.y + Math.sin(baseAngle) * 50,
                direction: baseAngle,
                damage: this.attack,
                speed: 15, // Almost instant
                color: 0x00ff00 // Green laser
            });
        } else {
            // Standard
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
        this.alpha = 0.6;
        setTimeout(() => { this.alpha = 1; }, 100);
        return this.hp <= 0;
    }
}
