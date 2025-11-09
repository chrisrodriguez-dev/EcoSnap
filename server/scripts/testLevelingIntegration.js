/**
 * Integration Test for EcoSnap Leveling System
 *
 * This script tests the full integration of the leveling system
 * including the service, User model, and calculations.
 */

const { getLevelStats, requirementForLevel, cumulativeRequirementForLevel } = require('../services/leveling');

console.log('=== Leveling System Integration Test ===\n');

let testsPassed = 0;
let testsFailed = 0;

function assert(condition, testName) {
  if (condition) {
    console.log(`✓ PASS: ${testName}`);
    testsPassed++;
  } else {
    console.log(`✗ FAIL: ${testName}`);
    testsFailed++;
  }
}

function assertDeepEqual(actual, expected, testName) {
  const actualStr = JSON.stringify(actual);
  const expectedStr = JSON.stringify(expected);
  assert(actualStr === expectedStr, testName);
}

// Test 1: Initial user state (Level 1)
console.log('\n--- Test 1: Initial User State ---');
const newUser = getLevelStats({ points: 0, items: 0, co2Kg: 0 });
assert(newUser.level === 1, 'New user starts at level 1');
assert(newUser.nextLevelAt.points === 600, 'Next level requires 600 points');
assert(newUser.nextLevelAt.items === 5, 'Next level requires 5 items');
assert(newUser.nextLevelAt.co2Kg === 0.8, 'Next level requires 0.8 kg CO2');

// Test 2: Single recycle scenario
console.log('\n--- Test 2: Single Recycle (100pts, 1 item, 0.15kg) ---');
const afterOneRecycle = getLevelStats({ points: 100, items: 1, co2Kg: 0.15 });
assert(afterOneRecycle.level === 1, 'User still at level 1 after one recycle');
assert(afterOneRecycle.nextLevelAt.points === 600, 'Still needs to reach 600 points');

// Test 3: Exact threshold for level 2
console.log('\n--- Test 3: Exact Level 2 Threshold ---');
const level2Exact = getLevelStats({ points: 600, items: 5, co2Kg: 0.8 });
assert(level2Exact.level === 2, 'User reaches level 2 with exact requirements');
assert(level2Exact.currentLevelFloor.points === 600, 'Level 2 floor is 600 points');
assert(level2Exact.nextLevelAt.points === 1380, 'Next level requires 1380 points');

// Test 4: Just below threshold (missing one metric)
console.log('\n--- Test 4: Below Threshold Tests ---');
const missingPoints = getLevelStats({ points: 599, items: 5, co2Kg: 0.8 });
assert(missingPoints.level === 1, 'User stays at level 1 when missing 1 point');

const missingItems = getLevelStats({ points: 600, items: 4, co2Kg: 0.8 });
assert(missingItems.level === 1, 'User stays at level 1 when missing 1 item');

const missingCo2 = getLevelStats({ points: 600, items: 5, co2Kg: 0.79 });
assert(missingCo2.level === 1, 'User stays at level 1 when missing 0.01 kg CO2');

// Test 5: Multi-level progression
console.log('\n--- Test 5: Multi-Level Progression ---');
const level5User = getLevelStats({ points: 5000, items: 50, co2Kg: 8.0 });
assert(level5User.level === 5, 'User with 5000pts/50items/8kg is level 5');
assert(level5User.nextLevelAt.points === 5426, 'Level 6 requires 5426 points');

const level10User = getLevelStats({ points: 20000, items: 200, co2Kg: 30.0 });
assert(level10User.level === 10, 'User with 20000pts/200items/30kg is level 10');

// Test 6: Edge cases
console.log('\n--- Test 6: Edge Cases ---');
const negativeValues = getLevelStats({ points: -100, items: -5, co2Kg: -1 });
assert(negativeValues.level === 1, 'Negative values default to level 1');

const nanValues = getLevelStats({ points: NaN, items: NaN, co2Kg: NaN });
assert(nanValues.level === 1, 'NaN values default to level 1');

const undefinedValues = getLevelStats({ points: undefined, items: undefined, co2Kg: undefined });
assert(undefinedValues.level === 1, 'Undefined values default to level 1');

// Test 7: Requirement calculations
console.log('\n--- Test 7: Requirement Calculations ---');
const level1Req = requirementForLevel(1);
assert(level1Req.points === 600, 'Level 1 requires 600 points');
assert(level1Req.items === 5, 'Level 1 requires 5 items');
assert(level1Req.co2Kg === 0.8, 'Level 1 requires 0.8 kg CO2');

