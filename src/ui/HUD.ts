import { Container, Graphics, Text, TextStyle } from 'pixi.js';
import { GAME_CONFIG, TimeOfDay, GRADE_COLORS, GRADE_NAMES } from '../utils/constants';
import { DayNightCycle } from '../systems/DayNightCycle';
import { PlayerTank } from '../entities/PlayerTank';
import { EnemyTank } from '../entities/EnemyTank';

export class HUD extends Container {
    private dayNightCycle: DayNightCycle;
    private player: PlayerTank;
    private enemies: EnemyTank[];
    private coins: { value: number };

    // UI Elements
    private dayText: Text;
    private timeText: Text;
    private coinsText: Text;
    private hpText: Text;
    private attackText: Text;
    private gradeText: Text;
    private shopNotice: Container;
    private timeBar: Graphics;
    private timeBarBg: Graphics;
    private dayNightIcon: Graphics;
    private dayNightIcon: Graphics;
    private bossWarning: Text;
    private minimapBg: Graphics;
    private minimapContent: Graphics;

    constructor(dayNightCycle: DayNightCycle, player: PlayerTank, enemies: EnemyTank[], coins: { value: number }) {
        super();
        this.enemies = enemies;

        this.dayNightCycle = dayNightCycle;
        this.player = player;
        this.coins = coins;

        this.createUI();
    }

    private createUI(): void {
        const titleStyle = new TextStyle({
            fontFamily: 'Orbitron, sans-serif',
            fontSize: 24,
            fontWeight: 'bold',
            fill: '#ffffff',
            dropShadow: {
                color: '#000000',
                blur: 4,
                distance: 2,
            },
        });

        const infoStyle = new TextStyle({
            fontFamily: 'Noto Sans KR, sans-serif',
            fontSize: 18,
            fill: '#ffffff',
            dropShadow: {
                color: '#000000',
                blur: 2,
                distance: 1,
            },
        });

        const coinStyle = new TextStyle({
            fontFamily: 'Orbitron, sans-serif',
            fontSize: 22,
            fontWeight: 'bold',
            fill: '#ffd700',
            dropShadow: {
                color: '#000000',
                blur: 4,
                distance: 2,
            },
        });

        // Day counter (top left)
        this.dayText = new Text({ text: 'Day 1 / 100', style: titleStyle });
        this.dayText.x = 20;
        this.dayText.y = 20;
        this.addChild(this.dayText);

        // Time remaining
        this.timeText = new Text({ text: '2:00', style: infoStyle });
        this.timeText.x = 20;
        this.timeText.y = 50;
        this.addChild(this.timeText);

        // Day/Night icon
        this.dayNightIcon = new Graphics();
        this.dayNightIcon.x = 180;
        this.dayNightIcon.y = 35;
        this.addChild(this.dayNightIcon);
        this.updateDayNightIcon();

        // Time progress bar
        this.timeBarBg = new Graphics();
        this.timeBarBg.rect(20, 80, 200, 8);
        this.timeBarBg.fill({ color: 0x1a1a2e, alpha: 0.8 });
        this.addChild(this.timeBarBg);

        this.timeBar = new Graphics();
        this.addChild(this.timeBar);

        // Coins (top right)
        this.coinsText = new Text({ text: '🪙 0', style: coinStyle });
        this.coinsText.anchor.set(1, 0);
        this.coinsText.x = GAME_CONFIG.CANVAS_WIDTH - 20;
        this.coinsText.y = 20;
        this.addChild(this.coinsText);

        // Player stats (bottom left)
        this.hpText = new Text({ text: 'HP: 100/100', style: infoStyle });
        this.hpText.x = 20;
        this.hpText.y = GAME_CONFIG.CANVAS_HEIGHT - 80;
        this.addChild(this.hpText);

        this.attackText = new Text({ text: 'ATK: 10', style: infoStyle });
        this.attackText.x = 20;
        this.attackText.y = GAME_CONFIG.CANVAS_HEIGHT - 55;
        this.addChild(this.attackText);

        this.gradeText = new Text({ text: 'D등급', style: infoStyle });
        this.gradeText.x = 20;
        this.gradeText.y = GAME_CONFIG.CANVAS_HEIGHT - 30;
        this.addChild(this.gradeText);

        // Shop notice
        this.shopNotice = new Container();
        this.shopNotice.visible = false;

        const shopBg = new Graphics();
        shopBg.roundRect(0, 0, 250, 50, 10);
        shopBg.fill({ color: 0x2d3748, alpha: 0.9 });
        shopBg.stroke({ width: 2, color: 0xffd700 });
        this.shopNotice.addChild(shopBg);

        const shopText = new Text({
            text: '🛒 상점 이용 가능!\n[E] 상점 열기',
            style: new TextStyle({
                fontFamily: 'Noto Sans KR, sans-serif',
                fontSize: 14,
                fill: '#ffd700',
                align: 'center',
            })
        });
        shopText.x = 125;
        shopText.y = 25;
        shopText.anchor.set(0.5);
        this.shopNotice.addChild(shopText);

        this.shopNotice.x = GAME_CONFIG.CANVAS_WIDTH / 2 - 125;
        this.shopNotice.y = 100;
        this.addChild(this.shopNotice);

        // Boss warning
        this.bossWarning = new Text({
            text: '⚠️ 100일차 - 보스 출현! ⚠️',
            style: new TextStyle({
                fontFamily: 'Orbitron, sans-serif',
                fontSize: 28,
                fontWeight: 'bold',
                fill: '#ff0000',
                dropShadow: {
                    color: '#000000',
                    blur: 6,
                    distance: 3,
                },
            })
        });
        this.bossWarning.anchor.set(0.5);
        this.bossWarning.x = GAME_CONFIG.CANVAS_WIDTH / 2;
        this.bossWarning.y = 60;
        this.bossWarning.visible = false;
        this.addChild(this.bossWarning);

        // Minimap (Bottom Right)
        this.minimapBg = new Graphics();
        this.minimapBg.rect(0, 0, 150, 150);
        this.minimapBg.fill({ color: 0x000000, alpha: 0.7 });
        this.minimapBg.stroke({ width: 2, color: 0xFFFFFF });
        this.minimapBg.x = GAME_CONFIG.CANVAS_WIDTH - 170;
        this.minimapBg.y = GAME_CONFIG.CANVAS_HEIGHT - 170;
        this.addChild(this.minimapBg);

        this.minimapContent = new Graphics();
        this.minimapContent.x = this.minimapBg.x;
        this.minimapContent.y = this.minimapBg.y;
        this.addChild(this.minimapContent);
    }

