/**
 * CBB Data API Configuration
 *
 * Contains configuration constants, API key loading, and validation helpers
 * for the College Basketball Data API wrapper.
 */

import dotenv from 'dotenv';
import path from 'path';
import os from 'os';
import fs from 'fs';

// Load environment variables from multiple locations (in priority order)
function loadEnvFiles() {
  // 1. Local .env file (highest priority)
  dotenv.config();

  // 2. Global config (~/.cbb-data/.env)
  const globalEnvPath = path.join(os.homedir(), '.cbb-data', '.env');
  if (fs.existsSync(globalEnvPath)) {
    dotenv.config({ path: globalEnvPath });
  }
}

loadEnvFiles();

// ============================================================================
// BASE CONFIGURATION
// ============================================================================

export const BASE_URL = 'https://api.collegebasketballdata.com';

// ============================================================================
// ENDPOINT DEFINITIONS
// ============================================================================

/**
 * CBB Data API endpoint paths.
 */
export const ENDPOINTS = {
  // Conferences
  CONFERENCES: '/conferences',
  CONFERENCES_HISTORY: '/conferences/history',

  // Draft
  DRAFT_PICKS: '/draft/picks',
  DRAFT_POSITIONS: '/draft/positions',
  DRAFT_TEAMS: '/draft/teams',

  // Games (2003+)
  GAMES: '/games',
  GAMES_MEDIA: '/games/media',
  GAMES_PLAYERS: '/games/players',
  GAMES_TEAMS: '/games/teams',

  // Lines (2013+)
  LINES: '/lines',
  LINES_PROVIDERS: '/lines/providers',

  // Lineups
  LINEUPS_TEAM: '/lineups/team',

  // Plays
  PLAY_TYPES: '/plays/types',
  PLAYS_DATE: '/plays/date',
  PLAYS_TEAM: '/plays/team',

  // Rankings
  RANKINGS: '/rankings',

  // Ratings
  RATINGS_SRS: '/ratings/srs',

  // Stats
  PLAYER_SEASON_STATS: '/stats/player/season',
  PLAYER_SHOOTING_STATS: '/stats/player/shooting/season',
  TEAM_SEASON_STATS: '/stats/team/season',
  TEAM_SHOOTING_STATS: '/stats/team/shooting/season',

  // Teams
  TEAMS: '/teams',
  TEAMS_ROSTER: '/teams/roster',

  // Venues
  VENUES: '/venues',
};

// ============================================================================
// ENDPOINT METADATA DEFINITIONS
// ============================================================================

/**
 * Endpoint metadata for validation and parameter handling.
 * Each definition specifies:
 * - endpoint: API endpoint path
 * - params: accepted parameter names
 * - required: parameters that must be provided
 * - mutuallyRequired: at least one of these must be provided
 * - dateParams: parameters requiring date format validation
 * - minSeason: minimum season year (if applicable)
 */
