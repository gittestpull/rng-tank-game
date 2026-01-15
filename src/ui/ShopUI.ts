import { Container, Graphics, Text, TextStyle } from 'pixi.js';
import { GAME_CONFIG, GRADE_COLORS, GRADE_NAMES, TANK_GRADES } from '../utils/constants';
import type { TankGrade } from '../utils/constants';
import { TANKS } from '../data/tanks';
import type { TankData } from '../data/tanks';
import { ITEMS } from '../data/items';
import type { ItemData } from '../data/items';
import { PlayerTank } from '../entities/PlayerTank';
import { SaveManager } from '../systems/SaveManager';

type ShopTab = 'tanks' | 'upgrades' | 'items' | 'passive';

export class ShopUI extends Container {
    private player: PlayerTank;
    private coins: { value: number };
    private onClose: () => void;
    private onPurchase: (type: string, id: string) => boolean;

    private bg!: Graphics;
    private currentTab: ShopTab = 'tanks';
    private tabButtons!: Container;
    private contentContainer!: Container;
    private itemContainers: Container[] = [];

    constructor(
        player: PlayerTank,
        coins: { value: number },
        onClose: () => void,
        onPurchase: (type: string, id: string) => boolean
    ) {
        super();

        this.player = player;
        this.coins = coins;
        this.onClose = onClose;
        this.onPurchase = onPurchase;

        this.createUI();
        this.setupKeyboardControls();
    }

    private createUI(): void {
        // Darken background
        const overlay = new Graphics();
        overlay.rect(0, 0, GAME_CONFIG.CANVAS_WIDTH, GAME_CONFIG.CANVAS_HEIGHT);
        overlay.fill({ color: 0x000000, alpha: 0.7 });
        overlay.eventMode = 'static';
        this.addChild(overlay);

        // Main shop panel
        const panelWidth = 900;
        const panelHeight = 550;
        this.bg = new Graphics();
        this.bg.roundRect(0, 0, panelWidth, panelHeight, 20);
        this.bg.fill({ color: 0x1a1a2e });
        this.bg.stroke({ width: 3, color: 0xffd700 });
        this.bg.x = (GAME_CONFIG.CANVAS_WIDTH - panelWidth) / 2;
        this.bg.y = (GAME_CONFIG.CANVAS_HEIGHT - panelHeight) / 2;
        this.addChild(this.bg);

        // Title
        const title = new Text({
            text: '🛒 아이템 상점',
            style: new TextStyle({
                fontFamily: 'Orbitron, sans-serif',
                fontSize: 32,
                fontWeight: 'bold',
                fill: '#ffd700',
            })
        });
        title.x = this.bg.x + panelWidth / 2;
        title.y = this.bg.y + 25;
        title.anchor.set(0.5, 0);
        this.addChild(title);

        // Coins display
        const coinsText = new Text({
            text: `🪙 ${this.coins.value}`,
            style: new TextStyle({
                fontFamily: 'Orbitron, sans-serif',
                fontSize: 24,
                fill: '#ffd700',
            })
        });
        coinsText.x = this.bg.x + panelWidth - 30;
        coinsText.y = this.bg.y + 30;
        coinsText.anchor.set(1, 0);
        this.addChild(coinsText);

        // Tab buttons
        this.tabButtons = new Container();
        this.tabButtons.x = this.bg.x + 30;
        this.tabButtons.y = this.bg.y + 80;
        this.addChild(this.tabButtons);

        this.createTabButton('탱크 구매', 'tanks', 0);
        this.createTabButton('탱크 업그레이드', 'upgrades', 150);
        this.createTabButton('아이템', 'items', 330);

        // Content container
        this.contentContainer = new Container();
        this.contentContainer.x = this.bg.x + 30;
        this.contentContainer.y = this.bg.y + 130;
        this.addChild(this.contentContainer);

        // Close button
        const closeBtn = this.createButton('닫기 [ESC]', panelWidth - 120, 25, 100, 35, 0xe53e3e);
        closeBtn.x = this.bg.x + panelWidth - 120;
        closeBtn.y = this.bg.y + 20;
        closeBtn.eventMode = 'static';
        closeBtn.cursor = 'pointer';
        closeBtn.on('pointerdown', () => this.onClose());
        this.addChild(closeBtn);

        // Load initial tab
        this.switchTab('tanks');
    }