const level2Req = requirementForLevel(2);
assert(level2Req.points === 780, 'Level 2 requires 780 points');
assert(level2Req.items === 7, 'Level 2 requires 7 items');

// Test 8: Cumulative calculations
console.log('\n--- Test 8: Cumulative Calculations ---');
const level1Cumulative = cumulativeRequirementForLevel(1);
assert(level1Cumulative.points === 0, 'Level 1 cumulative is 0 points');
assert(level1Cumulative.items === 0, 'Level 1 cumulative is 0 items');
assert(level1Cumulative.co2Kg === 0, 'Level 1 cumulative is 0 kg CO2');

const level2Cumulative = cumulativeRequirementForLevel(2);
assert(level2Cumulative.points === 600, 'Level 2 cumulative is 600 points');
assert(level2Cumulative.items === 5, 'Level 2 cumulative is 5 items');
assert(level2Cumulative.co2Kg === 0.8, 'Level 2 cumulative is 0.8 kg CO2');

const level3Cumulative = cumulativeRequirementForLevel(3);
assert(level3Cumulative.points === 1380, 'Level 3 cumulative is 1380 points');

// Test 9: Progressive recycling simulation
console.log('\n--- Test 9: Progressive Recycling Simulation ---');
let currentStats = { points: 0, items: 0, co2Kg: 0 };
let previousLevel = 1;

// Simulate 10 recycles
for (let i = 1; i <= 10; i++) {
  currentStats.points += 100;
  currentStats.items += 1;
  currentStats.co2Kg += 0.15;

  const stats = getLevelStats(currentStats);

  // Should never decrease
  assert(stats.level >= previousLevel, `Recycle ${i}: Level doesn't decrease`);

  // Should have valid nextLevelAt
  assert(stats.nextLevelAt.points > currentStats.points || stats.level === 100,
    `Recycle ${i}: Next level points is higher than current`);

  previousLevel = stats.level;
}

// Test 10: Consistency check
console.log('\n--- Test 10: Consistency Checks ---');
// If you meet the requirements for level N, you should be at level N
const level3Requirements = cumulativeRequirementForLevel(3);
const level3Test = getLevelStats({
  points: level3Requirements.points,
  items: level3Requirements.items,
  co2Kg: level3Requirements.co2Kg
});
assert(level3Test.level === 3, 'Meeting level 3 requirements exactly gives level 3');

// Just over level 3 requirements should still be level 3
const justOverLevel3 = getLevelStats({
  points: level3Requirements.points + 1,
  items: level3Requirements.items + 1,
  co2Kg: level3Requirements.co2Kg + 0.01
});
assert(justOverLevel3.level === 3, 'Just over level 3 requirements is still level 3');

// Test 11: High-level users
console.log('\n--- Test 11: High-Level Users ---');
const highLevelUser = getLevelStats({ points: 100000, items: 1000, co2Kg: 150 });
assert(highLevelUser.level > 10, 'High stats result in high level');
assert(highLevelUser.level <= 100, 'Level never exceeds maximum (100)');

// Test 12: Simulated user journey
console.log('\n--- Test 12: Simulated User Journey ---');
const journey = [
  { action: 'First recycle', points: 100, items: 1, co2Kg: 0.15, expectedLevel: 1 },
  { action: 'Small recycles (5 total)', points: 500, items: 5, co2Kg: 0.75, expectedLevel: 1 },
  { action: 'Reached level 2', points: 600, items: 6, co2Kg: 0.90, expectedLevel: 2 },
  { action: 'Mid-progression', points: 1500, items: 15, co2Kg: 2.25, expectedLevel: 3 },
  { action: 'Active user', points: 10000, items: 100, co2Kg: 15, expectedLevel: 7 },
];

journey.forEach(step => {
  const stats = getLevelStats(step);
  assert(stats.level === step.expectedLevel,
    `Journey: ${step.action} -> Level ${step.expectedLevel}`);
});

// Summary
console.log('\n=== Test Summary ===');
console.log(`Total Tests: ${testsPassed + testsFailed}`);
console.log(`✓ Passed: ${testsPassed}`);
console.log(`✗ Failed: ${testsFailed}`);
console.log(`Success Rate: ${((testsPassed / (testsPassed + testsFailed)) * 100).toFixed(1)}%`);

if (testsFailed === 0) {
  console.log('\n🎉 All tests passed! The leveling system is working correctly.\n');
  process.exit(0);
} else {
  console.log('\n⚠️  Some tests failed. Please review the implementation.\n');
  process.exit(1);
}
