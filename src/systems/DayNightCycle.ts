import { GAME_CONFIG, TimeOfDay } from '../utils/constants';

export interface DayNightState {
    currentDay: number;
    timeOfDay: TimeOfDay;
    timeRemaining: number; // ms remaining in current period
    totalTimeElapsed: number;
}

export class DayNightCycle {
    public currentDay: number = 1;
    public timeOfDay: TimeOfDay = TimeOfDay.DAY;
    public timeRemaining: number = GAME_CONFIG.DAY_DURATION_MS;
    public totalTimeElapsed: number = 0;

    private onDayChange?: (day: number) => void;
    private onTimeChange?: (timeOfDay: TimeOfDay) => void;
    private onGameEnd?: (victory: boolean) => void;

    constructor(
        onDayChange?: (day: number) => void,
        onTimeChange?: (timeOfDay: TimeOfDay) => void,
        onGameEnd?: (victory: boolean) => void
    ) {
        this.onDayChange = onDayChange;
        this.onTimeChange = onTimeChange;
        this.onGameEnd = onGameEnd;
    }

    public update(deltaMs: number): void {
        this.totalTimeElapsed += deltaMs;
        this.timeRemaining -= deltaMs;

        if (this.timeRemaining <= 0) {
            this.advanceTime();
        }
    }

    private advanceTime(): void {
        if (this.timeOfDay === TimeOfDay.DAY) {
            // Day -> Night
            this.timeOfDay = TimeOfDay.NIGHT;
            this.timeRemaining = GAME_CONFIG.NIGHT_DURATION_MS;
            this.onTimeChange?.(TimeOfDay.NIGHT);
        } else {
            // Night -> Next Day
            this.timeOfDay = TimeOfDay.DAY;
            this.timeRemaining = GAME_CONFIG.DAY_DURATION_MS;
            this.currentDay++;

            this.onTimeChange?.(TimeOfDay.DAY);
            this.onDayChange?.(this.currentDay);

            // Check if game should end (after beating day 100 boss)
            if (this.currentDay > GAME_CONFIG.TOTAL_DAYS) {
                this.onGameEnd?.(true); // Victory!
            }
        }
    }

    public isShopAvailable(): boolean {
        // 5의 배수 일에 상점 이용 가능
        return this.currentDay % GAME_CONFIG.SHOP_INTERVAL === 0;
    }

    public isDaytime(): boolean {
        return this.timeOfDay === TimeOfDay.DAY;
    }

    public isNighttime(): boolean {
        return this.timeOfDay === TimeOfDay.NIGHT;
    }

    public isBossDay(): boolean {
        return this.currentDay === GAME_CONFIG.TOTAL_DAYS;
    }

    public getTimeRemainingFormatted(): string {
        const seconds = Math.ceil(this.timeRemaining / 1000);
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    }

    public getProgress(): number {
        const totalDuration = this.timeOfDay === TimeOfDay.DAY
            ? GAME_CONFIG.DAY_DURATION_MS
            : GAME_CONFIG.NIGHT_DURATION_MS;
        return 1 - (this.timeRemaining / totalDuration);
    }

    public getState(): DayNightState {
        return {
            currentDay: this.currentDay,
            timeOfDay: this.timeOfDay,
            timeRemaining: this.timeRemaining,
            totalTimeElapsed: this.totalTimeElapsed,
        };
    }

    public reset(): void {
        this.currentDay = 1;
        this.timeOfDay = TimeOfDay.DAY;
        this.timeRemaining = GAME_CONFIG.DAY_DURATION_MS;
        this.totalTimeElapsed = 0;
    }
}
