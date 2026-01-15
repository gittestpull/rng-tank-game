import { Container, Graphics, Text, TextStyle } from 'pixi.js';
import { GAME_CONFIG } from '../utils/constants';

export class PauseMenu extends Container {
    constructor(onResume: () => void, onSave: () => void) {
        super();

        // Dark overlay
        const overlay = new Graphics();
        overlay.rect(0, 0, GAME_CONFIG.CANVAS_WIDTH, GAME_CONFIG.CANVAS_HEIGHT);
        overlay.fill({ color: 0x000000, alpha: 0.6 });
        overlay.eventMode = 'static'; // Block clicks behind
        this.addChild(overlay);

        // Menu Box
        const boxWidth = 320;
        const boxHeight = 280;
        const boxX = (GAME_CONFIG.CANVAS_WIDTH - boxWidth) / 2;
        const boxY = (GAME_CONFIG.CANVAS_HEIGHT - boxHeight) / 2;

        const box = new Graphics();
        box.roundRect(boxX, boxY, boxWidth, boxHeight, 15);
        box.fill({ color: 0x2d3748 });
        box.stroke({ width: 3, color: 0xa0aec0 });
        this.addChild(box);

        // Title
        const titleStyle = new TextStyle({
            fontFamily: 'Orbitron, sans-serif',
            fontSize: 32,
            fontWeight: 'bold',
            fill: '#ffffff',
            dropShadow: {
                color: '#000000',
                blur: 4,
                distance: 2,
            },
        });

        const title = new Text({ text: 'PAUSED', style: titleStyle });
        title.anchor.set(0.5);
        title.x = GAME_CONFIG.CANVAS_WIDTH / 2;
        title.y = boxY + 50;
        this.addChild(title);

        // Resume Button
        const resumeBtn = this.createButton("Resume Game", boxWidth / 2 + 30, () => onResume());
        resumeBtn.x = GAME_CONFIG.CANVAS_WIDTH / 2;
        resumeBtn.y = boxY + 120;
        this.addChild(resumeBtn);

        // Save Button
        const saveBtn = this.createButton("Save Game", boxWidth / 2 + 30, () => {
            onSave();
            // Maybe show some feedback?
        }, 0x38a169); // Green color
        saveBtn.x = GAME_CONFIG.CANVAS_WIDTH / 2;
        saveBtn.y = boxY + 190;
        this.addChild(saveBtn);

        // Info Text
        const infoStyle = new TextStyle({
            fontFamily: 'Noto Sans KR, sans-serif',
            fontSize: 14,
            fill: '#718096',
        });

        const info = new Text({
            text: 'Press [ESC] to Resume',
            style: infoStyle
        });
        info.anchor.set(0.5);
        info.x = GAME_CONFIG.CANVAS_WIDTH / 2;
        info.y = boxY + 250;
        this.addChild(info);
        this.addChild(info);
    }

    public showSaveFeedback(): void {
        const feedback = new Text({
            text: 'Saved!',
            style: new TextStyle({
                fontFamily: 'Orbitron, sans-serif',
                fontSize: 24,
                fontWeight: 'bold',
                fill: '#48bb78',
                stroke: { color: '#ffffff', width: 2 }
            })
        });
        feedback.anchor.set(0.5);
        feedback.x = GAME_CONFIG.CANVAS_WIDTH / 2;
        feedback.y = (GAME_CONFIG.CANVAS_HEIGHT - 280) / 2 + 250; // Bottom of box

        this.addChild(feedback);

        // Animate up and fade out
        let tick = 0;
        const animate = () => {
            tick += 0.05;
            feedback.y -= 1;
            feedback.alpha -= 0.02;
            if (feedback.alpha <= 0) {
                this.removeChild(feedback);
                feedback.destroy();
            } else {
                requestAnimationFrame(animate);
            }
        };
        requestAnimationFrame(animate);
    }

    private createButton(text: string, width: number, onClick: () => void, color: number = 0x4a5568): Container {
        const btn = new Container();

        const bg = new Graphics();
        bg.roundRect(-width / 2, -25, width, 50, 10);
        bg.fill({ color: color });
        bg.stroke({ width: 2, color: 0xffffff });
        btn.addChild(bg);

        const btnText = new Text({
            text: text,
            style: new TextStyle({
                fontFamily: 'Noto Sans KR, sans-serif',
                fontSize: 18,
                fontWeight: 'bold',
                fill: '#ffffff',
            })
        });
        btnText.anchor.set(0.5);
        btn.addChild(btnText);

        btn.eventMode = 'static';
        btn.cursor = 'pointer';
        btn.on('pointerdown', onClick);
        btn.on('pointerover', () => {
            bg.alpha = 0.8;
        });
        btn.on('pointerout', () => {
            bg.alpha = 1.0;
        });

        return btn;
    }
}
