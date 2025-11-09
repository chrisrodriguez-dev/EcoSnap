# EcoSnap - HackPrinceton Fall 2025

## Inspiration

The inspiration for EcoSnap came from a simple observation: college students want to help the environment, but recycling feels like a chore with no immediate reward. We noticed three key problems on campus:

1. **Confusion about recyclability** - Students often don't know what can actually be recycled, leading to contamination or avoidable waste
2. **Lack of motivation** - Without visible impact or recognition, recycling feels meaningless
3. **Missed social opportunity** - Sustainability could be a community activity, but most recycling happens in isolation

We asked ourselves: what if recycling was as engaging as a mobile game? What if you could see your environmental impact in real-time? What if you could compete with friends and other schools? EcoSnap was born from the idea that combining AI-powered education with gamification and social competition could transform recycling from a mundane task into an exciting daily habit.

## What it does

EcoSnap is a web-based mobile application that turns recycling into a competitive, rewarding experience for college students. Here's how it works:

**AI-Powered Recycling Assistant**
- Users snap a photo of any item they want to recycle
- Google Gemini AI analyzes the image and identifies the material type, recyclability, and environmental impact
- The app provides detailed preparation instructions (e.g., "rinse clean," "remove caps") and suggests drop-off locations
- Each item is assigned an environmental impact score based on material type, size, and quantity

**Comprehensive Gamification System**
- **Points**: Earn 25-3,150+ points per recycle based on impact level (low/medium/high) and item size
- **Levels**: Progress through 100 levels with exponential growth requirements across three metrics (points, items recycled, CO2 reduced)
- **Streaks**: Build consecutive-day recycling streaks with visual weekly calendars to maintain momentum
- **Challenges**: Participate in universal challenges or challenge specific users to recycle within 1-hour time windows

**Environmental Impact Tracking**
- Real-time tracking of CO2 reduction (in kg), items recycled, and overall environmental points
- Visualize your contribution: trees saved, energy conserved, greenhouse gases prevented
- See your impact grow over time with detailed progress metrics

**Social Competition**
- **User Leaderboard**: Compete against peers based on points, items, CO2 reduction, level, or streak
- **School Leaderboard**: See how your university ranks against others with aggregated stats
- Profile system with custom pictures and public stats
- Top 3 users featured on the dashboard with expandable full rankings

**Seamless User Experience**
- Beautiful confetti-filled success screens celebrating each recycle
- Multi-step progress visualization showing points earned, CO2 impact, and streak achievements
- Real-time countdown timers for active challenges
- Responsive design optimized for mobile use

## How we built it

**Frontend (Next.js 16 + React 19)**
- Built with Next.js 16's App Router and React 19 for modern, performant web experience
- TypeScript for type safety and better developer experience
- Tailwind CSS for rapid UI development with custom animations
- Protected routes using JWT-based authentication context
- Camera integration with front/rear toggle and real-time capture
- Multi-step forms and confirmation flows for recycling verification

**Backend (Node.js + Express.js)**
- Express.js REST API with comprehensive endpoint coverage
- MongoDB with Mongoose ODM for flexible data modeling
- Four core models: User, Recycle, Challenge, UserSession
- JWT authentication with 7-day session expiry and revocation support
- Bcrypt password hashing with 12 salt rounds for security
- CORS configuration for secure cross-origin requests

**AI Integration (Google Gemini 2.5 Flash)**
- Structured prompt engineering for consistent JSON responses
- Image analysis extracting: material type, recyclability, impact metrics, preparation steps
- Environmental metrics calculation: CO2 reduction (grams), trees saved, energy hours conserved
- Dynamic points calculation based on impact level, size, and quantity with intelligent capping

**Cloud Infrastructure**
- Cloudinary for image hosting and CDN delivery
- MongoDB Atlas for production database (configurable for local development)
- Environment-based configuration for seamless deployment

**Custom Leveling Algorithm**
- Built a sophisticated three-metric leveling system from scratch
- Exponential growth formula: baseRequirement × (1.3 ^ (level - 1))
- Requires ALL THREE metrics to advance: points, items, CO2
- 100 levels with carefully balanced progression
- Comprehensive test suite: 59 automated integration tests ensuring accuracy at all levels

**Key Technical Decisions**
- Used base64 image encoding for frontend-to-backend photo transfer
- Implemented MongoDB TTL indexes for automatic session cleanup
- Designed lean database queries with field projection for leaderboard performance
- Created reusable API response patterns with consistent error handling
- Built modular service layer for business logic separation (geminiClassifier, leveling)

## Challenges we ran into

