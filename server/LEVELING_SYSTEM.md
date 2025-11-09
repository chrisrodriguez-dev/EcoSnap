# EcoSnap Leveling System Documentation

## Overview

The EcoSnap leveling system rewards users for recycling activities by tracking three key metrics:
- **Points**: Awarded for each recycle action based on the environmental impact
- **Items Recycled**: Count of individual items recycled
- **CO2 Reduced (kg)**: Total CO2 emissions prevented through recycling

Users must meet **all three requirements** to level up, ensuring balanced progression across all environmental impact metrics.

## Core Mechanics

### Base Requirements (Level 1)
- **Points**: 600
- **Items**: 5
- **CO2**: 0.8 kg

### Growth Rate
- **Growth Multiplier**: 1.3 (30% increase per level)
- **Maximum Level**: 100
- **Formula**: `requirement(level) = baseRequirement × (1.3 ^ (level - 1))`

### Level Calculation
The system uses **cumulative requirements**, meaning:
- To reach Level 2: Need 600 points, 5 items, 0.8 kg CO2 (total since starting)
- To reach Level 3: Need 1,380 points, 12 items, 1.84 kg CO2 (total since starting)
- To reach Level 4: Need 2,394 points, 20 items, 3.19 kg CO2 (total since starting)

## Leveling Progression Table

### First 10 Levels

| Level | Cumulative Points | Cumulative Items | Cumulative CO2 (kg) |
|-------|------------------|------------------|---------------------|
| 1     | 0                | 0                | 0.00                |
| 2     | 600              | 5                | 0.80                |
| 3     | 1,380            | 12               | 1.84                |
| 4     | 2,394            | 20               | 3.19                |
| 5     | 3,712            | 31               | 4.95                |
| 6     | 5,426            | 45               | 7.23                |
| 7     | 7,654            | 64               | 10.20               |
| 8     | 10,550           | 88               | 14.06               |
| 9     | 14,315           | 119              | 19.08               |
| 10    | 19,209           | 160              | 25.61               |

### Example Progression

With a typical recycle earning:
- 100 points
- 1 item
- 0.15 kg CO2

A user would level up approximately:
- **Level 2**: After 6 recycles
- **Level 3**: After 14 recycles
- **Level 4**: After 24 recycles
- **Level 5**: After 38 recycles
- **Level 6**: After 55 recycles
- **Level 7**: After 77 recycles

## Implementation Details

### Core Service (`services/leveling.js`)

#### Functions

##### `getLevelStats({ points, items, co2Kg })`
Calculates the current level and next level requirements based on totals.

**Parameters:**
- `points` (number): Total points accumulated
- `items` (number): Total items recycled
- `co2Kg` (number): Total CO2 reduced in kg

**Returns:**
```javascript
{
  level: 5,                          // Current level
  nextLevelAt: {                     // Requirements for next level
    points: 5426,
    items: 45,
    co2Kg: 7.23
  },
  currentLevelFloor: {               // Requirements that got you to current level
    points: 3712,
    items: 31,
    co2Kg: 4.95
  }
}
```

##### `requirementForLevel(level)`
Returns the incremental requirements for a specific level.

**Example:**
```javascript
requirementForLevel(2)  // { points: 780, items: 7, co2Kg: 1.04 }
```

##### `cumulativeRequirementForLevel(level)`
Returns the total requirements needed to reach a specific level.

**Example:**
```javascript
cumulativeRequirementForLevel(3)  // { points: 1380, items: 12, co2Kg: 1.84 }
```

### User Model Integration

The User model (`models/User.js`) includes:

```javascript
{
  points: Number,           // Total points earned
  itemsRecycled: Number,    // Total items recycled
  co2KgReduced: Number,     // Total CO2 reduced
  level: Number,            // Current level (1-100)
  nextLevelAt: {            // Requirements for next level
    points: Number,
    items: Number,
    co2Kg: Number
  }
}
```

### Recycle Confirmation Flow

When a user confirms a recycle (`POST /api/recycle/confirm`):

1. **Add Stats**: Points, items, and CO2 are added to user's totals
2. **Calculate Level**: `getLevelStats()` determines the new level
3. **Update User**: All stats including level and nextLevelAt are saved
4. **Return Response**: Includes level progress information

```javascript
// Example response
{
  recycleId: "...",
  points: 100,
  streak: 3,
  levelProgress: {
    level: 5,
    totals: {
      points: 5000,
      items: 50,
      co2Kg: 8.0
    },
    nextLevelAt: {
      points: 5426,
      items: 45,
      co2Kg: 7.23
    },
    currentLevelFloor: {
      points: 3712,
      items: 31,
      co2Kg: 4.95
    }
  }
}
```

## API Endpoints

### Get Level Information
`GET /api/users/level-info/:level`

Get detailed information about a specific level.

**Response:**
```json
{
  "level": 5,
  "perLevelRequirement": {
    "points": 1714,
    "items": 14,
    "co2Kg": 2.28
  },
  "cumulativeRequirement": {
    "points": 3712,
    "items": 31,
    "co2Kg": 4.95
  },
  "nextLevelRequirement": {
    "points": 5426,
    "items": 45,
    "co2Kg": 7.23
  }
}
```

