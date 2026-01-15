import { Container, Graphics, Text, TextStyle } from 'pixi.js';
import { GAME_CONFIG } from '../utils/constants';

export class PauseMenu extends Container {
    constructor(onResume: () => void) {
        super();

        // Dark overlay
        const overlay = new Graphics();
        overlay.rect(0, 0, GAME_CONFIG.CANVAS_WIDTH, GAME_CONFIG.CANVAS_HEIGHT);
        overlay.fill({ color: 0x000000, alpha: 0.6 });
        this.addChild(overlay);

        // Menu Box
        const boxWidth = 300;
        const boxHeight = 200;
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
        title.y = boxY + 40;
        this.addChild(title);

        // Resume Instructions
        const infoStyle = new TextStyle({
            fontFamily: 'Noto Sans KR, sans-serif',
            fontSize: 18,
            fill: '#cbd5e0',
            align: 'center',
        });

        const info = new Text({
            text: 'Press [ESC] to Resume',
            style: infoStyle
        });
        info.anchor.set(0.5);
        info.x = GAME_CONFIG.CANVAS_WIDTH / 2;
        info.y = boxY + 100;
        this.addChild(info);

        // Volume Settings (Placeholder visual)
        const volText = new Text({
            text: 'Volume: 100%',
            style: new TextStyle({
                fontSize: 14,
                fill: '#a0aec0'
            })
        });
        volText.anchor.set(0.5);
        volText.x = GAME_CONFIG.CANVAS_WIDTH / 2;
        volText.y = boxY + 150;
        this.addChild(volText);
    }
}
