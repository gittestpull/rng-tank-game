import { Container, Graphics, Text, TextStyle } from 'pixi.js';
import type { TankData } from '../data/tanks';
import { getTankById, TANKS } from '../data/tanks';
import { GAME_CONFIG, GRADE_COLORS } from '../utils/constants';

export class Tank extends Container {
    public tankData: TankData;
    public currentHp: number;
    public maxHp: number;
    public attack: number;
    public speed: number;

    public bonusHp: number = 0;
    public bonusAttack: number = 0;
    public bonusSpeed: number = 0;

    protected body: Graphics;
    protected turret: Graphics;
    protected barrel: Graphics;
    protected hpBar: Graphics;
    protected hpBarBg: Graphics;

    public direction: number = 0; // radians
    public isInvincible: boolean = false;
    public isInvisible: boolean = false;

    constructor(tankId: string = 'basic') {
        super();

        const tankData = getTankById(tankId) || TANKS[0];
        this.tankData = tankData;

        this.maxHp = tankData.hp;
        this.currentHp = this.maxHp;
        this.attack = tankData.attack;
        this.speed = tankData.speed;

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
    }

    protected draw(): void {
        const color = this.tankData.color;
        const gradeColor = GRADE_COLORS[this.tankData.grade];

        // Tank body (rounded rectangle)
        this.body.clear();
        this.body.roundRect(-25, -20, 50, 40, 8);
        this.body.fill({ color: color });
        this.body.stroke({ width: 3, color: gradeColor });

        // Tracks
        this.body.rect(-28, -22, 6, 44);
        this.body.fill({ color: 0x2d3748 });
        this.body.rect(22, -22, 6, 44);
        this.body.fill({ color: 0x2d3748 });

        // Turret (circle)
        this.turret.clear();
        this.turret.circle(0, 0, 15);
        this.turret.fill({ color: color });
        this.turret.stroke({ width: 2, color: gradeColor });

        // Barrel
        this.barrel.clear();
        this.barrel.rect(0, -4, 35, 8);
        this.barrel.fill({ color: 0x4a5568 });
        this.barrel.stroke({ width: 1, color: 0x2d3748 });

        // HP bar background
        this.hpBarBg.clear();
        this.hpBarBg.rect(-25, -35, 50, 6);
        this.hpBarBg.fill({ color: 0x1a1a2e, alpha: 0.8 });

        this.updateHpBar();
    }

    public updateHpBar(): void {
        const totalMaxHp = this.maxHp + this.bonusHp;
        const hpPercent = Math.max(0, this.currentHp / totalMaxHp);

        this.hpBar.clear();
        this.hpBar.rect(-25, -35, 50 * hpPercent, 6);

        // Color based on HP percentage
        let hpColor = 0x48bb78; // Green
        if (hpPercent < 0.3) {
            hpColor = 0xe53e3e; // Red
        } else if (hpPercent < 0.6) {
            hpColor = 0xed8936; // Orange
        }

        this.hpBar.fill({ color: hpColor });
    }

    public rotate(targetX: number, targetY: number): void {
        const dx = targetX - this.x;
        const dy = targetY - this.y;
        this.direction = Math.atan2(dy, dx);
        this.barrel.rotation = this.direction;
    }

    public takeDamage(damage: number): boolean {
        if (this.isInvincible || this.isInvisible) return false;

        this.currentHp -= damage;
        this.updateHpBar();

        // Flash effect
        this.alpha = 0.5;
        setTimeout(() => {
            this.alpha = this.isInvisible ? 0.3 : 1;
        }, 100);

        return this.currentHp <= 0;
    }

    public heal(amount: number): void {
        const totalMaxHp = this.maxHp + this.bonusHp;
        this.currentHp = Math.min(this.currentHp + amount, totalMaxHp);
        this.updateHpBar();
    }

    public healPercent(percent: number): void {
        const totalMaxHp = this.maxHp + this.bonusHp;
        const amount = totalMaxHp * (percent / 100);
        this.heal(amount);
    }

    public getTotalAttack(): number {
        return this.attack + this.bonusAttack;
    }

    public getTotalSpeed(): number {
        return this.speed + this.bonusSpeed;
    }

    public getTotalMaxHp(): number {
        return this.maxHp + this.bonusHp;
    }

    public addBonusHp(value: number): void {
        this.bonusHp += value;
        this.currentHp += value; // Also increase current HP
        this.updateHpBar();
    }

    public addBonusAttack(value: number): void {
        this.bonusAttack += value;
    }

    public addBonusSpeed(value: number): void {
        this.bonusSpeed += value;
    }

    public changeTank(tankId: string): void {
        const tankData = getTankById(tankId);
        if (!tankData) return;

        this.tankData = tankData;
        this.maxHp = tankData.hp;
        this.currentHp = this.maxHp + this.bonusHp;
        this.attack = tankData.attack;
        this.speed = tankData.speed;

        this.draw();
    }
}
