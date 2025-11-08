"use strict";

const LEVEL_BASE_POINTS = 600; // Roughly 5–6 small items or 3 medium items
const LEVEL_GROWTH_RATE = 1.35; // Slightly harder per level
const MAX_LEVEL = 100;

const cumulativeThresholdForLevel = (level) => {
  if (level <= 1) {
    return 0;
  }

  let total = 0;
  for (let i = 1; i < level; i += 1) {
    total += LEVEL_BASE_POINTS * Math.pow(LEVEL_GROWTH_RATE, i - 1);
  }
  return Math.round(total);
};

const getLevelStats = (points) => {
  const safePoints = Math.max(0, Number(points) || 0);

  let level = 1;
  let nextLevelThreshold = cumulativeThresholdForLevel(level + 1);

  while (level < MAX_LEVEL && safe0Points >= nextLevelThreshold) {
    level += 1;
    nextLevelThreshold = cumulativeThresholdForLevel(level + 1);
  }

  return {
    level,
    nextLevelAt: nextLevelThreshold,
    currentLevelFloor: cumulativeThresholdForLevel(level),
  };
};

module.exports = {
  LEVEL_BASE_POINTS,
  LEVEL_GROWTH_RATE,
  getLevelStats,
};
