/**
 * Computes difficulty score multipliers and three-star completion thresholds.
 */
export class DifficultyManager {
  static getMultiplier(difficulty) {
    switch (difficulty) {
      case 'Hard':
        return 1.5;
      case 'Medium':
        return 1.25;
      default:
        return 1.0;
    }
  }

  static computeStars(levelConfig, stats) {
    let stars = 1;
    if (stats.time <= levelConfig.parTime && stats.deaths <= 1) {
      stars = 2;
    }
    if (
      stats.time <= levelConfig.parTime * 0.85 &&
      stats.deaths === 0 &&
      stats.perfectFlashes >= (levelConfig.perfectTarget ?? 1)
    ) {
      stars = 3;
    }
    return stars;
  }
}
