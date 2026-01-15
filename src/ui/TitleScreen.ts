import { Container, Graphics, Text, TextStyle } from 'pixi.js';
import { GAME_CONFIG } from '../utils/constants';
import { SaveManager } from '../systems/SaveManager';

export class TitleScreen extends Container {
    private onStart: () => void;
    private onUpgrade: () => void;
    private onContinue?: () => void;

    constructor(onStart: () => void, onUpgrade: () => void, onContinue?: () => void) {
        super();
        console.log('TitleScreen: Constructor');
        this.onStart = onStart;
        this.onUpgrade = onUpgrade;
        this.onContinue = onContinue;
        this.create();
    }

    private create(): void {
        // Background gradient
        const bg = new Graphics();
        bg.rect(0, 0, GAME_CONFIG.CANVAS_WIDTH, GAME_CONFIG.CANVAS_HEIGHT);
        bg.fill({ color: 0x0a0a0f });
        this.addChild(bg);

        // Animated background particles
        for (let i = 0; i < 50; i++) {
            const particle = new Graphics();
            particle.circle(0, 0, Math.random() * 3 + 1);
            particle.fill({ color: 0xffffff, alpha: Math.random() * 0.5 + 0.1 });
            particle.x = Math.random() * GAME_CONFIG.CANVAS_WIDTH;
            particle.y = Math.random() * GAME_CONFIG.CANVAS_HEIGHT;
            this.addChild(particle);
        }

        // Title
        const titleStyle = new TextStyle({
            fontFamily: 'Orbitron, sans-serif',
            fontSize: 120,
            fontWeight: '900',
            fill: '#ff6b6b', // Simplified to single color
            stroke: { color: '#000000', width: 8 },
            dropShadow: {
                color: '#ff6b6b',
                blur: 20,
                distance: 0,
            },
        });

        const title = new Text({ text: 'RNG', style: titleStyle });
        title.anchor.set(0.5);
        title.x = GAME_CONFIG.CANVAS_WIDTH / 2;
        title.y = GAME_CONFIG.CANVAS_HEIGHT / 2 - 120;
        this.addChild(title);

        // Subtitle
        const subtitleStyle = new TextStyle({
            fontFamily: 'Noto Sans KR, sans-serif',
            fontSize: 24,
            fill: '#a0aec0',
            letterSpacing: 8,
        });

        const subtitle = new Text({ text: 'TANK BATTLE GAME', style: subtitleStyle });
        subtitle.anchor.set(0.5);
        subtitle.x = GAME_CONFIG.CANVAS_WIDTH / 2;
        subtitle.y = GAME_CONFIG.CANVAS_HEIGHT / 2 - 40;
        this.addChild(subtitle);

        // Description
        const descStyle = new TextStyle({
            fontFamily: 'Noto Sans KR, sans-serif',
            fontSize: 16,
            fill: '#718096',
            align: 'center',
            lineHeight: 28,
        });

        const desc = new Text({
            text: '100일 동안 생존하고 탱크를 업그레이드하세요!\n밤에는 적이 출현하고, 낮에는 휴식을 취하세요.\n5일마다 상점에서 아이템을 구매할 수 있습니다.',
            style: descStyle
        });
        desc.anchor.set(0.5);
        desc.x = GAME_CONFIG.CANVAS_WIDTH / 2;
        desc.y = GAME_CONFIG.CANVAS_HEIGHT / 2 + 40;
        this.addChild(desc);

        // Check for saved run
        const hasSave = SaveManager.getInstance().hasRunData();
        let startBtnX = GAME_CONFIG.CANVAS_WIDTH / 2;
        let continueBtnX = GAME_CONFIG.CANVAS_WIDTH / 2;

        let btnY = GAME_CONFIG.CANVAS_HEIGHT / 2 + 150;

        if (hasSave && this.onContinue) {
            // If save exists, place side-by-side
            startBtnX = GAME_CONFIG.CANVAS_WIDTH / 2 - 130;
            continueBtnX = GAME_CONFIG.CANVAS_WIDTH / 2 + 130;
        }

        // Start button (New Game)
        const startBtn = new Container();
        startBtn.x = startBtnX;
        startBtn.y = btnY;

        const btnBg = new Graphics();
        btnBg.roundRect(-120, -30, 240, 60, 10);
        btnBg.fill({ color: 0xff6b6b });
        btnBg.stroke({ width: 3, color: 0xffffff });
        startBtn.addChild(btnBg);

        const btnText = new Text({
            text: hasSave ? '↺ 새 게임' : '▶ 게임 시작',
            style: new TextStyle({
                fontFamily: 'Noto Sans KR, sans-serif',
                fontSize: 24,
                fontWeight: 'bold',
                fill: '#ffffff',
            })
        });
        btnText.anchor.set(0.5);
        startBtn.addChild(btnText);

        startBtn.eventMode = 'static';
        startBtn.cursor = 'pointer';
        startBtn.on('pointerdown', () => this.onStart());
        startBtn.on('pointerover', () => {
            btnBg.clear();
            btnBg.roundRect(-120, -30, 240, 60, 10);
            btnBg.fill({ color: 0xff8787 });
            btnBg.stroke({ width: 3, color: 0xffffff });
        });
        startBtn.on('pointerout', () => {
            btnBg.clear();
            btnBg.roundRect(-120, -30, 240, 60, 10);
            btnBg.fill({ color: 0xff6b6b });
            btnBg.stroke({ width: 3, color: 0xffffff });
        });
        this.addChild(startBtn);

        // Continue Button (if save exists)
        if (hasSave && this.onContinue) {
            const continueBtn = new Container();
            continueBtn.x = continueBtnX;
            continueBtn.y = btnY;

            const contBg = new Graphics();
            contBg.roundRect(-120, -30, 240, 60, 10);
            contBg.fill({ color: 0x48bb78 }); // Green
            contBg.stroke({ width: 3, color: 0xffffff });
            continueBtn.addChild(contBg);

            const contText = new Text({
                text: '▶ 이어하기',
                style: new TextStyle({
                    fontFamily: 'Noto Sans KR, sans-serif',
                    fontSize: 24,
                    fontWeight: 'bold',
                    fill: '#ffffff',
                })
            });
            contText.anchor.set(0.5);
            continueBtn.addChild(contText);

            continueBtn.eventMode = 'static';
            continueBtn.cursor = 'pointer';
            continueBtn.on('pointerdown', () => this.onContinue && this.onContinue());
            continueBtn.on('pointerover', () => {
                contBg.clear();
                contBg.roundRect(-120, -30, 240, 60, 10);
                contBg.fill({ color: 0x68d391 });
                contBg.stroke({ width: 3, color: 0xffffff });
            });
            continueBtn.on('pointerout', () => {
                contBg.clear();
                contBg.roundRect(-120, -30, 240, 60, 10);
                contBg.fill({ color: 0x48bb78 });
                contBg.stroke({ width: 3, color: 0xffffff });
            });
            this.addChild(continueBtn);
        }

        // Upgrade Button (Below start/continue)
        const upgradeBtn = new Container();
        upgradeBtn.x = GAME_CONFIG.CANVAS_WIDTH / 2;
        upgradeBtn.y = btnY + 80;

        const upgBg = new Graphics();
        upgBg.roundRect(-100, -25, 200, 50, 10);
        upgBg.fill({ color: 0x4a5568 });
        upgBg.stroke({ width: 2, color: 0xffd700 });
        upgradeBtn.addChild(upgBg);

        const upgText = new Text({
            text: 'UPGRADES',
            style: new TextStyle({
                fontFamily: 'Orbitron',
                fontSize: 20,
                fontWeight: 'bold',
                fill: '#ffd700',
            })
        });
        upgText.anchor.set(0.5);
        upgradeBtn.addChild(upgText);

        upgradeBtn.eventMode = 'static';
        upgradeBtn.cursor = 'pointer';
        upgradeBtn.on('pointerdown', () => this.onUpgrade());

        this.addChild(upgradeBtn);

        // Controls hint
        const controlsStyle = new TextStyle({
            fontFamily: 'Noto Sans KR, sans-serif',
            fontSize: 14,
            fill: '#4a5568',
            align: 'center',
        });

        const controls = new Text({
            text: '조작: WASD/방향키 - 이동 | 마우스 - 조준 | 클릭 - 발사 | SPACE - 상점/능력',
            style: controlsStyle
        });
        controls.anchor.set(0.5);
        controls.x = GAME_CONFIG.CANVAS_WIDTH / 2;
        controls.y = GAME_CONFIG.CANVAS_HEIGHT - 50;
        this.addChild(controls);

        // Grade legend
        const legendStyle = new TextStyle({
            fontFamily: 'Noto Sans KR, sans-serif',
            fontSize: 12,
            fill: '#4a5568',
        });

        const legend = new Text({
            text: '탱크 등급: D → B → A → S → SS',
            style: legendStyle
        });
        legend.anchor.set(0.5);
        legend.x = GAME_CONFIG.CANVAS_WIDTH / 2;
        legend.y = GAME_CONFIG.CANVAS_HEIGHT - 25;
        this.addChild(legend);

        // Listen for Enter key
        const keyHandler = (e: KeyboardEvent) => {
            if (e.code === 'Enter' || e.code === 'Space') {
                window.removeEventListener('keydown', keyHandler);
                if (SaveManager.getInstance().hasRunData() && this.onContinue) {
                    this.onContinue();
                } else {
                    this.onStart();
                }
            }
        };
        window.addEventListener('keydown', keyHandler);
    }
}
