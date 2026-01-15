// Game Constants
export const GAME_CONFIG = {
    // Canvas
    CANVAS_WIDTH: 1280,
    CANVAS_HEIGHT: 720,

    // Time System
    DAY_DURATION_MS: 120000,    // 2분 (낮) - 소수 적 출현
    NIGHT_DURATION_MS: 120000,  // 2분 (밤) - 적 대량 출현
    TOTAL_DAYS: 100,
    SHOP_INTERVAL: 2,           // 2의 배수 일에 상점 오픈

    // Player
    PLAYER_START_HP: 100,
    PLAYER_START_ATTACK: 10,
    PLAYER_SPEED: 4,

    // Economy
    COIN_PER_KILL: 1,           // 몬스터 1마리 처치 시 1코인

    // Combat
    BULLET_SPEED: 8,
    SHOOT_COOLDOWN_MS: 500,

    // Enemy Spawn
    ENEMY_SPAWN_INTERVAL_MS: 2000, // 밤 2초마다 적 스폰
    DAY_ENEMY_SPAWN_INTERVAL_MS: 8000, // 낮 8초마다 소수 적 스폰
    MAX_ENEMIES: 15,
    DAY_MAX_ENEMIES: 5, // 낮 최대 적 수

    // Drop
    HEAL_DROP_CHANCE: 0.5, // 50% 확률로 회복 아이템 드랍
};

// Tank Grades - use const assertion for runtime value + type
export const TANK_GRADES = ['D', 'B', 'A', 'S', 'SS'] as const;
export type TankGrade = typeof TANK_GRADES[number];

export const GRADE_COLORS: Record<TankGrade, number> = {
    'D': 0x808080,   // Gray
    'B': 0x00aa00,   // Green
    'A': 0x0066ff,   // Blue
    'S': 0xaa00aa,   // Purple
    'SS': 0xffd700,  // Gold
};

export const GRADE_NAMES: Record<TankGrade, string> = {
    'D': 'D등급',
    'B': 'B등급',
    'A': 'A등급',
    'S': 'S등급',
    'SS': 'SS등급',
};

// Game States
// Game States
export const GameState = {
    TITLE: 'title',
    PLAYING: 'playing',
    SHOP: 'shop',
    PAUSED: 'paused',
    GAME_OVER: 'game_over',
    VICTORY: 'victory',
    BOSS_BATTLE: 'boss_battle',
} as const;
export type GameState = typeof GameState[keyof typeof GameState];

// Time of Day
export const TimeOfDay = {
    DAY: 'day',     // 적 없음
    NIGHT: 'night', // 적 출현
} as const;
export type TimeOfDay = typeof TimeOfDay[keyof typeof TimeOfDay];
