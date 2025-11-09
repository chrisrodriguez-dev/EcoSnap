"use strict";

const LEVEL_GROWTH_RATE = 1.3;
const MAX_LEVEL = 100;

const LEVEL_BASE_REQUIREMENTS = {
  points: 600, // ~5-6 small disposals
  items: 5,
  co2Kg: 0.8,
};

const requirementForLevel = (level) => {
  const multiplier = Math.pow(LEVEL_GROWTH_RATE, Math.max(0, level - 1));
  return {
    points: Math.round(LEVEL_BASE_REQUIREMENTS.points * multiplier),
    items: Math.max(1, Math.round(LEVEL_BASE_REQUIREMENTS.items * multiplier)),
    co2Kg: Number((LEVEL_BASE_REQUIREMENTS.co2Kg * multiplier).toFixed(2)),
  };
};

const cumulativeRequirementForLevel = (level) => {
  if (level <= 1) {
    return {
      points: 0,
      items: 0,
      co2Kg: 0,
    };
  }

  const totals = { points: 0, items: 0, co2Kg: 0 };
  for (let i = 1; i < level; i += 1) {
    const req = requirementForLevel(i);
    totals.points += req.points;
    totals.items += req.items;
    totals.co2Kg += req.co2Kg;
  }
  return totals;
};

const hasMetRequirements = (totals, requirements) =>
  totals.points >= requirements.points &&
  totals.items >= requirements.items &&
  totals.co2Kg >= requirements.co2Kg;

const getLevelStats = ({
  points,
  items = 0,
  co2Kg = 0,
}) => {
  const safeTotals = {
    points: Math.max(0, Number(points) || 0),
    items: Math.max(0, Number(items) || 0),
    co2Kg: Math.max(0, Number(co2Kg) || 0),
  };

  let level = 1;
  let nextLevel = 2;
  let nextLevelCumulative = cumulativeRequirementForLevel(nextLevel);

  while (level < MAX_LEVEL && hasMetRequirements(safeTotals, nextLevelCumulative)) {
    level = nextLevel;
    nextLevel += 1;
    nextLevelCumulative = cumulativeRequirementForLevel(nextLevel);
  }

  const currentLevelFloor = cumulativeRequirementForLevel(level);

  return {
    level,
    nextLevelAt: nextLevelCumulative,
    currentLevelFloor,
  };
};

module.exports = {
  LEVEL_BASE_REQUIREMENTS,
  LEVEL_GROWTH_RATE,
  getLevelStats,
  requirementForLevel,
  cumulativeRequirementForLevel,
};
