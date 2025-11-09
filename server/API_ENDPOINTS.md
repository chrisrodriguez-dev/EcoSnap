# EcoSnap API Endpoints - Complete Reference

## Leveling System Endpoints

### 1. Get User's Level Progress
**Endpoint**: `GET /api/users/user/:userId/level-progress`

**Description**: Get detailed level progress and statistics for a specific user.

**Parameters**:
- `userId` (path parameter) - MongoDB ObjectId of the user

**Response**:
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
      "percentage": 75.15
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
  "overallProgress": 75.15
}
```

**Use Case**: Display user's current level and how close they are to the next level

---

### 2. Get Level Information
**Endpoint**: `GET /api/users/level-info/:level`

**Description**: Get detailed information about a specific level's requirements.

**Parameters**:
- `level` (path parameter) - Level number (1-100)

**Response**:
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

**Use Case**: Show users what's needed for a specific level (e.g., "What does it take to reach Level 10?")

---

### 3. Get Level Progression Table
**Endpoint**: `GET /api/users/level-progression?maxLevel=20`

**Description**: Get progression data for multiple levels.

**Query Parameters**:
- `maxLevel` (optional) - Maximum level to include (default: 20, max: 100)

**Response**:
```json
{
  "progression": [
    {
      "level": 1,
      "perLevel": {
        "points": 600,
        "items": 5,
        "co2Kg": 0.8
      },
      "cumulative": {
        "points": 0,
        "items": 0,
        "co2Kg": 0
      }
    },
    {
      "level": 2,
      "perLevel": {
        "points": 780,
        "items": 7,
        "co2Kg": 1.04
      },
      "cumulative": {
        "points": 600,
        "items": 5,
        "co2Kg": 0.8
      }
    }
    // ... more levels
  ]
}
```

**Use Case**: Display a complete progression chart in the app

---

### 4. Calculate Level from Stats
**Endpoint**: `POST /api/users/calculate-level`

**Description**: Calculate what level a user would be at with given statistics.

**Request Body**:
```json
{
  "points": 5000,
  "items": 50,
  "co2Kg": 8.0
}
```

**Response**:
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

**Use Case**: Simulate "what if" scenarios or validate level calculations

---

## Recycle Endpoints

### 5. Recycle Check (AI Classification)
**Endpoint**: `POST /api/recycle-check`

**Description**: Upload and classify a recycling item using AI.

**Content-Type**: `multipart/form-data`

**Form Fields**:
- `photo` (file) - Image file of the item
- `userId` (string) - User's MongoDB ObjectId
- `materialType` (string, optional) - Material type override
- `quantity` (number, optional) - Quantity override
- `dropOffLocation` (string, optional) - Drop-off location
- `notes` (string, optional) - Additional notes

**Response**:
```json
{
  "summary": "This is a recyclable plastic bottle...",
  "preprocessingTip": "Rinse the bottle and remove the cap...",
  "location": "Curbside recycling bin",
  "recyclable": "yes",
  "points": 150,
  "details": {
    "itemName": "Plastic Water Bottle",
    "meta": {
      "impactLevel": "medium",
      "size": "medium",
      "quantity": 1,
      "metrics": {
        "treesSaved": 0.01,
        "energyHours": 2.5,
        "co2KgReduced": 0.25
      }
    }
  },
  "imageUrl": "https://cloudinary.../image.jpg",
  "assetId": "cloudinary-asset-id",
  "materialType": "plastic",
  "quantity": 1,
  "dropOffLocation": "",
  "notes": "Remember to recycle...",
  "co2KgDelta": 0.25
}
```

**Use Case**: First step in recycling flow - identify and classify item

---

### 6. Confirm Recycle
**Endpoint**: `POST /api/recycle/confirm`

**Description**: Confirm and log a recycling action, updating user stats and level.

**Request Body**:
```json
{
  "userId": "user-id",
  "materialType": "plastic",
  "quantity": 1,
  "dropOffLocation": "Curbside bin",
  "notes": "Recycling notes",
  "imageUrl": "https://cloudinary.../image.jpg",
  "points": 150,
  "summary": "Impact summary",
  "location": "Recommended location",
  "recyclable": "yes",
  "details": { /* AI response details */ },
  "co2KgDelta": 0.25,
  "preprocessingTip": "Preparation instructions",
  "aiResponse": { /* Full AI response */ }
}
```

**Response**:
```json
{
  "recycleId": "recycle-document-id",
  "points": 150,
  "streak": 5,
  "levelProgress": {
    "level": 5,
    "totals": {
      "points": 5150,
      "items": 51,
      "co2Kg": 8.25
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
    }
  },
  "details": {
    "itemName": "Plastic Water Bottle",
    "metrics": {
      "co2GramsReduced": 250,
      "co2KgReduced": 0.25
    }
  }
}
```

**Use Case**: Final step in recycling flow - confirm the recycle and update all user stats

**Important**: This endpoint automatically:
- Updates user's points, itemsRecycled, and co2KgReduced
- Recalculates user's level
- Updates nextLevelAt thresholds
- Updates user's streak (if recycling on a new day)
- Saves all changes to the database

---

## User Endpoints

### 7. Register User
**Endpoint**: `POST /api/users/register`

**Request Body**:
```json
{
  "name": "John Doe",
  "username": "johndoe",
  "phoneNumber": "+1234567890",
  "university": "University Name",
  "password": "password123"
}
```

**Response**:
```json
{
  "token": "jwt-token",
  "expiresAt": "2025-11-15T12:00:00.000Z",
  "user": {
    "_id": "user-id",
    "name": "John Doe",
    "username": "johndoe",
    "phoneNumber": "+1234567890",
    "university": "University Name",
    "points": 0,
    "itemsRecycled": 0,
    "co2KgReduced": 0,
    "level": 1,
    "nextLevelAt": {
      "points": 600,
      "items": 5,
      "co2Kg": 0.8
    },
    "streak": 0,
    "streakDates": [],
    "role": "user"
  }
}
```

---

### 8. Login
**Endpoint**: `POST /api/users/login`

**Request Body**:
```json
{
  "username": "johndoe",
  "password": "password123"
}
```

**Response**: Same as Register

---

### 9. Get User
**Endpoint**: `GET /api/users/user?userId=user-id`

**Query Parameters**:
- `userId` - MongoDB ObjectId of the user

**Response**:
```json
{
  "user": {
    "_id": "user-id",
    "name": "John Doe",
    "username": "johndoe",
    // ... all user fields except passwordHash
  }
}
```

---

### 10. Verify Token
**Endpoint**: `GET /api/users/verify?token=jwt-token`

**Query Parameters**:
- `token` - JWT token to verify

**Response**:
```json
{
  "valid": true,
  "userId": "user-id"
}
```

---

### 11. Logout
**Endpoint**: `POST /api/users/logout`

**Request Body**:
```json
{
  "token": "jwt-token"
}
```

**Response**:
```json
{
  "success": true
}
```

---

### 12. Upload Profile Picture
**Endpoint**: `POST /api/users/profile-picture`

**Request Body**:
```json
{
  "userId": "user-id",
  "image": "base64-encoded-image-string"
}
```

**Response**:
```json
{
  "user": {
    // ... updated user object with profilePicture URL
  }
}
```

---

### 13. Get Leaderboard
**Endpoint**: `GET /api/users/leaderboard`

**Response**:
```json
{
  "users": [
    {
      "_id": "user-id",
      "name": "Top User",
      "username": "topuser",
      "points": 10000,
      "itemsRecycled": 100,
      "co2KgReduced": 15,
      "level": 8,
      "recycles": [ /* populated recycle documents */ ]
      // ... other fields
    }
    // ... more users sorted by points descending
  ]
}
```

---

## Health Check

### 14. Health Check
**Endpoint**: `GET /api/health`

**Response**:
```json
{
  "status": "ok",
  "timestamp": "2025-11-08T12:00:00.000Z"
}
```

---

## Error Responses

All endpoints may return error responses in this format:

```json
{
  "error": "Error message",
  "message": "Error message",
  "details": "Additional details (development only)"
}
```

**Common Status Codes**:
- `400` - Bad Request (invalid parameters)
- `401` - Unauthorized (invalid token)
- `404` - Not Found (resource not found)
- `409` - Conflict (duplicate user)
- `500` - Internal Server Error
- `502` - Bad Gateway (external service failure)

---

## Base URL

Development: `http://localhost:3000`
Production: (Set via environment variables)

---

## Authentication

Most endpoints require authentication via JWT token. Include the token in the Authorization header:

```
Authorization: Bearer <jwt-token>
```

Or pass as query parameter:
```
?token=<jwt-token>
```

---

## Rate Limiting

Currently no rate limiting is implemented. Consider adding rate limiting for production use.

---

## CORS

CORS is enabled with configurable origin via `CLIENT_ORIGIN` environment variable.
