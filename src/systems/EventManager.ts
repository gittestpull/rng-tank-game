import { Game } from '../Game';
import { GAME_CONFIG } from '../utils/constants';
import { FXManager } from './FXManager';
import { SoundManager } from './SoundManager';

export type EventType = 'none' | 'supply_drop' | 'sandstorm' | 'raid' | 'blood_moon';

export interface GameEvent {
    type: EventType;
    name: string;
    description: string;
    duration: number; // ms, 0 if instant
    isActive: boolean;
    onStart: (game: Game) => void;
    onUpdate: (game: Game, deltaMs: number) => void;
    onEnd: (game: Game) => void;
}

export class EventManager {
    private game: Game;
    private currentEvent: GameEvent | null = null;
    private eventTimer: number = 0;

    constructor(game: Game) {
        this.game = game;
    }

    public update(deltaMs: number): void {
        if (this.currentEvent && this.currentEvent.isActive) {
            this.currentEvent.onUpdate(this.game, deltaMs);

            if (this.currentEvent.duration > 0) {
                this.eventTimer -= deltaMs;
                if (this.eventTimer <= 0) {
                    this.endCurrentEvent();
                }
            }
        }
    }

    public triggerRandomEvent(): void {
        // 30% chance for an event each day
        if (Math.random() > 0.4) {
            // console.log('No event today');
            return;
        }

        const rand = Math.random();
        let type: EventType = 'none';

        if (rand < 0.35) {
            type = 'supply_drop';
        } else if (rand < 0.6) {
            type = 'sandstorm';
        } else if (rand < 0.85) {
            type = 'raid';
        } else {
            type = 'blood_moon';  // 15% chance
        }

        this.startEvent(type);
    }

    public startEvent(type: EventType): void {
        if (this.currentEvent) {
            this.endCurrentEvent();
        }

        switch (type) {
            case 'supply_drop':
                this.currentEvent = this.createSupplyDropEvent();
                break;
            case 'sandstorm':
                this.currentEvent = this.createSandstormEvent();
                break;
            case 'raid':
                this.currentEvent = this.createRaidEvent();
                break;
            case 'blood_moon':
                this.currentEvent = this.createBloodMoonEvent();
                break;
            default:
                return;
        }

        if (this.currentEvent) {
            console.log(`Starting Event: ${this.currentEvent.name}`);
            this.currentEvent.isActive = true;
            this.eventTimer = this.currentEvent.duration;
            this.currentEvent.onStart(this.game);

            // Notify Player
            this.game.getFXManager().createFloatingText(
                this.game.getPlayer().x,
                this.game.getPlayer().y - 100,
                `EVENT: ${this.currentEvent.name}!`,
                0xFFD700
            );
            this.game.getSoundManager().playSFX('powerup'); // Use powerup sound for event alert for now
        }
    }

    public endCurrentEvent(): void {
        if (this.currentEvent) {
            console.log(`Ending Event: ${this.currentEvent.name}`);
            this.currentEvent.onEnd(this.game);
            this.currentEvent.isActive = false;
            this.currentEvent = null;
        }
    }

    public getCurrentEvent(): GameEvent | null {
        return this.currentEvent;
    }

    // --- Events ---

    private createSupplyDropEvent(): GameEvent {
        return {
            type: 'supply_drop',
            name: '보급품 투하',
            description: '지도 어딘가에 보급품 상자가 떨어졌습니다!',
            duration: 0, // Instant trigger
            isActive: false,
            onStart: (game: Game) => {
                // Spawn a supply crate at random location
                const x = Math.random() * GAME_CONFIG.CANVAS_WIDTH;
                const y = Math.random() * GAME_CONFIG.CANVAS_HEIGHT;

                // Visual cue
                game.getFXManager().createExplosion(x, y, 0x00FF00, 20); // Green smoke
                game.getFXManager().createFloatingText(x, y, "SUPPLY DROP", 0x00FF00);

                // Give player a random item effect immediately for now (simplification)
                // Or ideally spawn an entity. 
                // Let's keep it simple: Instant reward for this iteration or spawn a special "pickup" entity?
                // Let's spawn a heal pickup logic reusing the heal drop logic but guaranteed.
                // For now, let's just heal the player and give some coins as a "Radio Supply"
                game.getPlayer().healPercent(50);
                game.addCoins(50);

                game.getFXManager().createFloatingText(game.getPlayer().x, game.getPlayer().y, "+50 HP & +50 Coins", 0x00FF00);
            },
            onUpdate: () => { },
            onEnd: () => { }
        };
    }

    private createSandstormEvent(): GameEvent {
        return {
            type: 'sandstorm',
            name: '모래폭풍',
            description: '시야가 좁아지고 이동속도가 느려집니다.',
            duration: 30000, // 30 seconds
            isActive: false,
            onStart: (game: Game) => {
                // Slow player
                game.getPlayer().speedMultiplier = 0.5;
                // Visual overlay could be handled in Game render or via FXManager
                // For now just text
            },
            onUpdate: (game: Game, deltaMs: number) => {
                // maybe apply small damage or push?
            },
            onEnd: (game: Game) => {
                game.getPlayer().speedMultiplier = 1.0;
                game.getFXManager().createFloatingText(game.getPlayer().x, game.getPlayer().y - 50, "Sandstorm Cleared", 0xFFFFFF);
            }
        };
    }

    private createRaidEvent(): GameEvent {
        return {
            type: 'raid',
            name: '기습 공격',
            description: '적들이 떼지어 몰려옵니다!',
            duration: 0, // Instant spawn
            isActive: false,
            onStart: (game: Game) => {
                // Immediate spawn of 5-10 enemies
                for (let i = 0; i < 8; i++) {
                    game.spawnEnemyForce(); // Need to expose/create this method in Game
                }
            },
            onUpdate: () => { },
            onEnd: () => { }
        };
    }

    private createBloodMoonEvent(): GameEvent {
        return {
            type: 'blood_moon',
            name: '블러드 문',
            description: '붉은 달이 떴습니다. 적들의 수가 2배가 됩니다!',
            duration: 60000,
            isActive: false,
            onStart: (game: Game) => {
                game.getFXManager().createFloatingText(game.getPlayer().x, game.getPlayer().y - 100, "BLOOD MOON RISES", 0xFF0000);
                game.getSoundManager().playBGM('boss'); // Use intense music
                // Actual double spawn logic is handled in Game.ts updateEnemies check
            },
            onUpdate: (game: Game, deltaMs: number) => {
                // Visual effect: Red Tint?
                // Handled in Game.ts updateBackground or similar
            },
            onEnd: (game: Game) => {
                game.getSoundManager().playBGM(game.getDayNightCycle().isNighttime() ? 'night' : 'day');
                game.getFXManager().createFloatingText(game.getPlayer().x, game.getPlayer().y - 100, "Blood Moon Fades...", 0xFFFFFF);
            }
        };
    }
}