### Get Level Progression Table
`GET /api/users/level-progression?maxLevel=20`

Get progression data for multiple levels.

**Response:**
```json
{
  "progression": [
    {
      "level": 1,
      "perLevel": { "points": 600, "items": 5, "co2Kg": 0.8 },
      "cumulative": { "points": 0, "items": 0, "co2Kg": 0 }
    },
    // ... more levels
  ]
}
```

### Calculate Level from Stats
`POST /api/users/calculate-level`

Calculate what level a user would be at with given stats.

**Request:**
```json
{
  "points": 5000,
  "items": 50,
  "co2Kg": 8.0
}
```

**Response:**
```json
{
  "level": 5,
  "nextLevelAt": {
    "points": 5426,
    "items": 45,
    "co2Kg": 7.23
  },
  "currentLevelFloor": {
    "points": 3712,
    "items": 31,
    "co2Kg": 4.95
  }
}
```

### Get User's Level Progress
`GET /api/users/user/:userId/level-progress`

Get detailed progress information for a specific user.

**Response:**
```json
{
  "level": 5,
  "currentTotals": {
    "points": 5000,
    "items": 50,
    "co2Kg": 8.0
  },
  "nextLevelAt": {
    "points": 5426,
    "items": 45,
    "co2Kg": 7.23
  },
  "currentLevelFloor": {
    "points": 3712,
    "items": 31,
    "co2Kg": 4.95
  },
  "progressToNext": {
    "points": {
      "current": 1288,
      "needed": 1714,
      "percentage": 75.1
    },
    "items": {
      "current": 19,
      "needed": 14,
      "percentage": 100
    },
    "co2Kg": {
      "current": 3.05,
      "needed": 2.28,
      "percentage": 100
    }
  },
  "overallProgress": 75.1
}
```

## Balance Analysis

The leveling system is designed to maintain approximately 20% imbalance across metrics, meaning:

- Users can't game the system by focusing on just one metric
- All three environmental impacts (points, items, CO2) are important
- The slowest-growing metric determines when you level up

**Typical Balance (Level 2-10):**
- Points requirement: ~15-20% higher than other metrics
- Items requirement: Baseline
- CO2 requirement: ~5% higher than items

This ensures users engage in diverse recycling activities rather than optimizing for a single metric.

## Testing

A comprehensive test suite is available at `server/scripts/testLevelingSystem.js`.

**Run tests:**
```bash
node server/scripts/testLevelingSystem.js
```

**The test suite validates:**
- Base requirements
- Per-level requirements (first 10 levels)
- Cumulative requirements (first 10 levels)
- Various progression scenarios
- Edge cases (negative values, NaN, undefined, very high values)
- Simulated recycling journey
- Balance analysis across metrics

## Design Decisions

### Why Three Metrics?

1. **Points**: Represents the overall environmental impact and effort
2. **Items**: Tracks physical recycling volume
3. **CO2 Reduced**: Measures direct environmental benefit

Using all three ensures users are recognized for both quantity and quality of recycling.

### Why Cumulative Requirements?

Cumulative requirements (total since start) rather than per-level requirements:
- Simpler for users to understand ("I need 5,426 total points")
- Prevents confusion about "resetting" at each level
- Makes progress tracking more intuitive
- Aligns with typical progression systems in apps

### Why 1.3 Growth Rate?

- **Not too steep**: Users can see meaningful progress
- **Not too flat**: Maintains challenge and engagement
- **Tested**: Results in ~77 recycles to reach Level 7, appropriate for active users
- **Scalable**: Reaches Level 23 at ~1M points, suitable for long-term users

### Why ALL Three Required?

- Prevents exploitation (farming one easy metric)
- Encourages diverse recycling behaviors
- Rewards well-rounded environmental impact
- Creates more engaging progression (users optimize across metrics)

## Future Enhancements

Potential improvements to consider:

1. **Badges/Achievements**: Special recognition for milestones
2. **Seasonal Events**: Temporary multipliers or special challenges
3. **Leaderboards by Metric**: Separate rankings for points, items, CO2
4. **Level Rewards**: Unlock features or benefits at specific levels
5. **Difficulty Modes**: Different progression rates for different user types
6. **Team Levels**: Aggregate leveling for organizations or groups
7. **Prestige System**: After level 100, reset with permanent bonuses

## Troubleshooting

### User Level Not Updating

**Check:**
1. Is the recycle being confirmed properly? (Check `/api/recycle/confirm` logs)
2. Are all three metrics being updated in the database?
3. Is `getLevelStats()` being called after updating totals?
4. Is the User document being saved after level calculation?

### Level Seems Wrong

**Verify:**
1. Check user's current totals: `points`, `itemsRecycled`, `co2KgReduced`
2. Calculate expected level using test script
3. Compare with `nextLevelAt` values in database
4. Ensure `getLevelStats()` is using correct totals

### NextLevelAt Not Updating

**Solution:**
- The `nextLevelAt` field should be updated every time a recycle is confirmed
- Check that the gemini route is calling `getLevelStats()` and saving results
- Verify the User model has proper default values

## Support

For issues or questions about the leveling system:
1. Check this documentation
2. Run the test script to verify calculations
3. Review recent changes in `services/leveling.js`
4. Check user data in database for inconsistencies
