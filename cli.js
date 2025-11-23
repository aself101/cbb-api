#!/usr/bin/env node

/**
 * CBB Data API CLI
 *
 * Command-line interface for fetching College Basketball Data API data.
 *
 * Usage:
 *   cbb --games --year 2025
 *   cbb --all --year 2025
 *   cbb --rankings --season 2025
 */

import { program } from 'commander';
import { createRequire } from 'module';
import { CBBDataAPI } from './api.js';
import {
  writeToFile,
  readFromFile,
  generateYearRange,
  generateDateRange,
  getNextDay,
  ncaamStartDate,
  ncaamEndDate,
  randomPause,
} from './utils.js';

// Dynamic version import for semantic-release compatibility
const require = createRequire(import.meta.url);
const { version } = require('./package.json');

const DEFAULT_DATA_DIR = 'datasets';

program
  .name('cbb')
  .description('College Basketball Data API data fetcher')
  .version(version);

// ============================================================================
// CATEGORY FLAGS
// ============================================================================

program
  .option('--all', 'Fetch all endpoints')
  .option('--all-conferences', 'Fetch all conference endpoints')
  .option('--all-draft', 'Fetch all draft endpoints')
  .option('--all-games', 'Fetch all game endpoints')
  .option('--all-lines', 'Fetch all lines endpoints')
  .option('--all-ratings', 'Fetch all ratings endpoints')
  .option('--all-stats', 'Fetch all stats endpoints');

// ============================================================================
// INDIVIDUAL ENDPOINT FLAGS
// ============================================================================

// Conference endpoints
program
  .option('--conferences', 'Fetch list of conferences')
  .option('--conference-history', 'Fetch conference membership history');

// Draft endpoints
program
  .option('--draft-picks', 'Fetch NBA draft picks')
  .option('--draft-positions', 'Fetch draft position stats')
  .option('--draft-teams', 'Fetch professional draft teams');

// Game endpoints (2003+)
program
  .option('--games', 'Fetch game information')
  .option('--games-media', 'Fetch broadcast information')
  .option('--games-players', 'Fetch player box scores')
  .option('--games-teams', 'Fetch team box scores');

// Lines endpoints (2013+)
program
  .option('--lines', 'Fetch betting lines')
  .option('--lines-providers', 'Fetch available line providers');

// Lineup endpoints
program
  .option('--lineups-team', 'Fetch lineup stats for team season (requires --team, --season)');

// Play endpoints
program
  .option('--play-types', 'Fetch list of play types')
  .option('--plays-date', 'Fetch plays for a date (requires --date)')
  .option('--plays-team', 'Fetch plays for a team (requires --team)');

// Rankings endpoint
program
  .option('--rankings', 'Fetch poll rankings (requires --season)');

// Ratings endpoints
program
  .option('--srs-ratings', 'Fetch SRS ratings (requires --season)');


// Stats endpoints
program
  .option('--player-season-stats', 'Fetch player season statistics')
  .option('--player-shooting-stats', 'Fetch player shooting statistics')
  .option('--team-season-stats', 'Fetch team season statistics')
  .option('--team-shooting-stats', 'Fetch team shooting statistics');

// Teams endpoints
program
  .option('--teams', 'Fetch historical team information')
  .option('--team-roster', 'Fetch team roster (requires --team)');

// Venues endpoint
program
  .option('--venues', 'Fetch venue information');

// ============================================================================
// TIME RANGE ARGUMENTS
// ============================================================================

program
  .option('--year <year>', 'Single season year', parseInt)
  .option('--start <year>', 'Start year for range', parseInt)
  .option('--end <year>', 'End year for range', parseInt)
  .option('--season <year>', 'Season for stats/rankings endpoints', parseInt)
  .option('--start-date <date>', 'Explicit start date (YYYY-MM-DD)')
  .option('--end-date <date>', 'Explicit end date (YYYY-MM-DD)')
  .option('--date <date>', 'Single date for plays-date (YYYY-MM-DD)')
  .option('--week <week>', 'Week number for rankings', parseInt);

// ============================================================================
// FILTER ARGUMENTS
// ============================================================================