export const ENDPOINT_DEFS = {
  // -------------------------------------------------------------------------
  // CONFERENCES
  // -------------------------------------------------------------------------
  getConferences: {
    endpoint: ENDPOINTS.CONFERENCES,
    params: [],
  },
  getConferenceHistory: {
    endpoint: ENDPOINTS.CONFERENCES_HISTORY,
    params: ['conference'],
  },

  // -------------------------------------------------------------------------
  // DRAFT
  // -------------------------------------------------------------------------
  getDraftPicks: {
    endpoint: ENDPOINTS.DRAFT_PICKS,
    params: ['season', 'team', 'player'],
  },
  getDraftPositions: {
    endpoint: ENDPOINTS.DRAFT_POSITIONS,
    params: ['season'],
  },
  getDraftTeams: {
    endpoint: ENDPOINTS.DRAFT_TEAMS,
    params: [],
  },

  // -------------------------------------------------------------------------
  // GAMES
  // -------------------------------------------------------------------------
  getGames: {
    endpoint: ENDPOINTS.GAMES,
    params: ['startDateRange', 'endDateRange', 'team', 'conference', 'season', 'seasonType', 'status', 'tournament'],
    dateParams: ['startDateRange', 'endDateRange'],
    minSeason: 2003,
  },
  getGamesMedia: {
    endpoint: ENDPOINTS.GAMES_MEDIA,
    params: ['startDateRange', 'endDateRange', 'team', 'conference', 'season', 'seasonType', 'tournament'],
    dateParams: ['startDateRange', 'endDateRange'],
    minSeason: 2003,
  },
  getGamesPlayers: {
    endpoint: ENDPOINTS.GAMES_PLAYERS,
    params: ['startDateRange', 'endDateRange', 'team', 'conference', 'season', 'seasonType', 'tournament'],
    dateParams: ['startDateRange', 'endDateRange'],
    minSeason: 2003,
  },
  getGamesTeams: {
    endpoint: ENDPOINTS.GAMES_TEAMS,
    params: ['startDateRange', 'endDateRange', 'team', 'conference', 'season', 'seasonType', 'tournament'],
    dateParams: ['startDateRange', 'endDateRange'],
    minSeason: 2003,
  },

  // -------------------------------------------------------------------------
  // LINES
  // -------------------------------------------------------------------------
  getLines: {
    endpoint: ENDPOINTS.LINES,
    params: ['season', 'team', 'conference', 'startDateRange', 'endDateRange'],
    dateParams: ['startDateRange', 'endDateRange'],
    minSeason: 2013,
  },
  getLinesProviders: {
    endpoint: ENDPOINTS.LINES_PROVIDERS,
    params: [],
  },

  // -------------------------------------------------------------------------
  // LINEUPS
  // -------------------------------------------------------------------------
  getLineupsByTeam: {
    endpoint: ENDPOINTS.LINEUPS_TEAM,
    params: ['team', 'season', 'seasonType'],
    required: ['team', 'season'],
  },

  // -------------------------------------------------------------------------
  // PLAYS
  // -------------------------------------------------------------------------
  getPlayTypes: {
    endpoint: ENDPOINTS.PLAY_TYPES,
    params: [],
  },
  getPlaysByDate: {
    endpoint: ENDPOINTS.PLAYS_DATE,
    params: ['date', 'seasonType', 'playType'],
    required: ['date'],
    dateParams: ['date'],
  },
  getPlaysByTeam: {
    endpoint: ENDPOINTS.PLAYS_TEAM,
    params: ['team', 'season', 'seasonType', 'playType', 'shootingPlaysOnly'],
    required: ['team'],
  },

  // -------------------------------------------------------------------------
  // RANKINGS
  // -------------------------------------------------------------------------
  getRankings: {
    endpoint: ENDPOINTS.RANKINGS,
    params: ['season', 'week', 'seasonType'],
    required: ['season'],
  },

  // -------------------------------------------------------------------------
  // RATINGS
  // -------------------------------------------------------------------------
  getSRSRatings: {
    endpoint: ENDPOINTS.RATINGS_SRS,
    params: ['season'],
    required: ['season'],
  },

  // -------------------------------------------------------------------------
  // STATS
  // -------------------------------------------------------------------------
  getPlayerSeasonStats: {
    endpoint: ENDPOINTS.PLAYER_SEASON_STATS,
    params: ['season', 'seasonType', 'team', 'conference', 'startDateRange', 'endDateRange'],
    required: ['season'],
    dateParams: ['startDateRange', 'endDateRange'],
  },
  getPlayerShootingStats: {
    endpoint: ENDPOINTS.PLAYER_SHOOTING_STATS,
    params: ['season', 'seasonType', 'team', 'conference', 'startDateRange', 'endDateRange'],
    required: ['season'],
    mutuallyRequired: ['team', 'conference'],
    dateParams: ['startDateRange', 'endDateRange'],
  },
  getTeamSeasonStats: {
    endpoint: ENDPOINTS.TEAM_SEASON_STATS,
    params: ['season', 'seasonType', 'team', 'conference', 'startDateRange', 'endDateRange'],
    mutuallyRequired: ['season', 'team'],
    dateParams: ['startDateRange', 'endDateRange'],
  },
  getTeamShootingStats: {
    endpoint: ENDPOINTS.TEAM_SHOOTING_STATS,
    params: ['season', 'seasonType', 'team', 'conference', 'startDateRange', 'endDateRange'],
    required: ['season'],
    mutuallyRequired: ['team', 'conference'],
    dateParams: ['startDateRange', 'endDateRange'],
  },

  // -------------------------------------------------------------------------
  // TEAMS
  // -------------------------------------------------------------------------
  getTeams: {
    endpoint: ENDPOINTS.TEAMS,
    params: ['conference', 'season'],
  },
  getTeamRoster: {
    endpoint: ENDPOINTS.TEAMS_ROSTER,
    params: ['team', 'season'],
    required: ['team'],
  },

  // -------------------------------------------------------------------------
  // VENUES
  // -------------------------------------------------------------------------
  getVenues: {
    endpoint: ENDPOINTS.VENUES,
    params: [],
  },
};

