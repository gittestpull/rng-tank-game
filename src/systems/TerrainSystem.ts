import { Graphics } from 'pixi.js';
import { GAME_CONFIG } from '../utils/constants';

// Terrain types with their properties
// Terrain types with their properties
export const TerrainType = {
    GRASS: 'grass',       // 기본 - 속도 100%
    DIRT: 'dirt',         // 흙 - 속도 90%
    SAND: 'sand',         // 모래 - 속도 70%
    MUD: 'mud',           // 진흙 - 속도 50%
    ROAD: 'road',         // 도로 - 속도 120%
    WATER: 'water',       // 얕은 물 - 속도 40%
    BUSH: 'bush',         // 풀숲 - 속도 80%, 은신 가능
} as const;
export type TerrainType = typeof TerrainType[keyof typeof TerrainType];

export interface TerrainConfig {
    type: TerrainType;
    speedMultiplier: number;
    color: number;
    canHide: boolean;      // 적에게 안 보임
    name: string;
}

export const TERRAIN_CONFIGS: Record<TerrainType, TerrainConfig> = {
    [TerrainType.GRASS]: {
        type: TerrainType.GRASS,
        speedMultiplier: 1.0,
        color: 0x4a7c23,
        canHide: false,
        name: '잔디',
    },
    [TerrainType.DIRT]: {
        type: TerrainType.DIRT,
        speedMultiplier: 0.9,
        color: 0x8b6914,
        canHide: false,
        name: '흙',
    },
    [TerrainType.SAND]: {
        type: TerrainType.SAND,
        speedMultiplier: 0.7,
        color: 0xc2b280,
        canHide: false,
        name: '모래',
    },
    [TerrainType.MUD]: {
        type: TerrainType.MUD,
        speedMultiplier: 0.5,
        color: 0x5c4033,
        canHide: false,
        name: '진흙',
    },
    [TerrainType.ROAD]: {
        type: TerrainType.ROAD,
        speedMultiplier: 1.2,
        color: 0x505050,
        canHide: false,
        name: '도로',
    },
    [TerrainType.WATER]: {
        type: TerrainType.WATER,
        speedMultiplier: 0.4,
        color: 0x4a90a4,
        canHide: false,
        name: '물',
    },
    [TerrainType.BUSH]: {
        type: TerrainType.BUSH,
        speedMultiplier: 0.8,
        color: 0x2d5a27,
        canHide: true,
        name: '풀숲',
    },
};

export interface TerrainCell {
    x: number;
    y: number;
    width: number;
    height: number;
    type: TerrainType;
}

export class TerrainSystem {
    private cells: TerrainCell[][] = [];
    private cellSize: number = 50;
    private cols: number;
    private rows: number;
    private graphics: Graphics;

    constructor() {
        this.cols = Math.ceil(GAME_CONFIG.CANVAS_WIDTH / this.cellSize);
        this.rows = Math.ceil(GAME_CONFIG.CANVAS_HEIGHT / this.cellSize);
        this.graphics = new Graphics();

        this.generateTerrain();
    }

    public generateTerrain(): void {
        this.cells = [];

        // Generate random terrain with some patterns
        for (let row = 0; row < this.rows; row++) {
            this.cells[row] = [];
            for (let col = 0; col < this.cols; col++) {
                const type = this.generateTerrainType(col, row);
                this.cells[row][col] = {
                    x: col * this.cellSize,
                    y: row * this.cellSize,
                    width: this.cellSize,
                    height: this.cellSize,
                    type: type,
                };
            }
        }

        // Add some roads (horizontal or vertical lines)
        this.addRoads();

        // Add water bodies
        this.addWaterBodies();

        // Add bush clusters
        this.addBushClusters();
        this.addBushClusters();
    }

    public loadTerrain(flatCells: { x: number, y: number, type: string }[]): void {
        // Reconstruct 2D array from flat list
        this.cells = [];
        for (let row = 0; row < this.rows; row++) {
            this.cells[row] = [];
            for (let col = 0; col < this.cols; col++) {
                // Find matching cell or default?
                // Since flat list is ordered (row-major), we can just pop or index.
                // Indexing is safer: index = row * cols + col
                const index = row * this.cols + col;
                if (index < flatCells.length) {
                    const flat = flatCells[index];
                    this.cells[row][col] = {
                        x: flat.x,
                        y: flat.y,
                        width: this.cellSize,
                        height: this.cellSize,
                        type: flat.type as TerrainType, // Cast string to enum
                    };
                } else {
                    // Fallback if data missing
                    this.cells[row][col] = {
                        x: col * this.cellSize,
                        y: row * this.cellSize,
                        width: this.cellSize,
                        height: this.cellSize,
                        type: TerrainType.DIRT,
                    };
                }
            }
        }
    }

    public getCellsPlain(): { x: number, y: number, type: string }[] {
        const flatList: { x: number, y: number, type: string }[] = [];
        for (let row = 0; row < this.rows; row++) {
            for (let col = 0; col < this.cols; col++) {
                const cell = this.cells[row][col];
                flatList.push({
                    x: cell.x,
                    y: cell.y,
                    type: cell.type
                });
            }
        }
        return flatList;
    }

    private generateTerrainType(col: number, row: number): TerrainType {
        const rand = Math.random();

        // Noise-like distribution
        const noise = Math.sin(col * 0.3) * Math.cos(row * 0.3);

        if (noise > 0.5) {
            return rand < 0.6 ? TerrainType.GRASS : TerrainType.DIRT;
        } else if (noise > 0) {
            return rand < 0.5 ? TerrainType.DIRT : TerrainType.SAND;
        } else if (noise > -0.5) {
            return rand < 0.7 ? TerrainType.GRASS : TerrainType.MUD;
        } else {
            return rand < 0.5 ? TerrainType.SAND : TerrainType.GRASS;
        }
    }

