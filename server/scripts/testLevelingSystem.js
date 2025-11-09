const { getLevelStats, requirementForLevel, cumulativeRequirementForLevel, LEVEL_BASE_REQUIREMENTS } = require('../services/leveling');

console.log('=== EcoSnap Leveling System Analysis ===\n');

// Test 1: Base requirements
console.log('1. Base Requirements (Level 1):');
console.log('   Points:', LEVEL_BASE_REQUIREMENTS.points);
console.log('   Items:', LEVEL_BASE_REQUIREMENTS.items);
console.log('   CO2 (kg):', LEVEL_BASE_REQUIREMENTS.co2Kg);
console.log('');

// Test 2: First 10 level requirements (per level)
console.log('2. Requirements per Level (first 10 levels):');
for (let i = 1; i <= 10; i++) {
  const req = requirementForLevel(i);
  console.log(`   Level ${i}: ${req.points} pts, ${req.items} items, ${req.co2Kg} kg CO2`);
}
console.log('');

// Test 3: Cumulative requirements (what you need total to reach each level)
console.log('3. Cumulative Requirements (first 10 levels):');
for (let i = 1; i <= 10; i++) {
  const cumulative = cumulativeRequirementForLevel(i);
  console.log(`   Level ${i}: ${cumulative.points} pts, ${cumulative.items} items, ${cumulative.co2Kg.toFixed(2)} kg CO2`);
}
console.log('');

// Test 4: Level progression scenarios
console.log('4. Level Progression Scenarios:');

const scenarios = [
  { name: 'Brand new user', points: 0, items: 0, co2Kg: 0 },
  { name: 'One small recycle (100pts, 1 item, 0.15kg)', points: 100, items: 1, co2Kg: 0.15 },
  { name: 'Exactly level 2 threshold', points: 600, items: 5, co2Kg: 0.8 },
  { name: 'Just short of level 2', points: 599, items: 5, co2Kg: 0.8 },
  { name: 'Missing items for level 2', points: 600, items: 4, co2Kg: 0.8 },
  { name: 'Missing CO2 for level 2', points: 600, items: 5, co2Kg: 0.79 },
  { name: 'Level 3 threshold', points: 1380, items: 11, co2Kg: 1.84 },
  { name: 'Mid-game user (5000pts)', points: 5000, items: 50, co2Kg: 8.0 },
  { name: 'Advanced user (20000pts)', points: 20000, items: 200, co2Kg: 30.0 },
];

scenarios.forEach(scenario => {
  const stats = getLevelStats(scenario);
  console.log(`   ${scenario.name}:`);
  console.log(`     Input: ${scenario.points} pts, ${scenario.items} items, ${scenario.co2Kg} kg`);
  console.log(`     Level: ${stats.level}`);
  console.log(`     Next Level At: ${stats.nextLevelAt.points} pts, ${stats.nextLevelAt.items} items, ${stats.nextLevelAt.co2Kg.toFixed(2)} kg`);
  console.log(`     Current Level Floor: ${stats.currentLevelFloor.points} pts, ${stats.currentLevelFloor.items} items, ${stats.currentLevelFloor.co2Kg.toFixed(2)} kg`);
  console.log('');
});

// Test 5: Edge cases
console.log('5. Edge Cases:');

const edgeCases = [
  { name: 'Negative values', points: -100, items: -5, co2Kg: -1 },
  { name: 'NaN values', points: NaN, items: NaN, co2Kg: NaN },
  { name: 'Undefined values', points: undefined, items: undefined, co2Kg: undefined },
  { name: 'Very high values', points: 1000000, items: 10000, co2Kg: 1000 },
];

edgeCases.forEach(scenario => {
  try {
    const stats = getLevelStats(scenario);
    console.log(`   ${scenario.name}:`);
    console.log(`     Level: ${stats.level}`);
    console.log(`     Next Level At: ${stats.nextLevelAt.points} pts`);
  } catch (error) {
    console.log(`   ${scenario.name}: ERROR - ${error.message}`);
  }
});
console.log('');

// Test 6: Level progression simulation
console.log('6. Simulated Recycling Journey (adding 100pts, 1 item, 0.15kg each time):');
let totalPoints = 0;
let totalItems = 0;
let totalCo2 = 0;
let currentLevel = 1;
let recycleCount = 0;

for (let i = 0; i < 100; i++) {
  totalPoints += 100;
  totalItems += 1;
  totalCo2 += 0.15;
  recycleCount++;

  const stats = getLevelStats({ points: totalPoints, items: totalItems, co2Kg: totalCo2 });

  if (stats.level > currentLevel) {
    console.log(`   Recycle #${recycleCount}: LEVELED UP to Level ${stats.level}!`);
    console.log(`     Total: ${totalPoints} pts, ${totalItems} items, ${totalCo2.toFixed(2)} kg CO2`);
    currentLevel = stats.level;
  }
}
console.log(`   Final: Level ${currentLevel} after ${recycleCount} recycles`);
console.log('');

// Test 7: Balance analysis - check if all three metrics are reasonably balanced
console.log('7. Balance Analysis (checking if metrics are balanced):');
for (let level = 2; level <= 10; level++) {
  const cumulative = cumulativeRequirementForLevel(level);

  // If you get 100 points per recycle and 0.15 kg CO2 per recycle
  // how many recycles for each metric?
  const recyclesForPoints = cumulative.points / 100;
  const recyclesForItems = cumulative.items / 1;
  const recyclesForCo2 = cumulative.co2Kg / 0.15;

  console.log(`   Level ${level}:`);
  console.log(`     Recycles needed (by points @ 100ea): ${recyclesForPoints.toFixed(1)}`);
  console.log(`     Recycles needed (by items @ 1ea): ${recyclesForItems.toFixed(1)}`);
  console.log(`     Recycles needed (by CO2 @ 0.15kg ea): ${recyclesForCo2.toFixed(1)}`);

  const max = Math.max(recyclesForPoints, recyclesForItems, recyclesForCo2);
  const min = Math.min(recyclesForPoints, recyclesForItems, recyclesForCo2);
  const imbalance = ((max - min) / min * 100).toFixed(1);
  console.log(`     Imbalance: ${imbalance}% (lower is better)`);
  console.log('');
}

console.log('=== Analysis Complete ===');
