import { Application } from 'pixi.js';
import { GAME_CONFIG } from './utils/constants';
import { Game } from './Game';
import './style.css';

async function main() {
  // Create PixiJS Application
  const app = new Application();

  await app.init({
    width: GAME_CONFIG.CANVAS_WIDTH,
    height: GAME_CONFIG.CANVAS_HEIGHT,
    backgroundColor: 0x0a0a0f,
    antialias: true,
    resolution: window.devicePixelRatio || 1,
    autoDensity: true,
  });

  // Add canvas to DOM
  const appDiv = document.getElementById('app');
  if (appDiv) {
    appDiv.appendChild(app.canvas);
  }

  // Start game
  new Game(app);
}

main().catch(console.error);
