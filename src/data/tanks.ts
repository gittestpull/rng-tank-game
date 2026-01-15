import type { TankGrade } from '../utils/constants';

export interface TankData {
    id: string;
    name: string;
    grade: TankGrade;
    hp: number;
    attack: number;
    speed: number;
    price: number;
    ability: string | null;
    abilityDescription?: string;
    color: number;
}

export const TANKS: TankData[] = [
    // D 등급 (기본)
    {
        id: 'basic',
        name: '기본 전차',
        grade: 'D',
        hp: 100,
        attack: 10,
        speed: 4,
        price: 0,
        ability: null,
        color: 0x4a5568,
    },

    // B 등급
    {
        id: 'scout',
        name: '정찰 전차',
        grade: 'B',
        hp: 80,
        attack: 12,
        speed: 6,
        price: 300,
        ability: 'speed_boost',
        abilityDescription: '이동속도 50% 증가 (3초)',
        color: 0x38a169,
    },
    {
        id: 'defender',
        name: '수비 전차',
        grade: 'B',
        hp: 150,
        attack: 8,
        speed: 3,
        price: 350,
        ability: 'shield',
        abilityDescription: '3초간 데미지 50% 감소',
        color: 0x3182ce,
    },

    // A 등급
    {
        id: 'assault',
        name: '돌격 전차',
        grade: 'A',
        hp: 120,
        attack: 18,
        speed: 5,
        price: 800,
        ability: 'rapid_fire',
        abilityDescription: '3초간 공격속도 2배',
        color: 0xd69e2e,
    },
    {
        id: 'heavy',
        name: '중전차',
        grade: 'A',
        hp: 200,
        attack: 15,
        speed: 2,
        price: 900,
        ability: 'armor_up',
        abilityDescription: '최대 HP 20% 증가 (영구)',
        color: 0x718096,
    },

    // S 등급
    {
        id: 'stealth',
        name: '스텔스 전차',
        grade: 'S',
        hp: 100,
        attack: 25,
        speed: 5,
        price: 2000,
        ability: 'invisibility',
        abilityDescription: '3초간 투명 (적 공격 무시)',
        color: 0x553c9a,
    },
    {
        id: 'artillery',
        name: '자주포',
        grade: 'S',
        hp: 80,
        attack: 35,
        speed: 2,
        price: 2200,
        ability: 'explosive_shot',
        abilityDescription: '범위 공격 (반경 100)',
        color: 0xc53030,
    },

    // SS 등급
    {
        id: 'destroyer',
        name: '파괴자',
        grade: 'SS',
        hp: 250,
        attack: 40,
        speed: 4,
        price: 5000,
        ability: 'devastation',
        abilityDescription: '화면 전체 공격 (10초 쿨타임)',
        color: 0xffd700,
    },
    {
        id: 'phantom',
        name: '팬텀',
        grade: 'SS',
        hp: 150,
        attack: 50,
        speed: 6,
        price: 5500,
        ability: 'phase_shift',
        abilityDescription: '순간이동 + 2초 무적',
        color: 0x9f7aea,
    },
];

export function getTankById(id: string): TankData | undefined {
    return TANKS.find(tank => tank.id === id);
}

export function getTanksByGrade(grade: TankGrade): TankData[] {
    return TANKS.filter(tank => tank.grade === grade);
}