program
  .option('--team <name>', 'Team name filter')
  .option('--conference <code>', 'Conference abbreviation filter')
  .option('--play-type <type>', 'Play type filter')
  .option('--shooting-only', 'Filter to shooting plays only')

// ============================================================================
// OTHER OPTIONS
// ============================================================================

program
  .option('--output-dir <path>', 'Output directory', DEFAULT_DATA_DIR)
  .option('--log-level <level>', 'Log level (DEBUG, INFO, WARNING, ERROR, NONE)', 'INFO')
  .option('--dry-run', 'Preview what would be fetched')
  .option('--examples', 'Show usage examples');

program.parse();

const opts = program.opts();

// ============================================================================
// SHOW EXAMPLES
// ============================================================================

if (opts.examples) {
  console.log(`
CBB Data API CLI - Usage Examples
==================================

# Basic Data Fetching
cbb --games --year 2025                    # Fetch games for 2025 season
cbb --teams                                # Fetch all teams
cbb --venues                               # Fetch all venues

# Rankings & Ratings
cbb --rankings --season 2025               # AP/Coaches poll rankings
cbb --srs-ratings --season 2025            # Simple Rating System

# Play-by-Play Data
cbb --plays-date --date 2025-03-15         # All plays for a date
cbb --plays-team --team Duke --season 2025 # Duke's plays
cbb --play-types                           # List of play types

# Lineups
cbb --lineups-team --team Duke --season 2025

# Draft Data
cbb --draft-picks --season 2024            # NBA draft picks
cbb --draft-teams                          # Professional teams

# Conferences
cbb --conferences                          # All conferences
cbb --conference-history --conference ACC  # ACC history

# Team Rosters
cbb --team-roster --team Duke --season 2025

# Stats
cbb --team-season-stats --season 2025
cbb --player-season-stats --season 2025 --team Duke

# Betting Lines (2013+)
cbb --lines --year 2024
cbb --lines-providers

# Fetch Everything
cbb --all --year 2025
cbb --all-ratings --season 2025
cbb --all-draft --season 2024

# Dry run
cbb --rankings --season 2025 --dry-run
`);
  process.exit(0);
}

// ============================================================================
// MAIN EXECUTION
// ============================================================================

