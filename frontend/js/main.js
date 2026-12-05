import { Game } from './core/Game.js';

window.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('game-canvas');
  if (!canvas) {
    console.error('Game canvas #game-canvas not found.');
    return;
  }
  const game = new Game(canvas);
  game.boot().catch((err) => {
    console.error('Failed to boot Crevasse Bridge:', err);
  });
});
