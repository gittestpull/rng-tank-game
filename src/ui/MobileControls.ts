import { Container, Graphics, EventBoundary } from 'pixi.js';

export class MobileControls extends Container {
    private joystickBase: Graphics;
    private joystickStick: Graphics;
    private fireBtn: Graphics;
    private shopBtn: Graphics; // 'E'
    private skillBtn: Graphics; // 'Q' (if unlocked)

    // Joystick State
    private isDragging: boolean = false;
    private touchId: number | null = null;
    private stickX: number = 0;
    private stickY: number = 0;
    private maxRadius: number = 50;

    // Movement Vector (exposed to Game)
    public moveX: number = 0;
    public moveY: number = 0;

    // Callbacks
    public onFire: () => void;
    public onShop: () => void;
    public onSkill: () => void;

    constructor(onFire: () => void, onShop: () => void, onSkill: () => void) {
        super();
        this.onFire = onFire;
        this.onShop = onShop;
        this.onSkill = onSkill;

        this.createUI();
    }

    private createUI(): void {
        // --- Virtual Joystick (Left Bottom) ---
        const baseY = window.innerHeight - 150;
        const baseX = 150;

        this.joystickBase = new Graphics();
        this.joystickBase.circle(0, 0, this.maxRadius);
        this.joystickBase.fill({ color: 0xffffff, alpha: 0.2 });
        this.joystickBase.stroke({ width: 2, color: 0xffffff, alpha: 0.5 });

        // Touch Area for Joystick
        const touchArea = new Graphics();
        touchArea.circle(0, 0, this.maxRadius * 2.5); // Larger hit area
        touchArea.fill({ color: 0x000000, alpha: 0.001 }); // Almost invisible hit area

        this.joystickBase.addChild(touchArea);
        this.joystickBase.x = baseX;
        this.joystickBase.y = baseY;

        this.joystickStick = new Graphics();
        this.joystickStick.circle(0, 0, 25);
        this.joystickStick.fill({ color: 0xffffff, alpha: 0.5 });
        this.joystickBase.addChild(this.joystickStick);

        this.addChild(this.joystickBase);

        // Joystick Events
        this.joystickBase.eventMode = 'static';
        this.joystickBase.on('pointerdown', this.onJoystickDown.bind(this));
        this.joystickBase.on('globalpointermove', this.onJoystickMove.bind(this));
        this.joystickBase.on('pointerup', this.onJoystickUp.bind(this));
        this.joystickBase.on('pointerupoutside', this.onJoystickUp.bind(this));


        // --- Fire Button (Right Bottom) ---
        this.fireBtn = this.createButton(window.innerWidth - 150, window.innerHeight - 150, 0xff3333, 'FIRE');
        this.fireBtn.on('pointerdown', () => this.onFire());
        this.addChild(this.fireBtn);

        // --- Shop Button (Top Right) ---
        this.shopBtn = this.createButton(window.innerWidth - 60, 60, 0xecb939, 'SHOP');
        // Scale down a bit
        this.shopBtn.scale.set(0.7);
        this.shopBtn.on('pointerdown', () => this.onShop());
        this.addChild(this.shopBtn);

        // --- Skill Button (Right Middle) -- Q
        this.skillBtn = this.createButton(window.innerWidth - 120, window.innerHeight - 280, 0x3182ce, 'SKILL');
        this.skillBtn.scale.set(0.8);
        this.skillBtn.on('pointerdown', () => this.onSkill());
        this.addChild(this.skillBtn);
    }

    private createButton(x: number, y: number, color: number, label: string): Graphics {
        const btn = new Graphics();
        btn.circle(0, 0, 40);
        btn.fill({ color: color, alpha: 0.6 });
        btn.stroke({ width: 2, color: 0xffffff });

        btn.x = x;
        btn.y = y;
        btn.eventMode = 'static';

        return btn;
    }

    private onJoystickDown(e: any): void {
        this.isDragging = true;
        this.touchId = e.data.identifier;
        this.joystickBase.alpha = 1.0;
        this.stickX = 0;
        this.stickY = 0;
        this.updateStickVisual();
    }

    private onJoystickMove(e: any): void {
        if (!this.isDragging) return;
        if (this.touchId !== null && e.data.identifier !== this.touchId) return;

        const basePos = this.joystickBase.getGlobalPosition();
        const dx = e.global.x - basePos.x;
        const dy = e.global.y - basePos.y;

        const dist = Math.sqrt(dx * dx + dy * dy);
        const angle = Math.atan2(dy, dx);

        const clampedDist = Math.min(dist, this.maxRadius);

        this.stickX = Math.cos(angle) * clampedDist;
        this.stickY = Math.sin(angle) * clampedDist;

        // Normalize output -1 to 1
        this.moveX = this.stickX / this.maxRadius;
        this.moveY = this.stickY / this.maxRadius;

        this.updateStickVisual();
    }

    private onJoystickUp(e: any): void {
        this.isDragging = false;
        this.touchId = null;
        this.joystickBase.alpha = 0.5;
        this.stickX = 0;
        this.stickY = 0;
        this.moveX = 0;
        this.moveY = 0;
        this.updateStickVisual();
    }

    private updateStickVisual(): void {
        this.joystickStick.x = this.stickX;
        this.joystickStick.y = this.stickY;
    }

    public resize(width: number, height: number): void {
        // Implement resize logic if needed (update positions)
    }
}
