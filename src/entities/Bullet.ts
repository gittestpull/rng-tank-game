import { Container, Graphics } from 'pixi.js';
import { GAME_CONFIG } from '../utils/constants';

export class Bullet extends Container {
    public speed: number;
    public damage: number;
    public direction: number;
    public isPlayerBullet: boolean;
    public hasNightVision: boolean = false;
    public customColor: number | null = null; // New property for custom color

    private graphics: Graphics;
    private trail: Graphics;

    constructor(
        x: number,
        y: number,
        direction: number,
        damage: number,
        isPlayerBullet: boolean = true,
        hasNightVision: boolean = false,
        customColor: number | null = null // New parameter
    ) {
        super();

        this.x = x;
        this.y = y;
        this.direction = direction;
        this.damage = damage;
        this.isPlayerBullet = isPlayerBullet;
        this.hasNightVision = hasNightVision;
        this.customColor = customColor;
        this.speed = GAME_CONFIG.BULLET_SPEED;

        this.trail = new Graphics();
        this.graphics = new Graphics();

        this.draw();

        this.addChild(this.trail);
        this.addChild(this.graphics);

        this.rotation = direction;
    }

    private draw(): void {
        let color: number;
        let glowColor: number;
        let glowAlpha: number;

        if (this.customColor !== null) {
            color = this.customColor;
            glowColor = color; // Simple glow for custom colors
            glowAlpha = 0.5;
        } else if (this.isPlayerBullet) {
            // Player bullets: green if night vision, dark otherwise
            if (this.hasNightVision) {
                color = 0x00ff00;      // Bright green
                glowColor = 0x00ff88;  // Greenish glow
                glowAlpha = 0.6;
            } else {
                color = 0x1a1a1a;      // Dark gray
                glowColor = 0x333333;
                glowAlpha = 0.3;
            }
        } else {
            // Enemy bullets: always red (danger indicator)
            color = 0xff3333;          // Bright red
            glowColor = 0xff0000;      // Red glow
            glowAlpha = 0.5;
        }

        // Bullet trail
        this.trail.clear();
        this.trail.moveTo(-15, 0);
        this.trail.lineTo(0, 0);
        this.trail.stroke({ width: 4, color: glowColor, alpha: glowAlpha * 0.5 });

        // Main bullet
        this.graphics.clear();
        this.graphics.circle(0, 0, 5);
        this.graphics.fill({ color: color });

        // Glow effect (stronger for night vision)
        this.graphics.circle(0, 0, 8);
        this.graphics.fill({ color: glowColor, alpha: glowAlpha });

        // Extra glow ring for night vision
        if (this.hasNightVision && this.isPlayerBullet) {
            this.graphics.circle(0, 0, 12);
            this.graphics.fill({ color: 0x00ff00, alpha: 0.2 });
        }
    }

    public update(deltaTime: number): boolean {
        // Move bullet
        this.x += Math.cos(this.direction) * this.speed * deltaTime;
        this.y += Math.sin(this.direction) * this.speed * deltaTime;

        // Check if out of bounds
        const padding = 50;
        return (
            this.x < -padding ||
            this.x > GAME_CONFIG.CANVAS_WIDTH + padding ||
            this.y < -padding ||
            this.y > GAME_CONFIG.CANVAS_HEIGHT + padding
        );
    }

    public getRadius(): number {
        return 5;
    }

    public reset(x: number, y: number, direction: number, damage: number, isPlayerBullet: boolean, hasNightVision: boolean, customColor: number | null): void {
        this.x = x;
        this.y = y;
        this.direction = direction;
        this.rotation = direction; // Don't forget visual rotation
        this.damage = damage;
        this.isPlayerBullet = isPlayerBullet;
        this.hasNightVision = hasNightVision;
        this.customColor = customColor;
        this.speed = GAME_CONFIG.BULLET_SPEED;

        // Redraw to apply potential color changes
        this.draw();
    }
}

