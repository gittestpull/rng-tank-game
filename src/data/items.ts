export interface ItemData {
    id: string;
    name: string;
    description: string;
    price: number;
    type: 'hp' | 'attack' | 'speed' | 'special' | 'passive';
    value: number;
    icon: string;
}

export const ITEMS: ItemData[] = [
    // HP 업그레이드
    {
        id: 'hp_boost_1',
        name: 'HP 강화 I',
        description: '최대 HP +20',
        price: 50,
        type: 'hp',
        value: 20,
        icon: '❤️',
    },
    {
        id: 'hp_boost_2',
        name: 'HP 강화 II',
        description: '최대 HP +50',
        price: 120,
        type: 'hp',
        value: 50,
        icon: '💖',
    },
    {
        id: 'hp_boost_3',
        name: 'HP 강화 III',
        description: '최대 HP +100',
        price: 250,
        type: 'hp',
        value: 100,
        icon: '💝',
    },

    // 공격력 업그레이드
    {
        id: 'attack_boost_1',
        name: '공격력 강화 I',
        description: '공격력 +5',
        price: 60,
        type: 'attack',
        value: 5,
        icon: '⚔️',
    },
    {
        id: 'attack_boost_2',
        name: '공격력 강화 II',
        description: '공격력 +12',
        price: 150,
        type: 'attack',
        value: 12,
        icon: '🗡️',
    },
    {
        id: 'attack_boost_3',
        name: '공격력 강화 III',
        description: '공격력 +25',
        price: 300,
        type: 'attack',
        value: 25,
        icon: '🔥',
    },

    // 속도 업그레이드
    {
        id: 'speed_boost_1',
        name: '속도 강화 I',
        description: '이동속도 +1',
        price: 80,
        type: 'speed',
        value: 1,
        icon: '💨',
    },
    {
        id: 'speed_boost_2',
        name: '속도 강화 II',
        description: '이동속도 +2',
        price: 180,
        type: 'speed',
        value: 2,
        icon: '⚡',
    },

    // 특수 아이템 (즉시 사용)
    {
        id: 'heal_potion',
        name: 'HP 회복 물약',
        description: 'HP 50% 회복',
        price: 30,
        type: 'special',
        value: 50,
        icon: '🧪',
    },
    {
        id: 'full_heal',
        name: '완전 회복 물약',
        description: 'HP 100% 회복',
        price: 100,
        type: 'special',
        value: 100,
        icon: '✨',
    },
    {
        id: 'nuke',
        name: '핵폭탄',
        description: '화면의 모든 적을 제거',
        price: 600,
        type: 'special',
        value: 9999,
        icon: '☢️',
    },
    {
        id: 'freeze',
        name: '시간 정지',
        description: '5초간 모든 적 정지',
        price: 400,
        type: 'special',
        value: 5000,
        icon: '❄️',
    },

    // 패시브 아이템 (영구 효과)
    {
        id: 'collision_immunity',
        name: '충돌 보호막',
        description: '탱크 충돌 시 데미지 면역',
        price: 200,
        type: 'passive',
        value: 1,
        icon: '🛡️',
    },
    {
        id: 'night_vision',
        name: '야간 조준경',
        description: '밤에 총알이 빛나서 잘 보임',
        price: 150,
        type: 'passive',
        value: 1,
        icon: '🔦',
    },
    {
        id: 'terrain_boots',
        name: '전지형 궤도',
        description: '지형 속도 패널티 50% 감소',
        price: 250,
        type: 'passive',
        value: 1,
        icon: '🥾',
    },
    {
        id: 'bush_camo',
        name: '위장망',
        description: '풀숲에서 적에게 발각되지 않음',
        price: 180,
        type: 'passive',
        value: 1,
        icon: '🌿',
    },
];

export function getItemById(id: string): ItemData | undefined {
    return ITEMS.find(item => item.id === id);
}

export function getItemsByType(type: ItemData['type']): ItemData[] {
    return ITEMS.filter(item => item.type === type);
}

