import { Container, Graphics, Text, TextStyle } from 'pixi.js';
import { GAME_CONFIG } from '../utils/constants';

export class GameOverScreen extends Container {
    private onRestart: () => void;
    private isVictory: boolean;
    private day: number;
    private kills: number;
    private coins: number;

    constructor(
        isVictory: boolean,
        day: number,
        kills: number,
        coins: number,
        onRestart: () => void
    ) {
        super();
        this.isVictory = isVictory;
        this.day = day;
        this.kills = kills;
        this.coins = coins;
        this.onRestart = onRestart;
        this.create();
    }

    private create(): void {
        // Overlay
        const overlay = new Graphics();
        overlay.rect(0, 0, GAME_CONFIG.CANVAS_WIDTH, GAME_CONFIG.CANVAS_HEIGHT);
        overlay.fill({ color: 0x000000, alpha: 0.85 });
        this.addChild(overlay);

        // Result text
        const resultStyle = new TextStyle({
            fontFamily: 'Orbitron, sans-serif',
            fontSize: 72,
            fontWeight: 'bold',
            fill: this.isVictory ? '#48bb78' : '#e53e3e',
            stroke: { color: '#000000', width: 6 },
            dropShadow: {
                color: this.isVictory ? '#48bb78' : '#e53e3e',
                blur: 15,
                distance: 0,
            },
        });

        const result = new Text({
            text: this.isVictory ? '🏆 VICTORY!' : '💀 GAME OVER',
            style: resultStyle
        });
        result.anchor.set(0.5);
        result.x = GAME_CONFIG.CANVAS_WIDTH / 2;
        result.y = GAME_CONFIG.CANVAS_HEIGHT / 2 - 150;
        this.addChild(result);

        // Stats
        const statsStyle = new TextStyle({
            fontFamily: 'Noto Sans KR, sans-serif',
            fontSize: 24,
            fill: '#ffffff',
            align: 'center',
            lineHeight: 40,
        });

        const victoryMessage = this.isVictory
            ? '축하합니다! 100일을 생존하고 보스를 처치했습니다!'
            : `${this.day}일차에서 탱크가 파괴되었습니다.`;

        const stats = new Text({
            text: `${victoryMessage}\n\n📅 생존일: ${this.day}일\n💀 처치한 적: ${this.kills}마리\n🪙 획득 코인: ${this.coins}`,
            style: statsStyle
        });
        stats.anchor.set(0.5);
        stats.x = GAME_CONFIG.CANVAS_WIDTH / 2;
        stats.y = GAME_CONFIG.CANVAS_HEIGHT / 2;
        this.addChild(stats);

        // Restart button
        const restartBtn = new Container();
        restartBtn.x = GAME_CONFIG.CANVAS_WIDTH / 2;
        restartBtn.y = GAME_CONFIG.CANVAS_HEIGHT / 2 + 150;

        const btnBg = new Graphics();
        btnBg.roundRect(-120, -30, 240, 60, 10);
        btnBg.fill({ color: 0x4a5568 });
        btnBg.stroke({ width: 3, color: 0xffffff });
        restartBtn.addChild(btnBg);

        const btnText = new Text({
            text: '🔄 다시 시작',
            style: new TextStyle({
                fontFamily: 'Noto Sans KR, sans-serif',
                fontSize: 24,
                fontWeight: 'bold',
                fill: '#ffffff',
            })
        });
        btnText.anchor.set(0.5);
        restartBtn.addChild(btnText);

        restartBtn.eventMode = 'static';
        restartBtn.cursor = 'pointer';
        restartBtn.on('pointerdown', () => this.onRestart());
        restartBtn.on('pointerover', () => {
            btnBg.clear();
            btnBg.roundRect(-120, -30, 240, 60, 10);
            btnBg.fill({ color: 0x5a6a7a });
            btnBg.stroke({ width: 3, color: 0xffffff });
        });
        restartBtn.on('pointerout', () => {
            btnBg.clear();
            btnBg.roundRect(-120, -30, 240, 60, 10);
            btnBg.fill({ color: 0x4a5568 });
            btnBg.stroke({ width: 3, color: 0xffffff });
        });

        this.addChild(restartBtn);

        // Listen for Enter key
        const keyHandler = (e: KeyboardEvent) => {
            if (e.code === 'Enter' || e.code === 'Space') {
                window.removeEventListener('keydown', keyHandler);
                this.onRestart();
            }
        };
        window.addEventListener('keydown', keyHandler);
    }
}
