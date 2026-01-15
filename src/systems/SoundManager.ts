export class SoundManager {
    private static instance: SoundManager;
    private bgmAudio: HTMLAudioElement | null = null;
    private sfxEnabled: boolean = true;
    private bgmEnabled: boolean = true;
    private initialized: boolean = false;

    // Volume settings
    private masterVolume: number = 0.5;
    private sfxVolume: number = 0.7;
    private bgmVolume: number = 0.4;

    private constructor() {
        // Private constructor for singleton
    }

    public static getInstance(): SoundManager {
        if (!SoundManager.instance) {
            SoundManager.instance = new SoundManager();
        }
        return SoundManager.instance;
    }

    public playBGM(type: 'day' | 'night' | 'boss' | 'menu'): void {
        if (!this.bgmEnabled) return;

        // Placeholder for BGM logic
        // In a real implementation, we would load audio files here
        // For now, we'll just log
        // console.log(`[SoundManager] Playing BGM: ${type}`);
    }

    public playSFX(name: 'shoot' | 'explosion' | 'hit' | 'collect' | 'ui_click' | 'powerup' | 'critical_hit' | 'level_up' | 'game_over' | 'low_hp'): void {
        if (!this.sfxEnabled) return;

        // Placeholder for SFX logic
        // console.log(`[SoundManager] Playing SFX: ${name}`);
    }

    public toggleMute(): void {
        this.sfxEnabled = !this.sfxEnabled;
        this.bgmEnabled = !this.bgmEnabled;

        if (!this.bgmEnabled && this.bgmAudio) {
            this.bgmAudio.pause();
        }
    }

    public setVolume(volume: number): void {
        this.masterVolume = Math.max(0, Math.min(1, volume));
        if (this.bgmAudio) {
            this.bgmAudio.volume = this.masterVolume * this.bgmVolume;
        }
    }
}
