import { DifficultyManager } from './DifficultyManager.js';

/**
 * Tracks flash precision grades, death penalties, and final stage score breakdowns.
 */
export class ScoreManager {
  constructor(eventBus) {
    this.eventBus = eventBus;
    this.score = 0;
    this.perfectFlashes = 0;
    this.goodFlashes = 0;
    this.missedFlashes = 0;
    this.deaths = 0;
    this.elapsedTime = 0;
  }

  reset() {
    this.score = 0;
    this.perfectFlashes = 0;
    this.goodFlashes = 0;
    this.missedFlashes = 0;
    this.deaths = 0;
    this.elapsedTime = 0;
    this.eventBus.emit('hud:score', { score: 0 });
  }

  addPoints(amount) {
    this.score = Math.max(0, Math.round(this.score + amount));
    this.eventBus.emit('hud:score', { score: this.score });
  }

  recordFlash(grade) {
    if (grade === 'PERFECT') {
      this.perfectFlashes += 1;
      this.addPoints(350);
    } else if (grade === 'GOOD') {
      this.goodFlashes += 1;
      this.addPoints(175);
    } else {
      this.missedFlashes += 1;
    }
  }

  recordDeath() {
    this.deaths += 1;
    this.addPoints(-100);
  }

  finalizeLevel(levelConfig, remainingHealth) {
    const mult = DifficultyManager.getMultiplier(levelConfig.difficulty);
    const timeSaved = Math.max(0, levelConfig.parTime - this.elapsedTime);
    const timeBonus = Math.round(timeSaved * 25);
    const healthBonus = remainingHealth * 150;
    const baseClear = 500;
    const finalScore = Math.round((this.score + baseClear + timeBonus + healthBonus) * mult);

    const stars = DifficultyManager.computeStars(levelConfig, {
      time: this.elapsedTime,
      deaths: this.deaths,
      perfectFlashes: this.perfectFlashes,
    });

    return {
      score: finalScore,
      completionTime: Number(this.elapsedTime.toFixed(2)),
      perfectFlashes: this.perfectFlashes,
      goodFlashes: this.goodFlashes,
      missedFlashes: this.missedFlashes,
      deaths: this.deaths,
      stars,
    };
  }
}