**1. Leveling System Complexity**
The biggest challenge was designing a fair, balanced leveling system with three simultaneous progression metrics. We needed to:
- Ensure users couldn't "game" the system by focusing on just one metric (e.g., only small items for quantity)
- Balance exponential growth so early levels felt achievable but later levels remained challenging
- Handle edge cases: negative values, level regression prevention, fractional CO2 amounts
- Create a formula that worked across 100 levels without becoming impossible

We solved this through extensive testing and mathematical modeling. The final 1.3x exponential multiplier provides smooth progression, and requiring ALL THREE metrics simultaneously ensures balanced gameplay. We wrote 59 test cases to validate every edge case and progression scenario.

**2. Gemini AI Consistency**
Getting Google Gemini to return consistent, structured responses was initially challenging. Early attempts produced freeform text that varied wildly in format. Our solution:
- Engineered a detailed prompt with explicit JSON schema requirements
- Added fallback parsing with default values for missing fields
- Implemented confidence scoring to flag uncertain classifications
- Capped quantity incentives at 10 items to prevent abuse

**3. Streak Logic Complexity**
Tracking daily streaks across time zones and preventing double-counting required careful date handling:
- Converting all dates to consistent format (YYYY-MM-DD strings)
- Handling "yesterday" calculation across month/year boundaries
- Determining when to increment vs. reset streaks
- Avoiding duplicate increments from multiple recycles per day

We solved this by maintaining a `streakDates` array and implementing robust date comparison logic with proper edge case handling.

**4. Image Upload and Storage**
Managing image uploads from mobile devices through the full stack presented challenges:
- File size optimization to prevent slow uploads
- Base64 encoding for reliable transfer
- Cloudinary integration with error handling
- Maintaining image quality while reducing bandwidth

We implemented compression on the frontend, chunked base64 encoding, and Cloudinary's optimization features to create a smooth upload experience.

**5. Session Management**
Balancing security with user experience for authentication:
- JWT expiry vs. persistent login
- Secure token storage in localStorage
- Session revocation without database bloat
- Handling expired tokens gracefully

We implemented UserSession model with MongoDB TTL indexes for automatic cleanup, 7-day configurable session length, and clean logout flows with session revocation.

## Accomplishments that we're proud of

**1. Fully Functional Leveling System**
We built a production-ready, mathematically sound leveling system with 100 levels and three-metric progression. The comprehensive test suite gives us confidence that users will have a fair, engaging progression experience from level 1 to 100. The exponential growth formula creates satisfying "milestones" that keep users motivated over weeks and months.

**2. Seamless AI Integration**
Successfully integrating Google Gemini for real-time image classification with structured outputs was a major achievement. Users can snap a photo and receive instant, detailed feedback on recyclability, environmental impact, and preparation steps. The AI provides educational value while powering the core gameplay loop.

**3. Beautiful, Polished UI**
We're especially proud of the success screen experience. The multi-step celebration flow with animated confetti, sliding cards showing points/CO2/streaks, and leaderboard snapshot creates a dopamine-hit moment that reinforces positive behavior. The attention to detail in animations, color schemes, and responsive design makes the app feel premium.

**4. Comprehensive Gamification**
We didn't just add points - we built a complete gamification ecosystem with multiple reinforcing loops:
- Short-term: Points per recycle
- Medium-term: Daily streaks and challenges
- Long-term: Level progression and leaderboard rankings
- Social: School competition and peer comparison

Each system feeds into the others, creating sustainable engagement.

**5. Production-Ready Code**
This isn't a hackathon prototype - it's a deployable application with:
- Proper error handling and validation
- Security best practices (bcrypt, JWT, session management)
- Scalable database design with indexes
- Modular, maintainable code architecture
- Comprehensive testing coverage

**6. Environmental Impact Transparency**
We successfully quantified environmental impact in meaningful metrics (CO2 kg, trees saved, energy hours) that help users understand their real-world contribution. This bridges the gap between gameplay and genuine environmental benefit.

## What we learned

**Technical Learnings**

1. **Prompt Engineering is Critical**: We learned that AI integration success depends heavily on prompt design. Getting structured, reliable output from Gemini required iterative refinement and explicit schema definitions.

2. **Balancing Complexity**: Creating a fair game economy is harder than it looks. We learned to balance immediate gratification (points per recycle) with long-term progression (leveling) while preventing exploits.

3. **Testing Saves Time**: Writing comprehensive tests for the leveling system upfront caught dozens of edge cases before users would have encountered them. The investment in testing paid off immediately.

4. **User Psychology Matters**: We learned that multiple, reinforcing reward systems (points, levels, streaks, challenges) create stronger engagement than any single mechanic. Variety in feedback keeps the experience fresh.

5. **Database Design Impacts Everything**: Choosing to track `streakDates` as an array rather than just `lastRecycledDate` made implementing accurate streak logic much easier. Good data models prevent future headaches.

