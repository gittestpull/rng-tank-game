import { Container, Graphics, Text, TextStyle, ColorMatrixFilter } from 'pixi.js';

interface Particle {
    sprite: Graphics;
    vx: number;
    vy: number;
    life: number;
    maxLife: number;
    color: number;
    size: number;
    fade: boolean;
}

interface FloatingText {
    text: Text;
    vx: number;
    vy: number;
    life: number;
    maxLife: number;
}

export class FXManager {
    private container: Container;
    private particles: Particle[] = [];
    private texts: FloatingText[] = [];

    // Screen shake
    private shakeDuration: number = 0;
    private shakeIntensity: number = 0;
    private gameContainer: Container | null = null;
    private baseContainerX: number = 0;
    private baseContainerY: number = 0;

    constructor(container: Container) {
        this.container = container;
    }

    public setGameContainer(container: Container): void {
        this.gameContainer = container;
        this.baseContainerX = container.x;
        this.baseContainerY = container.y;
    }

    public update(deltaTime: number): void {
        const deltaMs = deltaTime * (1000 / 60);

        // Update particles
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];

            p.life -= deltaMs;

            if (p.life <= 0) {
                this.container.removeChild(p.sprite);
                p.sprite.destroy();
                this.particles.splice(i, 1);
                continue;
            }

            p.sprite.x += p.vx * deltaTime;
            p.sprite.y += p.vy * deltaTime;

            if (p.fade) {
                p.sprite.alpha = p.life / p.maxLife;
            }
        }

        // Update floating texts
        for (let i = this.texts.length - 1; i >= 0; i--) {
            const t = this.texts[i];

            t.life -= deltaMs;

            if (t.life <= 0) {
                this.container.removeChild(t.text);
                t.text.destroy();
                this.texts.splice(i, 1);
                continue;
            }

            t.text.x += t.vx * deltaTime;
            t.text.y += t.vy * deltaTime;
            t.text.alpha = t.life / t.maxLife;
        }

        // Update screen shake
        if (this.shakeDuration > 0 && this.gameContainer) {
            this.shakeDuration -= deltaMs;

            if (this.shakeDuration <= 0) {
                this.gameContainer.x = this.baseContainerX;
                this.gameContainer.y = this.baseContainerY;
            } else {
                const offsetX = (Math.random() - 0.5) * 2 * this.shakeIntensity;
                const offsetY = (Math.random() - 0.5) * 2 * this.shakeIntensity;
                this.gameContainer.x = this.baseContainerX + offsetX;
                this.gameContainer.y = this.baseContainerY + offsetY;
            }
        }
    }

    public createExplosion(x: number, y: number, color: number = 0xFF6600, count: number = 20): void {
        for (let i = 0; i < count; i++) {
            const g = new Graphics();
            const size = Math.random() * 5 + 2;
            g.rect(-size / 2, -size / 2, size, size);
            g.fill(color);
            g.x = x;
            g.y = y;

            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 3 + 1;

            this.container.addChild(g);

            this.particles.push({
                sprite: g,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: 500 + Math.random() * 300,
                maxLife: 800,
                color: color,
                size: size,
                fade: true
            });
        }
    }

    public createParticle(x: number, y: number, color: number, vx: number, vy: number, life: number): void {
        const g = new Graphics();
        const size = 3;
        g.rect(-size / 2, -size / 2, size, size);
        g.fill(color);
        g.x = x;
        g.y = y;

        this.container.addChild(g);

        this.particles.push({
            sprite: g,
            vx: vx,
            vy: vy,
            life: life,
            maxLife: life,
            color: color,
            size: size,
            fade: true
        });
    }

    public createFloatingText(x: number, y: number, text: string, color: number = 0xFFFFFF): void {
        const style = new TextStyle({
            fontFamily: 'Arial',
            fontSize: 16,
            fontWeight: 'bold',
            fill: color,
            stroke: { color: 0x000000, width: 3 },
        });

        const t = new Text({ text, style });
        t.x = x;
        t.y = y;
        t.anchor.set(0.5);

        this.container.addChild(t);

        this.texts.push({
            text: t,
            vx: (Math.random() - 0.5) * 1,
            vy: -1.5, // Move up
            life: 800,
            maxLife: 800
        });
    }

    public shakeScreen(intensity: number, duration: number): void {
        this.shakeIntensity = intensity;
        this.shakeDuration = duration;
    }

    public flashSprite(sprite: Container, duration: number = 100): void {
        const originalTint = (sprite as any).tint ?? 0xFFFFFF;
        // Check if it has tint property, otherwise maybe children?
        // Most PIXI containers don't have tint, but Graphics/Sprite do.
        // Our EnemyTank is a Container with children.
        // We should tint its children (body, turret, barrel) or overlay a white graphic.

        // Simpler approach: Set tint of children logic
        sprite.children.forEach((child: any) => {
            if (child.tint !== undefined) {
                child.originalTint = child.tint; // Store original
                child.tint = 0xFFFFFF; // Flash white (actually 0xFFFFFF is default, so this might not work if they are already colored)
                // To make it flash WHITE, usually we need a ColorMatrixFilter with brightness, or tint 0xFFFFFF if texture is white.
                // But we are using Graphics with fill color.
                // Graphics tint multiplies the color. 
                // If we want it to look white, we might need to add a filter.
                // Let's use ColorMatrixFilter for brightness boost.
            }
        });

        // Filter approach
        const filter = new ColorMatrixFilter();
        filter.brightness(3, false); // Boost brightness

        const existingFilters = sprite.filters || [];
        sprite.filters = [...existingFilters, filter];

        setTimeout(() => {
            const currentFilters = sprite.filters || [];
            sprite.filters = currentFilters.filter(f => f !== filter);
        }, duration);
    }
}