    private createTabButton(label: string, tab: ShopTab, x: number): void {
        const btn = new Container();
        btn.x = x;

        const bg = new Graphics();
        bg.roundRect(0, 0, 140, 40, 8);
        bg.fill({ color: this.currentTab === tab ? 0x4a5568 : 0x2d3748 });
        bg.stroke({ width: 2, color: this.currentTab === tab ? 0xffd700 : 0x4a5568 });
        btn.addChild(bg);

        const text = new Text({
            text: label,
            style: new TextStyle({
                fontFamily: 'Noto Sans KR, sans-serif',
                fontSize: 14,
                fill: '#ffffff',
            })
        });
        text.x = 70;
        text.y = 20;
        text.anchor.set(0.5);
        btn.addChild(text);

        btn.eventMode = 'static';
        btn.cursor = 'pointer';
        btn.on('pointerdown', () => this.switchTab(tab));

        this.tabButtons.addChild(btn);
    }

    private switchTab(tab: ShopTab): void {
        this.currentTab = tab;

        // Clear content
        this.contentContainer.removeChildren();
        this.itemContainers = [];

        // Recreate tab buttons
        this.tabButtons.removeChildren();
        this.createTabButton('탱크', 'tanks', 0);
        this.createTabButton('강화', 'upgrades', 100);
        this.createTabButton('소비', 'items', 200);
        this.createTabButton('패시브', 'passive', 300);

        switch (tab) {
            case 'tanks':
                this.renderTanks();
                break;
            case 'upgrades':
                this.renderUpgrades();
                break;
            case 'items':
                this.renderItems();
                break;
            case 'passive':
                this.renderPassiveItems();
                break;
        }
    }

    private renderTanks(): void {
        let yOffset = 0;

        TANK_GRADES.forEach(grade => {
            const tanksOfGrade = TANKS.filter(t => t.grade === grade);
            if (tanksOfGrade.length === 0) return;

            // Grade header
            const gradeHeader = new Text({
                text: `${GRADE_NAMES[grade]}`,
                style: new TextStyle({
                    fontFamily: 'Orbitron, sans-serif',
                    fontSize: 18,
                    fontWeight: 'bold',
                    fill: `#${GRADE_COLORS[grade].toString(16).padStart(6, '0')}`,
                })
            });
            gradeHeader.y = yOffset;
            this.contentContainer.addChild(gradeHeader);
            yOffset += 30;

            tanksOfGrade.forEach((tank, i) => {
                const item = this.createTankItem(tank, i * 280, yOffset);
                this.contentContainer.addChild(item);
            });

            yOffset += 100;
        });
    }

    private createTankItem(tank: TankData, x: number, y: number): Container {
        const container = new Container();
        container.x = x;
        container.y = y;

        const bg = new Graphics();
        bg.roundRect(0, 0, 260, 80, 10);
        bg.fill({ color: 0x2d3748, alpha: 0.8 });
        bg.stroke({ width: 2, color: GRADE_COLORS[tank.grade] });
        container.addChild(bg);

        // Tank icon
        const icon = new Graphics();
        icon.roundRect(10, 15, 50, 50, 5);
        icon.fill({ color: tank.color });
        container.addChild(icon);

        // Tank name
        const name = new Text({
            text: tank.name,
            style: new TextStyle({
                fontFamily: 'Noto Sans KR, sans-serif',
                fontSize: 16,
                fontWeight: 'bold',
                fill: '#ffffff',
            })
        });
        name.x = 70;
        name.y = 10;
        container.addChild(name);

        // Stats
        const stats = new Text({
            text: `HP: ${tank.hp}  ATK: ${tank.attack}  SPD: ${tank.speed}`,
            style: new TextStyle({
                fontFamily: 'Noto Sans KR, sans-serif',
                fontSize: 12,
                fill: '#a0aec0',
            })
        });
        stats.x = 70;
        stats.y = 32;
        container.addChild(stats);

        // Ability
        if (tank.ability) {
            const ability = new Text({
                text: `✨ ${tank.abilityDescription}`,
                style: new TextStyle({
                    fontFamily: 'Noto Sans KR, sans-serif',
                    fontSize: 11,
                    fill: '#ffd700',
                })
            });
            ability.x = 70;
            ability.y = 50;
            container.addChild(ability);
        }

        // Price / Buy button
        const isOwned = this.player.tankData.id === tank.id;
        const saveManager = SaveManager.getInstance();
        const isUnlocked = saveManager.getData().unlockedTanks.includes(tank.id);
        const canAfford = this.coins.value >= tank.price;

        if (!isUnlocked) {
            const lockedText = new Text({
                text: '🔒 잠김',
                style: new TextStyle({
                    fontFamily: 'Noto Sans KR, sans-serif',
                    fontSize: 14,
                    fill: '#718096',
                })
            });
            lockedText.x = 200;
            lockedText.y = 55;
            container.addChild(lockedText);

            // Dim the container
            container.alpha = 0.5;
        } else if (isOwned) {
            const owned = new Text({
                text: '장착중',
                style: new TextStyle({
                    fontFamily: 'Noto Sans KR, sans-serif',
                    fontSize: 12,
                    fill: '#48bb78',
                })
            });
            owned.x = 200;
            owned.y = 55;
            container.addChild(owned);
        } else {
            const buyBtn = this.createButton(
                `🪙 ${tank.price}`,
                190, 45, 60, 28,
                canAfford ? 0x48bb78 : 0x718096
            );
            buyBtn.eventMode = 'static';
            buyBtn.cursor = canAfford ? 'pointer' : 'not-allowed';
            if (canAfford) {
                buyBtn.on('pointerdown', () => {
                    if (this.onPurchase('tank', tank.id)) {
                        this.switchTab('tanks');
                    }
                });
            }
            container.addChild(buyBtn);
        }

        this.itemContainers.push(container);
        return container;
    }

