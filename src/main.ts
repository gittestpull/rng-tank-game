import { Application } from 'pixi.js';
import { GAME_CONFIG } from './utils/constants';
import { Game } from './Game';
import './style.css';

// HMR Cleanup
// Use a global variable to track the app instance across hot reloads
const globalApp = (window as any).__PIXI_APP__;
if (globalApp) {
  console.log('Destroying previous PixiJS app instance...');
  globalApp.destroy({ removeView: true });
}

async function main() {
  // Create PixiJS Application
  console.log('Creating PixiJS Application...');
  const app = new Application();
  (window as any).__PIXI_APP__ = app;

  await app.init({
    width: GAME_CONFIG.CANVAS_WIDTH,
    height: GAME_CONFIG.CANVAS_HEIGHT,
    backgroundColor: 0x0a0a0f,
    antialias: true,
    resolution: window.devicePixelRatio || 1,
    autoDensity: true,
    preference: 'webgl', // Force WebGL on macOS/Chrome where WebGPU might be unstable
  });

  // Add canvas to DOM
  const appDiv = document.getElementById('app');
  if (appDiv) {
    appDiv.innerHTML = ''; // Ensure clean slate
    appDiv.appendChild(app.canvas);
  }

  // Start game
  console.log('Starting Game instance...');
  new Game(app);
  console.log('Game instance started.');
}

main().catch(console.error);