**Product Learnings**

1. **Social Proof Drives Engagement**: The leaderboard feature naturally emerged as central to user motivation. Seeing friends' progress and school rankings creates powerful competitive incentives.

2. **Instant Feedback is Essential**: Users need immediate visual confirmation of their impact (CO2 reduced, points earned). The success screen's multi-step reveal creates satisfying moments of recognition.

3. **Environmental Education Through Play**: Gamification can teach responsible recycling behaviors (clean items, remove caps, sort materials) more effectively than traditional education. Users learn while playing.

4. **Streaks Create Habits**: Daily streak mechanics, borrowed from successful apps like Duolingo and Snapchat, proved highly effective for building consistent recycling behavior.

**Collaboration Learnings**

1. **Clear API Contracts**: Defining precise API request/response formats early prevented frontend-backend integration headaches.

2. **Modular Architecture**: Separating business logic (leveling, Gemini classification) into service modules made parallel development possible and testing easier.

3. **Iterative Refinement**: Our initial leveling formula was too harsh (level 10 required 50k points). Testing revealed the need for gentler progression. Iteration improved the experience significantly.

## What's next for EcoSnap

**Near-Term Enhancements (Next Sprint)**

1. **Friends System**
   - Add/accept friend requests
   - Private friend leaderboards
   - See friends' recent recycles in activity feed
   - Direct friend challenges with notifications

2. **Enhanced Challenges**
   - Material-specific challenges ("Recycle 5 plastic bottles today")
   - Team challenges (university-wide goals)
   - Weekly challenge cycles with themed rewards
   - Challenge leaderboards with completion percentages

3. **Achievements and Badges**
   - Milestone achievements (100 items, 10kg CO2, Level 25)
   - Special badges (Earth Day participant, Zero Waste Week champion)
   - Rare achievements for exceptional accomplishments
   - Achievement showcase on profiles

4. **Push Notifications**
   - Daily recycling reminders at customizable times
   - Streak protection alerts ("Don't break your 15-day streak!")
   - Challenge notifications when friends challenge you
   - Milestone celebrations (level-up, achievement unlocked)

**Medium-Term Features (1-2 Months)**

5. **Advanced Analytics Dashboard**
   - Personal impact graphs over time
   - Monthly/yearly environmental reports
   - Comparison to average user or university
   - Projection of future impact based on current trends

6. **Material Education Center**
   - Detailed recycling guides by material type
   - "Ask AI" conversational assistant for recycling questions
   - Local recycling rules database by university/city
   - Interactive tutorials for new users

7. **Verification and Anti-Cheat**
   - Manual photo review queue for suspicious submissions
   - Community reporting system
   - Duplicate photo detection
   - GPS-based drop-off location verification

8. **Social Feed**
   - Photo feed of friends' recent recycles
   - Like and comment on recycles
   - Share achievements to feed
   - University-wide highlight reel

**Long-Term Vision (3-6 Months)**

9. **Partnerships and Rewards**
   - Partner with campus dining/retail for real rewards
   - Convert points to dining dollars or store credit
   - Exclusive discounts for high-level users
   - School sustainability office integration

10. **BeReal-Style "RecycleReal" Feature**
    - Random daily notification to all users
    - 2-hour window to recycle and share
    - See which friends completed today's RecycleReal
    - Bonus points and streak multipliers
    - FOMO-driven engagement and appointment behavior

11. **Advanced AI Features**
    - Multi-item detection (identify multiple recyclables in one photo)
    - Contamination warnings ("food residue detected")
    - Barcode scanning for instant product lookup
    - Confidence scoring with AI uncertainty indicators

12. **Expanded Metrics**
    - Water saved (liters)
    - Landfill space conserved (cubic meters)
    - Carbon offset equivalents (miles not driven, trees planted)
    - Integration with university sustainability goals

13. **Global Expansion**
    - Multi-university network with national leaderboards
    - Regional recycling rule databases
    - Localization for different countries/languages
    - Inter-school competitions and events

**Moonshot Ideas**

14. **Physical Integration**
    - QR codes on campus recycling bins for check-ins
    - Smart bin sensors to auto-detect deposits
    - Campus recycling center partnerships for verified drop-offs
    - Integration with university sustainability tracking systems

15. **Impact Marketplace**
    - Convert environmental points to carbon offset purchases
    - Crowdfund campus sustainability projects with points
    - Donate points to environmental nonprofits
    - Team up for collective impact goals

---

EcoSnap represents our vision for making sustainability engaging, social, and rewarding. By combining AI education, gamification psychology, and social competition, we believe we can create lasting behavior change that benefits both users and the planet. Thank you for considering EcoSnap!
