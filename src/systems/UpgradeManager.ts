import { SaveManager } from './SaveManager';

export enum UpgradeType {
    HP = 'hpLevel',
    DAMAGE = 'damageLevel',
    SPEED = 'speedLevel'
}

export class UpgradeManager {
    private static instance: UpgradeManager;
    private saveManager: SaveManager;

    private constructor() {
        this.saveManager = SaveManager.getInstance();
    }

    public static getInstance(): UpgradeManager {
        if (!UpgradeManager.instance) {
            UpgradeManager.instance = new UpgradeManager();
        }
        return UpgradeManager.instance;
    }

    public getUpgradeLevel(type: UpgradeType): number {
        return this.saveManager.getData().upgrades[type];
    }

    public getUpgradeCost(type: UpgradeType): number {
        const level = this.getUpgradeLevel(type);
        // Cost formula: Base * (1.5 ^ level)
        // Level 0 -> 100
        // Level 1 -> 150
        // Level 2 -> 225
        const baseCost = 100;
        return Math.floor(baseCost * Math.pow(1.5, level));
    }

    public getUpgradeValue(type: UpgradeType): number {
        const level = this.getUpgradeLevel(type);
        // Bonus per level
        switch (type) {
            case UpgradeType.HP:
                return level * 10; // +10 HP per level
            case UpgradeType.DAMAGE:
                return level * 2;  // +2 Damage per level
            case UpgradeType.SPEED:
                return level * 0.2; // +0.2 Speed per level
        }
    }

    public canAfford(type: UpgradeType): boolean {
        return this.saveManager.getData().coins >= this.getUpgradeCost(type);
    }

    public purchaseUpgrade(type: UpgradeType): boolean {
        if (!this.canAfford(type)) return false;

        const cost = this.getUpgradeCost(type);
        const data = this.saveManager.getData();

        data.coins -= cost;
        data.upgrades[type]++;
        this.saveManager.save();

        return true;
    }
}