    private renderUpgrades(): void {
        const upgradeItems = ITEMS.filter(item =>
            item.type === 'hp' || item.type === 'attack' || item.type === 'speed'
        );

        upgradeItems.forEach((item, i) => {
            const x = (i % 3) * 280;
            const y = Math.floor(i / 3) * 100;
            const itemCard = this.createItemCard(item, x, y);
            this.contentContainer.addChild(itemCard);
        });
    }

    private renderItems(): void {
        const specialItems = ITEMS.filter(item => item.type === 'special');

        specialItems.forEach((item, i) => {
            const x = (i % 3) * 280;
            const y = Math.floor(i / 3) * 100;
            const itemCard = this.createItemCard(item, x, y);
            this.contentContainer.addChild(itemCard);
        });
    }

    private renderPassiveItems(): void {
        const passiveItems = ITEMS.filter(item => item.type === 'passive');

        passiveItems.forEach((item, i) => {
            const x = (i % 2) * 400;
            const y = Math.floor(i / 2) * 120;
            const itemCard = this.createPassiveItemCard(item, x, y);
            this.contentContainer.addChild(itemCard);
        });
    }

    private createPassiveItemCard(item: ItemData, x: number, y: number): Container {
        const container = new Container();
        container.x = x;
        container.y = y;

        // Check if player already has this item
        let alreadyOwned = false;
        switch (item.id) {
            case 'collision_immunity':
                alreadyOwned = this.player.hasCollisionImmunity;
                break;
            case 'night_vision':
                alreadyOwned = this.player.hasNightVision;
                break;
            case 'terrain_boots':
                alreadyOwned = this.player.hasTerrainBoots;
                break;
            case 'bush_camo':
                alreadyOwned = this.player.hasBushCamo;
                break;
        }

        const canAfford = this.coins.value >= item.price && !alreadyOwned;

        // Background
        const bg = new Graphics();
        bg.roundRect(0, 0, 380, 100, 8);
        bg.fill({ color: alreadyOwned ? 0x2d5a27 : (canAfford ? 0x2d3748 : 0x1a1a2e), alpha: 0.9 });
        bg.stroke({ width: 2, color: alreadyOwned ? 0x00ff00 : (canAfford ? 0x4a5568 : 0x333333) });
        container.addChild(bg);

        // Icon
        const icon = new Text({
            text: item.icon,
            style: new TextStyle({ fontSize: 36 })
        });
        icon.x = 20;
        icon.y = 30;
        container.addChild(icon);

        // Name
        const name = new Text({
            text: item.name + (alreadyOwned ? ' ✓' : ''),
            style: new TextStyle({
                fontFamily: 'Noto Sans KR, sans-serif',
                fontSize: 16,
                fontWeight: 'bold',
                fill: alreadyOwned ? '#00ff00' : '#ffffff',
            })
        });
        name.x = 70;
        name.y = 15;
        container.addChild(name);

        // Description
        const desc = new Text({
            text: item.description,
            style: new TextStyle({
                fontFamily: 'Noto Sans KR, sans-serif',
                fontSize: 12,
                fill: '#a0aec0',
            })
        });
        desc.x = 70;
        desc.y = 40;
        container.addChild(desc);

        // Price (or "보유중" if owned)
        const priceText = new Text({
            text: alreadyOwned ? '보유중' : `🪙 ${item.price}`,
            style: new TextStyle({
                fontFamily: 'Orbitron, sans-serif',
                fontSize: 14,
                fill: alreadyOwned ? '#00ff00' : (canAfford ? '#ffd700' : '#666666'),
            })
        });
        priceText.x = 70;
        priceText.y = 65;
        container.addChild(priceText);

        // Make interactive if can afford and not owned
        if (canAfford) {
            container.eventMode = 'static';
            container.cursor = 'pointer';
            container.on('pointerover', () => {
                bg.clear();
                bg.roundRect(0, 0, 380, 100, 8);
                bg.fill({ color: 0x3d4758, alpha: 0.9 });
                bg.stroke({ width: 2, color: 0xffd700 });
            });
            container.on('pointerout', () => {
                bg.clear();
                bg.roundRect(0, 0, 380, 100, 8);
                bg.fill({ color: 0x2d3748, alpha: 0.9 });
                bg.stroke({ width: 2, color: 0x4a5568 });
            });
            container.on('pointertap', () => {
                if (this.onPurchase('item', item.id)) {
                    this.switchTab(this.currentTab);
                }
            });
        }

        this.itemContainers.push(container);
        return container;
    }

