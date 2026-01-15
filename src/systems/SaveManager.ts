export interface SaveData {
    coins: number;
    totalKills: number; // Lifetime kills
    maxDays: number;    // Best survival day
    lastPlayed: number; // Timestamp
    upgrades: {
        hpLevel: number;
        damageLevel: number;
        speedLevel: number;
    };
    unlockedTanks: string[];
    currentRun: RunData | null;
}

export interface RunData {
    day: number;
    timeRemaining: number;
    timeOfDay: string; // 'day' | 'night'
    player: {
        hp: number;
        x: number;
        y: number;
        tankType: string;
    };
    stats: {
        kills: number; // Current run kills
        dayKills: number;
        runCoins: number;
        currentCoins: number; // Current held coins in run
    };
    terrain: {
        cells: { x: number, y: number, type: string }[];
    };
    enemies: {
        type: string;
        x: number;
        y: number;
        hp: number;
        maxHp: number;
    }[];
}

const DEFAULT_SAVE_DATA: SaveData = {
    coins: 0,
    totalKills: 0,
    maxDays: 0,
    lastPlayed: 0,
    upgrades: {
        hpLevel: 0,
        damageLevel: 0,
        speedLevel: 0
    },
    unlockedTanks: ['basic'],
    currentRun: null
};

const STORAGE_KEY = 'rng_tank_game_save_v1';

export class SaveManager {
    private static instance: SaveManager;
    private data: SaveData;

    private constructor() {
        this.data = this.loadData();
    }

    public static getInstance(): SaveManager {
        if (!SaveManager.instance) {
            SaveManager.instance = new SaveManager();
        }
        return SaveManager.instance;
    }

    public getData(): SaveData {
        return this.data;
    }

    public save(): void {
        this.data.lastPlayed = Date.now();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    }

    public reset(): void {
        this.data = JSON.parse(JSON.stringify(DEFAULT_SAVE_DATA));
        this.save();
    }

    public addCoins(amount: number): void {
        this.data.coins += amount;
        this.save();
    }

    public updateStats(runKills: number, runDay: number): void {
        this.data.totalKills += runKills;
        if (runDay > this.data.maxDays) {
            this.data.maxDays = runDay;
        }
        this.save();
    }

    // --- Run Data Management ---

    public hasRunData(): boolean {
        return this.data.currentRun !== null;
    }

    public saveRunData(runData: RunData): void {
        this.data.currentRun = runData;
        this.save();
        // console.log('Run saved');
    }

    public clearRunData(): void {
        this.data.currentRun = null;
        this.save();
    }

    public getRunData(): RunData | null {
        return this.data.currentRun;
    }

    private loadData(): SaveData {
        const json = localStorage.getItem(STORAGE_KEY);
        if (json) {
            try {
                const loaded = JSON.parse(json);
                // Merge with default to ensure structure is correct for older saves
                // Ensure upgrades object exists
                const upgrades = { ...DEFAULT_SAVE_DATA.upgrades, ...(loaded.upgrades || {}) };
                return {
                    ...DEFAULT_SAVE_DATA,
                    ...loaded,
                    upgrades: upgrades,
                    // Ensure currentRun is handled if it didn't exist before
                    currentRun: loaded.currentRun || null
                };
            } catch (e) {
                console.error('Failed to load save data', e);
                return JSON.parse(JSON.stringify(DEFAULT_SAVE_DATA));
            }
        }
        return JSON.parse(JSON.stringify(DEFAULT_SAVE_DATA));
    }
}