    private updateDayNightIcon(): void {
        this.dayNightIcon.clear();

        if (this.dayNightCycle.isDaytime()) {
            // Sun
            this.dayNightIcon.circle(0, 0, 12);
            this.dayNightIcon.fill({ color: 0xffd700 });

            // Rays
            for (let i = 0; i < 8; i++) {
                const angle = (i / 8) * Math.PI * 2;
                this.dayNightIcon.moveTo(Math.cos(angle) * 15, Math.sin(angle) * 15);
                this.dayNightIcon.lineTo(Math.cos(angle) * 20, Math.sin(angle) * 20);
                this.dayNightIcon.stroke({ width: 2, color: 0xffd700 });
            }
        } else {
            // Moon
            this.dayNightIcon.circle(0, 0, 12);
            this.dayNightIcon.fill({ color: 0xc0c0c0 });
            this.dayNightIcon.circle(5, -3, 10);
            this.dayNightIcon.fill({ color: 0x1a1a2e }); // Cut out part for crescent
        }
    }

    public update(): void {
        const state = this.dayNightCycle.getState();

        // Update day text
        this.dayText.text = `Day ${state.currentDay} / ${GAME_CONFIG.TOTAL_DAYS}`;

        // Update time
        this.timeText.text = `${state.timeOfDay === TimeOfDay.DAY ? '☀️ 낮' : '🌙 밤'} ${this.dayNightCycle.getTimeRemainingFormatted()}`;

        // Update time bar
        const progress = this.dayNightCycle.getProgress();
        const barColor = state.timeOfDay === TimeOfDay.DAY ? 0xffd700 : 0x6366f1;
        this.timeBar.clear();
        this.timeBar.rect(20, 80, 200 * progress, 8);
        this.timeBar.fill({ color: barColor });

        // Update coins
        this.coinsText.text = `🪙 ${this.coins.value}`;

        // Update player stats
        const maxHp = this.player.getTotalMaxHp();
        this.hpText.text = `HP: ${Math.ceil(this.player.currentHp)}/${maxHp}`;
        this.attackText.text = `ATK: ${this.player.getTotalAttack()}`;

        const grade = this.player.tankData.grade;
        this.gradeText.text = `등급: ${(GRADE_NAMES as any)[grade]} (${grade})`;
        this.gradeText.style.fill = `#${((GRADE_COLORS as any)[grade] || 0xFFFFFF).toString(16).padStart(6, '0')}`;

        // Update day/night icon
        this.updateDayNightIcon();

        // Show/hide shop notice
        this.shopNotice.visible = this.dayNightCycle.isShopAvailable() && state.timeOfDay === TimeOfDay.DAY;

        // Boss warning
        this.bossWarning.visible = this.dayNightCycle.isBossDay() && state.timeOfDay === TimeOfDay.NIGHT;
        if (this.bossWarning.visible) {
            this.bossWarning.alpha = 0.5 + Math.sin(Date.now() / 200) * 0.5;
        }

        this.updateMinimap();
    }

    private updateMinimap(): void {
        this.minimapContent.clear();

        const mapScale = 150 / Math.max(GAME_CONFIG.CANVAS_WIDTH, GAME_CONFIG.CANVAS_HEIGHT);

        // Player (Green)
        const px = this.player.x * mapScale;
        const py = this.player.y * mapScale;

        // Ensure player is within bounds of minimap visually (though game logic ensures they are on screen)
        this.minimapContent.circle(px, py, 3);
        this.minimapContent.fill({ color: 0x00FF00 });

        // Enemies (Red)
        for (const enemy of this.enemies) {
            const ex = enemy.x * mapScale;
            const ey = enemy.y * mapScale;

            this.minimapContent.circle(ex, ey, enemy.isBoss ? 5 : 2);
            this.minimapContent.fill({ color: enemy.isBoss ? 0xFF0000 : 0xFF5555 });
        }
    }
}
}