    private addRoads(): void {
        // Add 1-2 horizontal roads
        const numHRoads = Math.floor(Math.random() * 2) + 1;
        for (let i = 0; i < numHRoads; i++) {
            const row = Math.floor(Math.random() * (this.rows - 2)) + 1;
            for (let col = 0; col < this.cols; col++) {
                this.cells[row][col].type = TerrainType.ROAD;
            }
        }

        // Add 1-2 vertical roads
        const numVRoads = Math.floor(Math.random() * 2) + 1;
        for (let i = 0; i < numVRoads; i++) {
            const col = Math.floor(Math.random() * (this.cols - 2)) + 1;
            for (let row = 0; row < this.rows; row++) {
                this.cells[row][col].type = TerrainType.ROAD;
            }
        }
    }

    private addWaterBodies(): void {
        // Add 1-3 small water areas
        const numWater = Math.floor(Math.random() * 3) + 1;
        for (let i = 0; i < numWater; i++) {
            const centerRow = Math.floor(Math.random() * this.rows);
            const centerCol = Math.floor(Math.random() * this.cols);
            const radius = Math.floor(Math.random() * 2) + 1;

            for (let r = -radius; r <= radius; r++) {
                for (let c = -radius; c <= radius; c++) {
                    const row = centerRow + r;
                    const col = centerCol + c;
                    if (row >= 0 && row < this.rows && col >= 0 && col < this.cols) {
                        if (Math.sqrt(r * r + c * c) <= radius) {
                            this.cells[row][col].type = TerrainType.WATER;
                        }
                    }
                }
            }
        }
    }

    private addBushClusters(): void {
        // Add 3-6 bush clusters
        const numBush = Math.floor(Math.random() * 4) + 3;
        for (let i = 0; i < numBush; i++) {
            const centerRow = Math.floor(Math.random() * this.rows);
            const centerCol = Math.floor(Math.random() * this.cols);
            const radius = Math.floor(Math.random() * 2) + 1;

            for (let r = -radius; r <= radius; r++) {
                for (let c = -radius; c <= radius; c++) {
                    const row = centerRow + r;
                    const col = centerCol + c;
                    if (row >= 0 && row < this.rows && col >= 0 && col < this.cols) {
                        if (Math.random() > 0.3) {
                            this.cells[row][col].type = TerrainType.BUSH;
                        }
                    }
                }
            }
        }
    }

    public draw(isDaytime: boolean): Graphics {
        this.graphics.clear();

        for (let row = 0; row < this.rows; row++) {
            for (let col = 0; col < this.cols; col++) {
                const cell = this.cells[row][col];
                const config = TERRAIN_CONFIGS[cell.type];

                // Darken colors at night
                let color = config.color;
                if (!isDaytime) {
                    color = this.darkenColor(color, 0.4);
                }

                this.graphics.rect(cell.x, cell.y, cell.width, cell.height);
                this.graphics.fill({ color: color });

                // Add texture patterns
                this.drawTerrainTexture(cell, isDaytime);
            }
        }

        return this.graphics;
    }

    private drawTerrainTexture(cell: TerrainCell, isDaytime: boolean): void {
        const config = TERRAIN_CONFIGS[cell.type];
        const patternColor = isDaytime ? 0x000000 : 0xffffff;
        const alpha = 0.1;

        switch (cell.type) {
            case TerrainType.GRASS:
                // Small grass lines
                for (let i = 0; i < 3; i++) {
                    const x = cell.x + 10 + i * 15;
                    const y = cell.y + 25;
                    this.graphics.moveTo(x, y);
                    this.graphics.lineTo(x + 5, y - 10);
                    this.graphics.stroke({ width: 1, color: patternColor, alpha: alpha });
                }
                break;

            case TerrainType.WATER:
                // Wave lines
                this.graphics.moveTo(cell.x + 10, cell.y + 20);
                this.graphics.bezierCurveTo(
                    cell.x + 20, cell.y + 15,
                    cell.x + 30, cell.y + 25,
                    cell.x + 40, cell.y + 20
                );
                this.graphics.stroke({ width: 1, color: 0xffffff, alpha: 0.3 });
                break;

            case TerrainType.ROAD:
                // Center line dashes
                if (Math.random() > 0.5) {
                    this.graphics.rect(cell.x + 20, cell.y + 23, 10, 4);
                    this.graphics.fill({ color: 0xffff00, alpha: 0.5 });
                }
                break;

            case TerrainType.BUSH:
                // Bush circles
                this.graphics.circle(cell.x + 25, cell.y + 25, 15);
                this.graphics.fill({ color: 0x1a4d1a, alpha: 0.5 });
                break;
        }
    }

    private darkenColor(color: number, factor: number): number {
        const r = Math.floor(((color >> 16) & 0xff) * factor);
        const g = Math.floor(((color >> 8) & 0xff) * factor);
        const b = Math.floor((color & 0xff) * factor);
        return (r << 16) | (g << 8) | b;
    }

    public getTerrainAt(x: number, y: number): TerrainConfig {
        const col = Math.floor(x / this.cellSize);
        const row = Math.floor(y / this.cellSize);

        if (row >= 0 && row < this.rows && col >= 0 && col < this.cols) {
            return TERRAIN_CONFIGS[this.cells[row][col].type];
        }

        return TERRAIN_CONFIGS[TerrainType.GRASS]; // Default
    }

    public getSpeedMultiplier(x: number, y: number): number {
        return this.getTerrainAt(x, y).speedMultiplier;
    }

    public canHideAt(x: number, y: number): boolean {
        return this.getTerrainAt(x, y).canHide;
    }

    public getGraphics(): Graphics {
        return this.graphics;
    }
}
