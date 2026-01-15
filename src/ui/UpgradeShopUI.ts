import { Container, Graphics, Text, TextStyle } from 'pixi.js';
import { GAME_CONFIG } from '../utils/constants';
import { SaveManager } from '../systems/SaveManager';
import { UpgradeManager, UpgradeType } from '../systems/UpgradeManager';
import { SoundManager } from '../systems/SoundManager';

export class UpgradeShopUI extends Container {
    private saveManager: SaveManager;
    private upgradeManager: UpgradeManager;
    private soundManager: SoundManager;
    private coinsText: Text;
    private onClose: () => void;

    constructor(onClose: () => void) {
        super();
        this.onClose = onClose;
        this.saveManager = SaveManager.getInstance();
        this.upgradeManager = UpgradeManager.getInstance();
        this.soundManager = SoundManager.getInstance();

        this.createUI();
    }

    private createUI(): void {
        // Background
        const bg = new Graphics();
        bg.rect(0, 0, GAME_CONFIG.CANVAS_WIDTH, GAME_CONFIG.CANVAS_HEIGHT);
        bg.fill({ color: 0x1a202c });
        this.addChild(bg);

        // Title
        const titleStyle = new TextStyle({
            fontFamily: 'Orbitron, sans-serif',
            fontSize: 36,
            fontWeight: 'bold',
            fill: '#ffd700',
            dropShadow: {
                color: '#000000',
                blur: 4,
                distance: 2,
            },
        });

        const title = new Text({ text: 'META UPGRADES', style: titleStyle });
        title.anchor.set(0.5);
        title.x = GAME_CONFIG.CANVAS_WIDTH / 2;
        title.y = 50;
        this.addChild(title);

        // Coins Display
        const coinStyle = new TextStyle({
            fontFamily: 'Orbitron, sans-serif',
            fontSize: 24,
            fontWeight: 'bold',
            fill: '#ffd700',
        });

        this.coinsText = new Text({ text: `Coins: ${this.saveManager.getData().coins}`, style: coinStyle });
        this.coinsText.anchor.set(1, 0);
        this.coinsText.x = GAME_CONFIG.CANVAS_WIDTH - 30;
        this.coinsText.y = 30;
        this.addChild(this.coinsText);

        // Upgrade Cards
        const startY = 150;
        const gap = 120;

        this.createUpgradeCard(GAME_CONFIG.CANVAS_WIDTH / 2, startY, UpgradeType.HP, 'Max HP', 0xe53e3e);
        this.createUpgradeCard(GAME_CONFIG.CANVAS_WIDTH / 2, startY + gap, UpgradeType.DAMAGE, 'Damage', 0xdd6b20);
        this.createUpgradeCard(GAME_CONFIG.CANVAS_WIDTH / 2, startY + gap * 2, UpgradeType.SPEED, 'Move Speed', 0x3182ce);

        // Close Button
        const closeBtn = new Graphics();
        closeBtn.roundRect(-80, -25, 160, 50, 10);
        closeBtn.fill({ color: 0x718096 });
        closeBtn.stroke({ width: 2, color: 0xffffff });

        const closeText = new Text({
            text: 'BACK',
            style: { fontFamily: 'Orbitron', fontSize: 24, fill: '#ffffff', fontWeight: 'bold' }
        });
        closeText.anchor.set(0.5);

        const closeContainer = new Container();
        closeContainer.x = GAME_CONFIG.CANVAS_WIDTH / 2;
        closeContainer.y = GAME_CONFIG.CANVAS_HEIGHT - 60;
        closeContainer.addChild(closeBtn);
        closeContainer.addChild(closeText);

        closeContainer.eventMode = 'static';
        closeContainer.cursor = 'pointer';
        closeContainer.on('pointerdown', () => this.onClose());

        this.addChild(closeContainer);
    }

    private createUpgradeCard(x: number, y: number, type: UpgradeType, name: string, color: number): void {
        const container = new Container();
        container.x = x;
        container.y = y;
        this.addChild(container);

        const cardWidth = 500;
        const cardHeight = 100;

        // Card bg
        const bg = new Graphics();
        bg.roundRect(-cardWidth / 2, -cardHeight / 2, cardWidth, cardHeight, 10);
        bg.fill({ color: 0x2d3748 });
        bg.stroke({ width: 2, color: color });
        container.addChild(bg);

        // Info Text
        const level = this.upgradeManager.getUpgradeLevel(type);
        const value = this.upgradeManager.getUpgradeValue(type);
        const cost = this.upgradeManager.getUpgradeCost(type);

        const nameText = new Text({
            text: `${name} (Lv.${level})`,
            style: { fontFamily: 'Orbitron', fontSize: 20, fill: '#ffffff', fontWeight: 'bold' }
        });
        nameText.anchor.set(0, 0.5);
        nameText.x = -cardWidth / 2 + 20;
        nameText.y = -20;
        container.addChild(nameText);

        const valueText = new Text({
            text: `Bonus: +${value.toFixed(1)}`,
            style: { fontFamily: 'Noto Sans KR', fontSize: 16, fill: '#cbd5e0' }
        });
        valueText.anchor.set(0, 0.5);
        valueText.x = -cardWidth / 2 + 20;
        valueText.y = 20;
        container.addChild(valueText);

        // Buy Button
        const canAfford = this.upgradeManager.canAfford(type);
        const btnColor = canAfford ? 0x48bb78 : 0xe53e3e;

        const btn = new Graphics();
        btn.roundRect(100, -25, 120, 50, 8);
        btn.fill({ color: btnColor });

        const btnText = new Text({
            text: `${cost} G`,
            style: { fontFamily: 'Orbitron', fontSize: 18, fill: '#ffffff', fontWeight: 'bold' }
        });
        btnText.anchor.set(0.5);
        btnText.x = 160;
        btnText.y = 0;

        const btnContainer = new Container();
        btnContainer.addChild(btn);
        btnContainer.addChild(btnText);

        if (canAfford) {
            btnContainer.eventMode = 'static';
            btnContainer.cursor = 'pointer';
            btnContainer.on('pointerdown', () => {
                if (this.upgradeManager.purchaseUpgrade(type)) {
                    this.soundManager.playSFX('level_up');
                    // Refresh UI
                    this.removeChildren();
                    this.createUI();
                }
            });
        } else {
            btn.alpha = 0.5;
        }

        container.addChild(btnContainer);
    }
}