async function main() {
  // Validate arguments
  if ((opts.start && !opts.end) || (!opts.start && opts.end)) {
    console.error('Error: --start and --end must be used together');
    process.exit(1);
  }

  if (opts.start && opts.end && opts.start > opts.end) {
    console.error(`Error: --start (${opts.start}) cannot be greater than --end (${opts.end})`);
    process.exit(1);
  }

  if ((opts.startDate && !opts.endDate) || (!opts.startDate && opts.endDate)) {
    console.error('Error: --start-date and --end-date must be used together');
    process.exit(1);
  }

  // Expand category flags
  if (opts.all) {
    opts.allConferences = true;
    opts.allDraft = true;
    opts.allGames = true;
    opts.allLines = true;
    opts.allRatings = true;
    opts.allStats = true;
    opts.teams = true;
    opts.venues = true;
    opts.playTypes = true;
  }

  if (opts.allConferences) {
    opts.conferences = true;
    opts.conferenceHistory = true;
  }

  if (opts.allDraft) {
    opts.draftPicks = true;
    opts.draftPositions = true;
    opts.draftTeams = true;
  }

  if (opts.allGames) {
    opts.games = true;
    opts.gamesMedia = true;
    opts.gamesPlayers = true;
    opts.gamesTeams = true;
  }

  if (opts.allLines) {
    opts.lines = true;
    opts.linesProviders = true;
  }

  if (opts.allRatings) {
    opts.srsRatings = true;
  }

  if (opts.allStats) {
    opts.teams = true;
    opts.playerSeasonStats = true;
    opts.playerShootingStats = true;
    opts.teamSeasonStats = true;
    opts.teamShootingStats = true;
  }

  // Check if any endpoint is selected
  const endpoints = [
    // Conferences
    opts.conferences, opts.conferenceHistory,
    // Draft
    opts.draftPicks, opts.draftPositions, opts.draftTeams,
    // Games
    opts.games, opts.gamesMedia, opts.gamesPlayers, opts.gamesTeams,
    // Lines
    opts.lines, opts.linesProviders,
    // Lineups
    opts.lineupsTeam,
    // Plays
    opts.playTypes, opts.playsDate, opts.playsTeam,
    // Rankings
    opts.rankings,
    // Ratings
    opts.srsRatings,
    // Stats
    opts.playerSeasonStats, opts.playerShootingStats, opts.teamSeasonStats, opts.teamShootingStats,
    // Teams
    opts.teams, opts.teamRoster,
    // Venues
    opts.venues,
  ];

  if (!endpoints.some(Boolean)) {
    console.error('Error: At least one endpoint must be specified');
    console.log('Run: cbb --examples for usage');
    process.exit(1);
  }

  // Determine year range
  let yearRange = [];
  let modeDesc = '';
  let dateMode = false;
  let explicitDateRange = null;

  if (opts.year) {
    yearRange = [opts.year];
    modeDesc = `single year: ${opts.year}`;
  } else if (opts.start && opts.end) {
    yearRange = generateYearRange(opts.start, opts.end);
    modeDesc = `year range: ${opts.start}-${opts.end}`;
  } else if (opts.season) {
    yearRange = [opts.season];
    modeDesc = `season: ${opts.season}`;
  } else if (opts.startDate && opts.endDate) {
    yearRange = [];
    dateMode = true;
    explicitDateRange = generateDateRange(opts.startDate, opts.endDate);
    modeDesc = `date range: ${opts.startDate} to ${opts.endDate}`;
  } else {
    yearRange = [2025];
    modeDesc = 'default: 2025';
  }

  // Handle explicit date ranges
  if (opts.startDate && opts.endDate && !explicitDateRange) {
    dateMode = true;
    explicitDateRange = generateDateRange(opts.startDate, opts.endDate);
  }

  // Display mode
  console.log('='.repeat(80));
  console.log('College Basketball Data API - Data Fetcher');
  console.log('='.repeat(80));
  console.log(`Mode: ${modeDesc}`);
  if (yearRange.length > 0) {
    console.log(`Years to process: ${yearRange.length}`);
  }
  if (dateMode && explicitDateRange) {
    console.log(`Dates to process: ${explicitDateRange.length}`);
  }
  console.log(`Output directory: ${opts.outputDir}`);
  if (opts.dryRun) {
    console.log('DRY RUN: No data will be fetched');
  }
  console.log('='.repeat(80));
  console.log();

  // Display selected endpoints
  console.log('Selected endpoints:');
  // Conferences
  if (opts.conferences) console.log('  ✓ Conferences');
  if (opts.conferenceHistory) console.log('  ✓ Conference History');
  // Draft
  if (opts.draftPicks) console.log('  ✓ Draft Picks');
  if (opts.draftPositions) console.log('  ✓ Draft Positions');
  if (opts.draftTeams) console.log('  ✓ Draft Teams');
  // Games
  if (opts.games) console.log('  ✓ Games');
  if (opts.gamesMedia) console.log('  ✓ Games Media');
  if (opts.gamesPlayers) console.log('  ✓ Games Players');
  if (opts.gamesTeams) console.log('  ✓ Games Teams');
  // Lines
  if (opts.lines) console.log('  ✓ Lines');
  if (opts.linesProviders) console.log('  ✓ Lines Providers');
  // Lineups
  if (opts.lineupsTeam) console.log('  ✓ Lineups (Team)');
  // Plays
  if (opts.playTypes) console.log('  ✓ Play Types');
  if (opts.playsDate) console.log('  ✓ Plays (Date)');
  if (opts.playsTeam) console.log('  ✓ Plays (Team)');
  // Rankings
  if (opts.rankings) console.log('  ✓ Rankings');
  // Ratings
  if (opts.srsRatings) console.log('  ✓ SRS Ratings');
  // Stats
  if (opts.playerSeasonStats) console.log('  ✓ Player Season Stats');
  if (opts.playerShootingStats) console.log('  ✓ Player Shooting Stats');
  if (opts.teamSeasonStats) console.log('  ✓ Team Season Stats');
  if (opts.teamShootingStats) console.log('  ✓ Team Shooting Stats');
  // Teams
  if (opts.teams) console.log('  ✓ Teams');
  if (opts.teamRoster) console.log('  ✓ Team Roster');
  // Venues
  if (opts.venues) console.log('  ✓ Venues');
  console.log();

  if (opts.dryRun) {
    if (yearRange.length > 0) {
      console.log('Years that would be processed:');
      for (const year of yearRange) {
        console.log(`  - ${year}`);
      }
    }
    if (dateMode && explicitDateRange) {
      console.log(`Date range: ${explicitDateRange[0]} to ${explicitDateRange[explicitDateRange.length - 1]}`);
      console.log(`Total dates: ${explicitDateRange.length}`);
    }
    console.log('\nDry run complete. No data was fetched.');
    return;
  }

  // Initialize API
  console.log('Initializing CBBDataAPI...');
  const api = new CBBDataAPI({ logLevel: opts.logLevel });
  api.connect();
  console.log('✓ Connected to College Basketball Data API\n');

  // Track results
  const apiResults = [];

  try {
    // ========================================================================
    // SIMPLE ENDPOINTS (no season/date parameters)
    // ========================================================================

    // CONFERENCES
    if (opts.conferences) {
      console.log('Fetching conferences...');
      try {
        const data = await api.getConferences();
        writeToFile(data, `${opts.outputDir}/conferences/conferences.json`);
        apiResults.push({ endpoint: 'conferences', success: true });
        console.log('✓ Conferences fetched\n');
      } catch (e) {
        apiResults.push({ endpoint: 'conferences', success: false, error: e.message });
        console.log(`✗ Failed: ${e.message}\n`);
      }
      await randomPause(2000, 7000);
    }

    // CONFERENCE HISTORY
    if (opts.conferenceHistory) {
      console.log('Fetching conference history...');
      try {
        const params = opts.conference ? { conference: opts.conference } : {};
        const data = await api.getConferenceHistory(params);
        const suffix = opts.conference ? `_${opts.conference}` : '';
        writeToFile(data, `${opts.outputDir}/conferences/history${suffix}.json`);
        apiResults.push({ endpoint: 'conference_history', success: true });
        console.log('✓ Conference history fetched\n');
      } catch (e) {
        apiResults.push({ endpoint: 'conference_history', success: false, error: e.message });
        console.log(`✗ Failed: ${e.message}\n`);
      }
      await randomPause(2000, 7000);
    }

    // DRAFT TEAMS
    if (opts.draftTeams) {
      console.log('Fetching draft teams...');
      try {
        const data = await api.getDraftTeams();
        writeToFile(data, `${opts.outputDir}/draft/teams.json`);
        apiResults.push({ endpoint: 'draft_teams', success: true });
        console.log('✓ Draft teams fetched\n');
      } catch (e) {
        apiResults.push({ endpoint: 'draft_teams', success: false, error: e.message });
        console.log(`✗ Failed: ${e.message}\n`);
      }
      await randomPause(2000, 7000);
    }

    // LINES PROVIDERS
    if (opts.linesProviders) {
      console.log('Fetching line providers...');
      try {
        const data = await api.getLinesProviders();
        writeToFile(data, `${opts.outputDir}/lines_providers/providers.json`);
        apiResults.push({ endpoint: 'lines_providers', success: true });
        console.log('✓ Line providers fetched\n');
      } catch (e) {
        apiResults.push({ endpoint: 'lines_providers', success: false, error: e.message });
        console.log(`✗ Failed: ${e.message}\n`);
      }
      await randomPause(2000, 7000);
    }

    // PLAY TYPES
    if (opts.playTypes) {
      console.log('Fetching play types...');
      try {
        const data = await api.getPlayTypes();
        writeToFile(data, `${opts.outputDir}/plays/play_types.json`);
        apiResults.push({ endpoint: 'play_types', success: true });
        console.log('✓ Play types fetched\n');
      } catch (e) {
        apiResults.push({ endpoint: 'play_types', success: false, error: e.message });
        console.log(`✗ Failed: ${e.message}\n`);
      }
      await randomPause(2000, 7000);
    }

    // TEAMS
    if (opts.teams) {
      const teamsParams = {};
      if (opts.conference) teamsParams.conference = opts.conference;
      if (opts.season) teamsParams.season = opts.season;

      let filenameSuffix = '';
      if (opts.conference) filenameSuffix += `_${opts.conference}`;
      if (opts.season) filenameSuffix += `_${opts.season}`;

      console.log('Fetching teams...');
      try {
        const data = await api.getTeams(teamsParams);
        writeToFile(data, `${opts.outputDir}/teams/teams${filenameSuffix}.json`);
        apiResults.push({ endpoint: 'teams', success: true });
        console.log('✓ Teams fetched\n');
      } catch (e) {
        apiResults.push({ endpoint: 'teams', success: false, error: e.message });
        console.log(`✗ Failed: ${e.message}\n`);
      }
      await randomPause(2000, 7000);
    }

    // VENUES
    if (opts.venues) {
      console.log('Fetching venues...');
      try {
        const data = await api.getVenues();
        writeToFile(data, `${opts.outputDir}/venues/venues.json`);
        apiResults.push({ endpoint: 'venues', success: true });
        console.log('✓ Venues fetched\n');
      } catch (e) {
        apiResults.push({ endpoint: 'venues', success: false, error: e.message });
        console.log(`✗ Failed: ${e.message}\n`);
      }
      await randomPause(2000, 7000);
    }

    // ========================================================================
    // DATE-BASED PLAYS
    // ========================================================================

    if (opts.playsDate && opts.date) {
      console.log(`Fetching plays for date ${opts.date}...`);
      try {
        const params = { date: opts.date };
        if (opts.playType) params.playType = opts.playType;
        const data = await api.getPlaysByDate(params);
        writeToFile(data, `${opts.outputDir}/plays/date_${opts.date}.json`);
        apiResults.push({ endpoint: 'plays_date', success: true });
        console.log('✓ Date plays fetched\n');
      } catch (e) {
        apiResults.push({ endpoint: 'plays_date', success: false, error: e.message });
        console.log(`✗ Failed: ${e.message}\n`);
      }
      await randomPause(2000, 7000);
    }

    // ========================================================================
    // TEAM-BASED ENDPOINTS (requires --team)
    // ========================================================================

    if (opts.team) {
      const statsSeason = opts.season || yearRange[0];

      // TEAM ROSTER
      if (opts.teamRoster) {
        console.log(`Fetching roster for ${opts.team}...`);
        try {
          const params = { team: opts.team };
          if (opts.season) params.season = opts.season;
          const data = await api.getTeamRoster(params);
          const suffix = opts.season ? `_${opts.season}` : '';
          writeToFile(data, `${opts.outputDir}/rosters/${opts.team}${suffix}.json`);
          apiResults.push({ endpoint: 'team_roster', success: true });
          console.log('✓ Team roster fetched\n');
        } catch (e) {
          apiResults.push({ endpoint: 'team_roster', success: false, error: e.message });
          console.log(`✗ Failed: ${e.message}\n`);
        }
        await randomPause(2000, 7000);
      }

      // LINEUPS BY TEAM
      if (opts.lineupsTeam && statsSeason) {
        console.log(`Fetching lineups for ${opts.team} (${statsSeason})...`);
        try {
          const data = await api.getLineupsByTeam({
            team: opts.team,
            season: statsSeason,
          });
          writeToFile(data, `${opts.outputDir}/lineups/${opts.team}_${statsSeason}.json`);
          apiResults.push({ endpoint: 'lineups_team', success: true });
          console.log('✓ Team lineups fetched\n');
        } catch (e) {
          apiResults.push({ endpoint: 'lineups_team', success: false, error: e.message });
          console.log(`✗ Failed: ${e.message}\n`);
        }
        await randomPause(2000, 7000);
      }

      // PLAYS BY TEAM
      if (opts.playsTeam) {
        console.log(`Fetching plays for ${opts.team}...`);
        try {
          const params = { team: opts.team };
          if (opts.season) params.season = opts.season;
          if (opts.playType) params.playType = opts.playType;
          if (opts.shootingOnly) params.shootingPlaysOnly = true;
          const data = await api.getPlaysByTeam(params);
          const suffix = opts.season ? `_${opts.season}` : '';
          writeToFile(data, `${opts.outputDir}/plays/team_${opts.team}${suffix}.json`);
          apiResults.push({ endpoint: 'plays_team', success: true });
          console.log('✓ Team plays fetched\n');
        } catch (e) {
          apiResults.push({ endpoint: 'plays_team', success: false, error: e.message });
          console.log(`✗ Failed: ${e.message}\n`);
        }
        await randomPause(2000, 7000);
      }
    }

    // ========================================================================
    // SEASON-BASED ENDPOINTS (use yearRange)
    // ========================================================================

    for (const year of yearRange) {
      console.log(`\n--- Processing ${year} ---\n`);

      // Determine date range for this year
      let dateRange;
      if (explicitDateRange) {
        dateRange = explicitDateRange;
      } else {
        dateRange = generateDateRange(ncaamStartDate(year), ncaamEndDate(year));
      }

      // Build filter params
      const filterParams = {};
      if (opts.team) filterParams.team = opts.team;
      if (opts.conference) filterParams.conference = opts.conference;

      // DRAFT PICKS
      if (opts.draftPicks) {
        console.log(`Fetching draft picks for ${year}...`);
        try {
          const params = { season: year };
          if (opts.team) params.team = opts.team;
          const data = await api.getDraftPicks(params);
          writeToFile(data, `${opts.outputDir}/draft/picks_${year}.json`);
          apiResults.push({ endpoint: 'draft_picks', year, success: true });
          console.log('✓ Draft picks fetched\n');
        } catch (e) {
          apiResults.push({ endpoint: 'draft_picks', year, success: false, error: e.message });
          console.log(`✗ Failed: ${e.message}\n`);
        }
        await randomPause(2000, 7000);
      }

      // DRAFT POSITIONS
      if (opts.draftPositions) {
        console.log(`Fetching draft positions for ${year}...`);
        try {
          const data = await api.getDraftPositions({ season: year });
          writeToFile(data, `${opts.outputDir}/draft/positions_${year}.json`);
          apiResults.push({ endpoint: 'draft_positions', year, success: true });
          console.log('✓ Draft positions fetched\n');
        } catch (e) {
          apiResults.push({ endpoint: 'draft_positions', year, success: false, error: e.message });
          console.log(`✗ Failed: ${e.message}\n`);
        }
        await randomPause(2000, 7000);
      }

      // RANKINGS
      if (opts.rankings) {
        console.log(`Fetching rankings for ${year}...`);
        try {
          const params = { season: year };
          if (opts.week) params.week = opts.week;
          const data = await api.getRankings(params);
          const suffix = opts.week ? `_week${opts.week}` : '';
          writeToFile(data, `${opts.outputDir}/rankings/rankings_${year}${suffix}.json`);
          apiResults.push({ endpoint: 'rankings', year, success: true });
          console.log('✓ Rankings fetched\n');
        } catch (e) {
          apiResults.push({ endpoint: 'rankings', year, success: false, error: e.message });
          console.log(`✗ Failed: ${e.message}\n`);
        }
        await randomPause(2000, 7000);
      }

      // SRS RATINGS
      if (opts.srsRatings) {
        console.log(`Fetching SRS ratings for ${year}...`);
        try {
          const data = await api.getSRSRatings({ season: year });
          writeToFile(data, `${opts.outputDir}/ratings/srs_${year}.json`);
          apiResults.push({ endpoint: 'srs_ratings', year, success: true });
          console.log('✓ SRS ratings fetched\n');
        } catch (e) {
          apiResults.push({ endpoint: 'srs_ratings', year, success: false, error: e.message });
          console.log(`✗ Failed: ${e.message}\n`);
        }
        await randomPause(2000, 7000);
      }


      // GAMES ENDPOINTS
      if (opts.games || opts.gamesMedia || opts.gamesPlayers || opts.gamesTeams) {
        console.log(`Fetching game endpoints for ${year}...`);

        for (const date of dateRange) {
          const dateParams = {
            startDateRange: date,
            endDateRange: getNextDay(date),
            season: year,
            ...filterParams,
          };

          if (opts.games) {
            try {
              const data = await api.getGames(dateParams);
              writeToFile(data, `${opts.outputDir}/games/${year}/games_${date}.json`);
              apiResults.push({ endpoint: 'games', date, success: true });
            } catch (e) {
              apiResults.push({ endpoint: 'games', date, success: false, error: e.message });
            }
            await randomPause(2000, 7000);
          }

          if (opts.gamesMedia) {
            try {
              const data = await api.getGamesMedia(dateParams);
              writeToFile(data, `${opts.outputDir}/games_media/${year}/media_${date}.json`);
              apiResults.push({ endpoint: 'games_media', date, success: true });
            } catch (e) {
              apiResults.push({ endpoint: 'games_media', date, success: false, error: e.message });
            }
            await randomPause(2000, 7000);
          }

          if (opts.gamesPlayers) {
            try {
              const data = await api.getGamesPlayers(dateParams);
              writeToFile(data, `${opts.outputDir}/games_players/${year}/players_${date}.json`);
              apiResults.push({ endpoint: 'games_players', date, success: true });
            } catch (e) {
              apiResults.push({ endpoint: 'games_players', date, success: false, error: e.message });
            }
            await randomPause(2000, 7000);
          }

          if (opts.gamesTeams) {
            try {
              const data = await api.getGamesTeams(dateParams);
              writeToFile(data, `${opts.outputDir}/games_teams/${year}/teams_${date}.json`);
              apiResults.push({ endpoint: 'games_teams', date, success: true });
            } catch (e) {
              apiResults.push({ endpoint: 'games_teams', date, success: false, error: e.message });
            }
            await randomPause(2000, 7000);
          }
        }
        console.log(`✓ Game endpoints fetched for ${year}\n`);
      }

      // LINES (2013+)
      if (opts.lines && year >= 2013) {
        console.log(`Fetching lines for ${year}...`);

        for (const date of dateRange) {
          const linesParams = {
            startDateRange: date,
            endDateRange: getNextDay(date),
            season: year,
            ...filterParams,
          };
          try {
            const data = await api.getLines(linesParams);
            writeToFile(data, `${opts.outputDir}/lines/${year}/lines_${date}.json`);
            apiResults.push({ endpoint: 'lines', date, success: true });
          } catch (e) {
            apiResults.push({ endpoint: 'lines', date, success: false, error: e.message });
          }
          await randomPause(2000, 7000);
        }
        console.log(`✓ Lines fetched for ${year}\n`);
      }

      // ======================================================================
      // STATS ENDPOINTS (season-based)
      // ======================================================================

      const statsSeason = opts.season || year;

      if (opts.playerSeasonStats || opts.playerShootingStats ||
          opts.teamSeasonStats || opts.teamShootingStats) {

        // TEAM SEASON STATS
        if (opts.teamSeasonStats) {
          console.log(`Fetching team season stats for ${statsSeason}...`);
          try {
            const data = await api.getTeamSeasonStats({
              season: statsSeason,
              ...filterParams,
            });
            writeToFile(data, `${opts.outputDir}/team_season_stats/${statsSeason}/team_stats_${statsSeason}.json`);
            apiResults.push({ endpoint: 'team_season_stats', success: true });
            console.log('✓ Team season stats fetched\n');
          } catch (e) {
            apiResults.push({ endpoint: 'team_season_stats', success: false, error: e.message });
            console.log(`✗ Failed: ${e.message}\n`);
          }
          await randomPause(2000, 7000);
        }

        // For player stats and shooting stats, we need teams file
        if (opts.playerSeasonStats || opts.playerShootingStats || opts.teamShootingStats) {
          const teamsFile = `${opts.outputDir}/teams/teams_${statsSeason}.json`;
          let teamNames = [];

          try {
            const teamsData = readFromFile(teamsFile);
            if (Array.isArray(teamsData) && teamsData.length > 0) {
              const firstItem = teamsData[0];
              if ('team' in firstItem) {
                teamNames = teamsData.map(t => t.team);
              } else if ('school' in firstItem) {
                teamNames = teamsData.map(t => t.school);
              } else if ('name' in firstItem) {
                teamNames = teamsData.map(t => t.name);
              }
              console.log(`Found ${teamNames.length} teams for ${statsSeason}`);
            }
          } catch (e) {
            console.log(`Warning: Teams file not found at ${teamsFile}`);
            console.log('Please run with --teams first to download teams data.\n');
          }

          if (teamNames.length > 0) {
            // PLAYER SEASON STATS
            if (opts.playerSeasonStats) {
              console.log(`Fetching player season stats for ${statsSeason}...`);
              for (const team of teamNames) {
                try {
                  const data = await api.getPlayerSeasonStats({
                    season: statsSeason,
                    team,
                    ...(opts.conference ? { conference: opts.conference } : {}),
                  });
                  writeToFile(data, `${opts.outputDir}/player_season_stats/${statsSeason}/${team}_player_stats_${statsSeason}.json`);
                  apiResults.push({ endpoint: 'player_season_stats', team, success: true });
                } catch (e) {
                  apiResults.push({ endpoint: 'player_season_stats', team, success: false, error: e.message });
                }
                await randomPause(2000, 7000);
              }
              console.log('✓ Player season stats fetched for all teams\n');
            }

            // PLAYER SHOOTING STATS
            if (opts.playerShootingStats) {
              console.log(`Fetching player shooting stats for ${statsSeason}...`);
              for (const team of teamNames) {
                try {
                  const data = await api.getPlayerShootingStats({
                    season: statsSeason,
                    team,
                    ...(opts.conference ? { conference: opts.conference } : {}),
                  });
                  writeToFile(data, `${opts.outputDir}/player_shooting_stats/${statsSeason}/${team}_player_shooting_${statsSeason}.json`);
                  apiResults.push({ endpoint: 'player_shooting_stats', team, success: true });
                } catch (e) {
                  apiResults.push({ endpoint: 'player_shooting_stats', team, success: false, error: e.message });
                }
                await randomPause(2000, 7000);
              }
              console.log('✓ Player shooting stats fetched for all teams\n');
            }

            // TEAM SHOOTING STATS
            if (opts.teamShootingStats) {
              console.log(`Fetching team shooting stats for ${statsSeason}...`);
              for (const team of teamNames) {
                try {
                  const data = await api.getTeamShootingStats({
                    season: statsSeason,
                    team,
                    ...(opts.conference ? { conference: opts.conference } : {}),
                  });
                  writeToFile(data, `${opts.outputDir}/team_shooting_stats/${statsSeason}/${team}_team_shooting_${statsSeason}.json`);
                  apiResults.push({ endpoint: 'team_shooting_stats', team, success: true });
                } catch (e) {
                  apiResults.push({ endpoint: 'team_shooting_stats', team, success: false, error: e.message });
                }
                await randomPause(2000, 7000);
              }
              console.log('✓ Team shooting stats fetched for all teams\n');
            }
          }
        }
      }
    }

    // Display summary
    console.log('='.repeat(80));
    console.log('FETCH SUMMARY');
    console.log('='.repeat(80));

    const totalCalls = apiResults.length;
    const successfulCalls = apiResults.filter(r => r.success).length;
    const failedCalls = totalCalls - successfulCalls;

    console.log(`Total API calls: ${totalCalls}`);
    console.log(`✓ Successful: ${successfulCalls}`);
    console.log(`✗ Failed: ${failedCalls}`);

    if (failedCalls > 0) {
      console.log('\nFailed requests (first 10):');
      const failures = apiResults.filter(r => !r.success).slice(0, 10);
      for (const result of failures) {
        const desc = result.date ? `${result.endpoint} (${result.date})` :
                     result.team ? `${result.endpoint} (${result.team})` :
                     result.year ? `${result.endpoint} (${result.year})` :
                     result.endpoint;
        console.log(`  ✗ ${desc}: ${result.error?.substring(0, 60)}...`);
      }
    }

    console.log('='.repeat(80));

    if (failedCalls === 0) {
      console.log('✓ All data fetched successfully!');
    } else {
      console.log(`Warning: Completed with ${failedCalls} error(s).`);
    }

    console.log('='.repeat(80));

  } catch (error) {
    console.error(`\n✗ Unexpected error: ${error.message}`);
    if (opts.logLevel === 'DEBUG') {
      console.error(error.stack);
    }
    process.exit(1);
  } finally {
    api.close();
    console.log('\n✓ API client closed');
  }
}

main();
