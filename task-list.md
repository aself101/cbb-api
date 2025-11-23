# CBB-API Implementation Task List

Track progress on implementing remaining CollegeBasketballData.com API routes.

## Status Legend
- [ ] Not started
- [x] Completed

---

## Conferences (2 routes)

- [x] `getConferences()` - GET /conferences - Get list of all conferences
- [x] `getConferenceHistory()` - GET /conferences/history - Historical conference membership

## Draft (3 routes)

- [x] `getDraftPicks()` - GET /draft/picks - NBA draft pick info
- [x] `getDraftPositions()` - GET /draft/positions - Draft position stats
- [x] `getDraftTeams()` - GET /draft/teams - Professional teams that drafted players

## Lineups (2 routes)

- [x] `getLineupsByGame()` - GET /lineups/game - Lineup combination stats for a game
- [x] `getLineupsByTeam()` - GET /lineups/team - Lineup stats for team season

## Plays (9 routes)

- [x] `getPlayTypes()` - GET /plays/types - List of available play types
- [x] `getPlays()` - GET /plays - Play-by-play data for a game
- [x] `getPlaysByDate()` - GET /plays/date - Plays for a specific date
- [x] `getPlaysByPlayer()` - GET /plays/player - Plays by player ID
- [x] `getPlaysByTeam()` - GET /plays/team - Plays by team
- [x] `getPlaysByTournament()` - GET /plays/tournament - Tournament plays
- [x] `getSubstitutionsByGame()` - GET /plays/substitutions/game - Substitutions by game
- [x] `getSubstitutionsByPlayer()` - GET /plays/substitutions/player - Substitutions by player
- [x] `getSubstitutionsByTeam()` - GET /plays/substitutions/team - Substitutions by team

## Rankings (1 route)

- [x] `getRankings()` - GET /rankings - Poll rankings (AP, Coaches, etc.)

## Ratings (2 routes)

- [x] `getEfficiencyRatings()` - GET /ratings/efficiency - Adjusted efficiency ratings
- [x] `getSRSRatings()` - GET /ratings/srs - Simple Rating System ratings

## Recruiting (1 route)

- [x] `getRecruits()` - GET /recruiting/recruits - Recruiting data for prospects

## Teams (1 route)

- [x] `getTeamRoster()` - GET /teams/roster - Team roster with player details

## Venues (1 route)

- [x] `getVenues()` - GET /venues - Arena/venue information

---

## Summary

| Category | Total | Completed |
|----------|-------|-----------|
| Conferences | 2 | 2 |
| Draft | 3 | 3 |
| Lineups | 2 | 2 |
| Plays | 9 | 9 |
| Rankings | 1 | 1 |
| Ratings | 2 | 2 |
| Recruiting | 1 | 1 |
| Teams | 1 | 1 |
| Venues | 1 | 1 |
| **Total** | **22** | **22** |

---

## Implementation Notes

### Architecture Refactor
The implementation used a metadata-driven approach to minimize code duplication:

1. **ENDPOINT_DEFS in config.js** - Each endpoint defined with:
   - `endpoint`: API path
   - `params`: Accepted parameters
   - `required`: Required parameters
   - `mutuallyRequired`: At least one required
   - `dateParams`: Date format validation
   - `minSeason`: Minimum season year

2. **Generic `_fetch()` in api.js** - Single method handles:
   - Client verification
   - Parameter validation
   - Date format validation
   - Season minimum validation
   - Request execution
   - Logging

3. **Thin wrapper methods** - Each API method is ~3 lines delegating to `_fetch()`

### Code Reduction
- Original pattern: ~25 lines per method
- New pattern: ~3 lines per method + ~8 lines config
- **Savings: ~70% reduction in api.js size**

### Remaining Work
- [ ] Add CLI flags for new endpoints
- [ ] Add tests for new endpoint methods
- [ ] Update README with new methods
