# EcoSnap Leveling System - Quick Reference

## How It Works

Users level up by meeting **ALL THREE** requirements simultaneously:
- **Points**: Environmental impact score
- **Items Recycled**: Physical count of items
- **CO2 Reduced (kg)**: Environmental benefit measured

## Quick Stats

### First 5 Levels (Total Required)

| Level | Points | Items | CO2 (kg) |
|-------|--------|-------|----------|
| 1     | 0      | 0     | 0.00     |
| 2     | 600    | 5     | 0.80     |
| 3     | 1,380  | 12    | 1.84     |
| 4     | 2,394  | 20    | 3.19     |
| 5     | 3,712  | 31    | 4.95     |

### Typical Progression
With 100pts, 1 item, 0.15kg CO2 per recycle:
- Level 2: ~6 recycles
- Level 3: ~14 recycles
- Level 4: ~24 recycles
- Level 5: ~38 recycles

## API Quick Reference

### Check User's Level Progress
```bash
GET /api/users/user/:userId/level-progress
```

Response includes:
- Current level
- Total stats (points, items, CO2)
- Progress to next level (%)
- Requirements for next level

### Get Level Information
```bash
GET /api/users/level-info/:level
```

### Calculate Level from Stats
```bash
POST /api/users/calculate-level
{
  "points": 5000,
  "items": 50,
  "co2Kg": 8.0
}
```

### Get Progression Table
```bash
GET /api/users/level-progression?maxLevel=20
```

## Usage in Code

```javascript
const { getLevelStats } = require('./services/leveling');

// Calculate user's level
const stats = getLevelStats({
  points: user.points,
  items: user.itemsRecycled,
  co2Kg: user.co2KgReduced
});

console.log(stats);
// {
//   level: 5,
//   nextLevelAt: { points: 5426, items: 45, co2Kg: 7.23 },
//   currentLevelFloor: { points: 3712, items: 31, co2Kg: 4.95 }
// }
```

## When Recycle is Confirmed

1. Add points, items, and CO2 to user totals
2. Call `getLevelStats()` with new totals
3. Update user's `level` and `nextLevelAt` fields
4. Save user document
5. Return level progress in response

## Testing

Run comprehensive tests:
```bash
node server/scripts/testLevelingIntegration.js
```

Run analysis:
```bash
node server/scripts/testLevelingSystem.js
```

## Key Features

- **Balanced Progression**: All three metrics required (can't game one)
- **Smooth Growth**: 30% increase per level
- **Max Level**: 100
- **Edge Case Handling**: Negative/NaN/undefined values default to level 1
- **Cumulative Requirements**: Total stats needed, not per-level

## Common Questions

**Q: Why do I need all three metrics?**
A: Ensures well-rounded environmental impact, prevents exploitation

**Q: Can I level up with just points?**
A: No, you must meet all three requirements simultaneously

**Q: What happens at level 100?**
A: Currently the maximum level, can stay there indefinitely

**Q: Do levels ever decrease?**
A: No, levels never go down

**Q: What if I have negative stats?**
A: Sanitized to 0, user stays at level 1

## For More Information

See comprehensive documentation: `LEVELING_SYSTEM.md`