    private createItemCard(item: ItemData, x: number, y: number): Container {
        const container = new Container();
        container.x = x;
        container.y = y;

        const bg = new Graphics();
        bg.roundRect(0, 0, 260, 80, 10);
        bg.fill({ color: 0x2d3748, alpha: 0.8 });
        bg.stroke({ width: 2, color: 0x4a5568 });
        container.addChild(bg);

        // Icon
        const iconText = new Text({
            text: item.icon,
            style: new TextStyle({
                fontSize: 32,
            })
        });
        iconText.x = 25;
        iconText.y = 22;
        container.addChild(iconText);

        // Name
        const name = new Text({
            text: item.name,
            style: new TextStyle({
                fontFamily: 'Noto Sans KR, sans-serif',
                fontSize: 16,
                fontWeight: 'bold',
                fill: '#ffffff',
            })
        });
        name.x = 70;
        name.y = 15;
        container.addChild(name);

        // Description
        const desc = new Text({
            text: item.description,
            style: new TextStyle({
                fontFamily: 'Noto Sans KR, sans-serif',
                fontSize: 12,
                fill: '#a0aec0',
            })
        });
        desc.x = 70;
        desc.y = 40;
        container.addChild(desc);

        // Buy button
        const canAfford = this.coins.value >= item.price;
        const buyBtn = this.createButton(
            `🪙 ${item.price}`,
            190, 45, 60, 28,
            canAfford ? 0x48bb78 : 0x718096
        );
        buyBtn.eventMode = 'static';
        buyBtn.cursor = canAfford ? 'pointer' : 'not-allowed';
        if (canAfford) {
            buyBtn.on('pointerdown', () => {
                if (this.onPurchase('item', item.id)) {
                    this.switchTab(this.currentTab);
                }
            });
        }
        container.addChild(buyBtn);

        return container;
    }

    private createButton(label: string, x: number, y: number, width: number, height: number, color: number): Container {
        const btn = new Container();
        btn.x = x;
        btn.y = y;

        const bg = new Graphics();
        bg.roundRect(0, 0, width, height, 5);
        bg.fill({ color: color });
        btn.addChild(bg);

        const text = new Text({
            text: label,
            style: new TextStyle({
                fontFamily: 'Noto Sans KR, sans-serif',
                fontSize: 12,
                fill: '#ffffff',
            })
        });
        text.x = width / 2;
        text.y = height / 2;
        text.anchor.set(0.5);
        btn.addChild(text);

        return btn;
    }

    private setupKeyboardControls(): void {
        const handler = (e: KeyboardEvent) => {
            if (e.code === 'Escape') {
                this.onClose();
            }
        };
        window.addEventListener('keydown', handler);
    }

    public refresh(): void {
        this.switchTab(this.currentTab);
    }
}
