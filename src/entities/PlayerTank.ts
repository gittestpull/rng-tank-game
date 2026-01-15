import { Tank } from './Tank';
import { GAME_CONFIG } from '../utils/constants';

interface KeyState {
    up: boolean;
    down: boolean;
    left: boolean;
    right: boolean;
}

export class PlayerTank extends Tank {
    // Tank data is inherited from Tank class
    public tankType: string;

    private keys: KeyState = {
        up: false,
        down: false,
        left: false,
        right: false,
    };

    // Joystick Input
    public joystickX: number = 0;
    public joystickY: number = 0;

    public lastShootTime: number = 0;
    public abilityActive: boolean = false;
    public abilityCooldown: number = 0;

    // Passive item flags
    public hasCollisionImmunity: boolean = false;
    public hasNightVision: boolean = false;
    public hasTerrainBoots: boolean = false;
    public hasBushCamo: boolean = false;

    // Terrain speed multiplier (set by Game based on current terrain)
    public terrainSpeedMultiplier: number = 1.0;

    // Global speed multiplier (events, items)
    public speedMultiplier: number = 1.0;

    constructor(tankId: string = 'basic') {
        super(tankId);
        this.tankType = tankId;
        this.setupControls();
    }

    private setupControls(): void {
        window.addEventListener('keydown', (e) => this.onKeyDown(e));
        window.addEventListener('keyup', (e) => this.onKeyUp(e));
    }

    private onKeyDown(e: KeyboardEvent): void {
        switch (e.code) {
            case 'KeyW':
            case 'ArrowUp':
                this.keys.up = true;
                break;
            case 'KeyS':
            case 'ArrowDown':
                this.keys.down = true;
                break;
            case 'KeyA':
            case 'ArrowLeft':
                this.keys.left = true;
                break;
            case 'KeyD':
            case 'ArrowRight':
                this.keys.right = true;
                break;
        }
    }

    private onKeyUp(e: KeyboardEvent): void {
        switch (e.code) {
            case 'KeyW':
            case 'ArrowUp':
                this.keys.up = false;
                break;
            case 'KeyS':
            case 'ArrowDown':
                this.keys.down = false;
                break;
            case 'KeyA':
            case 'ArrowLeft':
                this.keys.left = false;
                break;
            case 'KeyD':
            case 'ArrowRight':
                this.keys.right = false;
                break;
        }
    }

    public update(deltaTime: number): void {
        // Apply terrain speed multiplier (reduced if has terrain boots)
        let terrainMod = this.terrainSpeedMultiplier;
        if (this.hasTerrainBoots && terrainMod < 1.0) {
            // Reduce penalty by 50%
            terrainMod = 1.0 - (1.0 - terrainMod) * 0.5;
        }

        const speed = this.getTotalSpeed() * deltaTime * terrainMod;

        let dx = 0;
        let dy = 0;

        if (this.keys.up) dy -= 1;
        if (this.keys.down) dy += 1;
        if (this.keys.left) dx -= 1;
        if (this.keys.right) dx += 1;

        // Apply Joystick Input
        if (this.joystickX !== 0 || this.joystickY !== 0) {
            dx += this.joystickX;
            dy += this.joystickY;
        }

        // Normalize diagonal movement (only if keyboard or combined magnitude > 1)
        if (dx !== 0 && dy !== 0) {
            const len = Math.sqrt(dx * dx + dy * dy);
            dx /= len;
            dy /= len;
        }

        // Apply movement
        this.x += dx * speed;
        this.y += dy * speed;

        // Keep in bounds
        const padding = 30;
        this.x = Math.max(padding, Math.min(GAME_CONFIG.CANVAS_WIDTH - padding, this.x));
        this.y = Math.max(padding, Math.min(GAME_CONFIG.CANVAS_HEIGHT - padding, this.y));

        // Update ability cooldown
        if (this.abilityCooldown > 0) {
            this.abilityCooldown -= deltaTime * 16.67; // Convert to ms
        }
    }

    public canShoot(): boolean {
        const now = Date.now();
        if (now - this.lastShootTime >= GAME_CONFIG.SHOOT_COOLDOWN_MS) {
            this.lastShootTime = now;
            return true;
        }
        return false;
    }

    public useAbility(): boolean {
        if (this.abilityCooldown > 0 || !this.tankData.ability) return false;

        this.abilityActive = true;

        switch (this.tankData.ability) {
            case 'speed_boost':
                this.bonusSpeed += this.speed * 0.5;
                setTimeout(() => {
                    this.bonusSpeed -= this.speed * 0.5;
                    this.abilityActive = false;
                }, 3000);
                this.abilityCooldown = 10000;
                break;

            case 'shield':
                const originalDamageReduction = 0.5;
                this.isInvincible = false; // Reduce damage instead
                setTimeout(() => {
                    this.abilityActive = false;
                }, 3000);
                this.abilityCooldown = 15000;
                break;

            case 'invisibility':
                this.isInvisible = true;
                this.alpha = 0.3;
                setTimeout(() => {
                    this.isInvisible = false;
                    this.alpha = 1;
                    this.abilityActive = false;
                }, 3000);
                this.abilityCooldown = 20000;
                break;

            case 'rapid_fire':
                // Handled in combat system
                this.abilityCooldown = 15000;
                setTimeout(() => {
                    this.abilityActive = false;
                }, 3000);
                break;

            default:
                return false;
        }

        return true;
    }

    public destroy(): void {
        window.removeEventListener('keydown', (e) => this.onKeyDown(e));
        window.removeEventListener('keyup', (e) => this.onKeyUp(e));
        super.destroy();
    }
}