// ============================================================================
// MINIMUM SEASON REQUIREMENTS (legacy - use ENDPOINT_DEFS.minSeason instead)
// ============================================================================

/**
 * @deprecated Use ENDPOINT_DEFS[methodName].minSeason instead
 */
export const MIN_SEASONS = {
  GAMES: 2003,
  GAMES_MEDIA: 2003,
  GAMES_PLAYERS: 2003,
  GAMES_TEAMS: 2003,
  LINES: 2013,
};

// ============================================================================
// API KEY LOADING
// ============================================================================

/**
 * Get CBB Data API key from environment or provided value.
 *
 * Priority:
 * 1. Explicitly provided value
 * 2. Environment variable (CBB_DATA_API_KEY)
 *
 * @param {string|null} apiKey - Optional API key
 * @returns {string} API key
 * @throws {Error} If API key is not found
 */
export function getApiKey(apiKey = null) {
  const resolved = apiKey || process.env.CBB_DATA_API_KEY;

  if (!resolved) {
    throw new Error(
      'API key not found. Set CBB_DATA_API_KEY environment variable ' +
      'or provide apiKey during initialization.'
    );
  }

  return resolved;
}

// ============================================================================
// VALIDATION HELPERS
// ============================================================================

/**
 * Validate season against minimum year requirement.
 *
 * @param {number|string} season - Season year to validate
 * @param {string} endpoint - Endpoint name for error message
 * @throws {Error} If season is before minimum year
 */
export function validateSeason(season, endpoint) {
  const minYear = MIN_SEASONS[endpoint];
  if (minYear && season && parseInt(season) < minYear) {
    throw new Error(
      `Season ${season} is before minimum year ${minYear} for ${endpoint}`
    );
  }
}

/**
 * Validate date string is in ISO 8601 format (YYYY-MM-DD).
 *
 * @param {string|null} dateStr - Date string to validate
 * @param {string} paramName - Parameter name for error messages
 * @throws {Error} If date format is invalid
 */
export function validateDateFormat(dateStr, paramName) {
  if (dateStr === null || dateStr === undefined) {
    return;
  }

  // Check format YYYY-MM-DD
  const regex = /^\d{4}-\d{2}-\d{2}$/;
  if (!regex.test(dateStr)) {
    throw new Error(
      `${paramName} must be in ISO 8601 format (YYYY-MM-DD), got: ${dateStr}`
    );
  }

  // Check it's a valid date
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) {
    throw new Error(
      `${paramName} is not a valid date: ${dateStr}`
    );
  }
}

/**
 * Validate that a required parameter is provided.
 *
 * @param {any} value - Parameter value
 * @param {string} paramName - Parameter name for error messages
 * @throws {Error} If parameter is null/undefined
 */
export function validateRequired(value, paramName) {
  if (value === null || value === undefined) {
    throw new Error(`Required parameter '${paramName}' is missing`);
  }
}

/**
 * Validate mutually required parameters (at least one must be provided).
 *
 * @param {Object} params - Parameter values object
 * @param {Array<string>} paramNames - Parameter names to check
 * @param {string} operator - 'OR' (at least one) or 'XOR' (exactly one)
 * @throws {Error} If validation fails
 */
export function validateMutuallyRequired(params, paramNames, operator = 'OR') {
  const provided = paramNames.filter(name => params[name] !== null && params[name] !== undefined);

  if (operator === 'OR' && provided.length === 0) {
    throw new Error(`At least one of [${paramNames.join(', ')}] must be provided`);
  } else if (operator === 'XOR' && provided.length !== 1) {
    throw new Error(`Exactly one of [${paramNames.join(', ')}] must be provided, got: [${provided.join(', ')}]`);
  }
}

/**
 * Build query parameters object, excluding null/undefined values.
 *
 * @param {Object} params - Parameters object
 * @returns {Object} Filtered parameters
 */
export function buildParams(params) {
  const result = {};
  for (const [key, value] of Object.entries(params)) {
    if (value !== null && value !== undefined) {
      result[key] = value;
    }
  }
  return result;
}

// ============================================================================
// HTTP CLIENT CONFIGURATION
// ============================================================================

/**
 * Default headers for API requests.
 */
export const DEFAULT_HEADERS = {
  'Accept': 'application/json',
  'Content-Type': 'application/json',
};

