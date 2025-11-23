/**
 * College Basketball Data API Wrapper
 *
 * A Node.js wrapper for the collegebasketballdata.com API that handles
 * authentication, error handling, and provides access to games, stats, and lines data.
 *
 * @example
 * const api = new CBBDataAPI();
 * await api.connect();
 * const games = await api.getGames({ season: 2025 });
 */

import winston from 'winston';
import {
  getApiKey,
  BASE_URL,
  ENDPOINT_DEFS,
  validateDateFormat,
  validateRequired,
  validateMutuallyRequired,
  buildParams,
  DEFAULT_HEADERS,
} from './config.js';

/**
 * HTTP client for College Basketball Data API.
 */
class CBBDataHTTPClient {
  /**
   * Create HTTP client with API key authentication.
   *
   * @param {string} apiKey - API key for authentication
   * @param {Object} logger - Winston logger instance
   */
  constructor(apiKey, logger) {
    if (!apiKey) {
      throw new Error('API key is required');
    }
    this.baseUrl = BASE_URL;
    this.apiKey = apiKey;
    this.logger = logger;
  }

  /**
   * Make GET request to the API.
   *
   * @param {string} endpoint - API endpoint path
   * @param {Object} params - Query parameters
   * @returns {Promise<any>} JSON response
   */
  async get(endpoint, params = {}) {
    const url = new URL(endpoint, this.baseUrl);

    // Add query parameters
    for (const [key, value] of Object.entries(params)) {
      if (value !== null && value !== undefined) {
        url.searchParams.append(key, value);
      }
    }

    this.logger.debug(`GET ${url.toString()}`);

    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        ...DEFAULT_HEADERS,
        'Authorization': `Bearer ${this.apiKey}`,
      },
    });

    if (!response.ok) {
      const error = new Error(`HTTP ${response.status}: ${response.statusText}`);
      error.statusCode = response.status;
      throw error;
    }

    return response.json();
  }

  /**
   * Close the HTTP client (no-op for fetch, included for API compatibility).
   */
  close() {
    // No cleanup needed for fetch
  }
}

/**
 * Wrapper class for College Basketball Data API.
 *
 * Provides methods to fetch college basketball data including
 * games, media, player stats, team stats, and betting lines.
 */
export class CBBDataAPI {
  /**
   * Initialize CBBDataAPI instance.
   *
   * @param {Object} options - Configuration options
   * @param {string} options.apiKey - API key. If null, reads from environment.
   * @param {string} options.logLevel - Logging level (DEBUG, INFO, WARNING, ERROR, NONE)
   */
  constructor({ apiKey = null, logLevel = 'INFO' } = {}) {
    // Setup logging
    const isSilent = logLevel.toUpperCase() === 'NONE';
    this.logger = winston.createLogger({
      level: isSilent ? 'error' : logLevel.toLowerCase(),
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.printf(({ timestamp, level, message }) => {
          return `${timestamp} - ${level.toUpperCase()} - ${message}`;
        })
      ),
      transports: [
        new winston.transports.Console({
          silent: isSilent
        })
      ]
    });

    // Store API key
    this.apiKey = getApiKey(apiKey);

    // HTTP client will be created on connect
    this.client = null;

    this.logger.info('CBBDataAPI initialized');
  }

  /**
   * Create HTTP client and connect to API.
   */
  connect() {
    this.logger.info('Creating HTTP client...');
    this.client = new CBBDataHTTPClient(this.apiKey, this.logger);
    this.logger.info('Successfully connected to College Basketball Data API');
  }

  /**
   * Verify HTTP client exists.
   * @private
   */
  _verifyClient() {
    if (!this.client) {
      throw new Error('HTTP client not initialized. Call connect() first.');
    }
  }

  /**
   * Close the HTTP client.
   */
  close() {
    if (this.client) {
      this.client.close();
      this.client = null;
      this.logger.info('HTTP client closed');
    }
  }

  // ============================================================================
  // GENERIC FETCH HELPER
  // ============================================================================

  /**
   * Generic fetch method that uses ENDPOINT_DEFS for validation.
   *
   * @param {string} methodName - Method name matching ENDPOINT_DEFS key
   * @param {Object} opts - Parameters passed by the caller
   * @returns {Promise<any>} API response
   * @private
   */
  async _fetch(methodName, opts = {}) {
    this._verifyClient();

    const def = ENDPOINT_DEFS[methodName];
    if (!def) {
      throw new Error(`Unknown method: ${methodName}`);
    }

    // Validate required parameters
    if (def.required) {
      for (const param of def.required) {
        validateRequired(opts[param], param);
      }
    }

    // Validate mutually required (at least one)
    if (def.mutuallyRequired) {
      const mutualParams = {};
      for (const param of def.mutuallyRequired) {
        mutualParams[param] = opts[param];
      }
      validateMutuallyRequired(mutualParams, def.mutuallyRequired, 'OR');
    }

    // Validate date formats
    if (def.dateParams) {
      for (const param of def.dateParams) {
        validateDateFormat(opts[param], param);
      }
    }

    // Validate minimum season
    if (def.minSeason && opts.season) {
      const season = parseInt(opts.season);
      if (season < def.minSeason) {
        throw new Error(
          `Season ${season} is before minimum year ${def.minSeason} for ${methodName}`
        );
      }
    }

    // Build params from allowed list
    const params = buildParams(
      def.params.reduce((acc, param) => {
        if (opts[param] !== undefined) {
          acc[param] = opts[param];
        }
        return acc;
      }, {})
    );

    const result = await this.client.get(def.endpoint, params);
    this.logger.info(`Successfully fetched ${methodName} (filters: ${JSON.stringify(params)})`);
    return result;
  }

  // ============================================================================
  // CONFERENCES
  // ============================================================================

  /** Get list of all conferences. */
  async getConferences() {
    return this._fetch('getConferences');
  }

  /** Get historical conference membership data. */
  async getConferenceHistory(opts = {}) {
    return this._fetch('getConferenceHistory', opts);
  }

  // ============================================================================
  // DRAFT
  // ============================================================================

  /** Get NBA/professional draft pick information. */
  async getDraftPicks(opts = {}) {
    return this._fetch('getDraftPicks', opts);
  }

  /** Get draft position statistics and information. */
  async getDraftPositions(opts = {}) {
    return this._fetch('getDraftPositions', opts);
  }

  /** Get professional teams that drafted players. */
  async getDraftTeams() {
    return this._fetch('getDraftTeams');
  }

  // ============================================================================
  // GAMES
  // ============================================================================

  /** Get game information. Starting season: 2003. */
  async getGames(opts = {}) {
    return this._fetch('getGames', opts);
  }

  /** Get broadcast information for games. */
  async getGamesMedia(opts = {}) {
    return this._fetch('getGamesMedia', opts);
  }

  /** Get player box score statistics. */
  async getGamesPlayers(opts = {}) {
    return this._fetch('getGamesPlayers', opts);
  }

  /** Get team box score statistics. */
  async getGamesTeams(opts = {}) {
    return this._fetch('getGamesTeams', opts);
  }

  // ============================================================================
  // LINES
  // ============================================================================

  /** Get betting lines for games. Starting season: 2013. */
  async getLines(opts = {}) {
    return this._fetch('getLines', opts);
  }

  /** Get list of available betting line providers. */
  async getLinesProviders() {
    return this._fetch('getLinesProviders');
  }

  // ============================================================================
  // LINEUPS
  // ============================================================================

  /** Get lineup combinations and statistics for a team's season. @param {Object} opts - { team, season, seasonType? } */
  async getLineupsByTeam(opts) {
    return this._fetch('getLineupsByTeam', opts);
  }

  // ============================================================================
  // PLAYS
  // ============================================================================

  /** Get list of available play types. */
  async getPlayTypes() {
    return this._fetch('getPlayTypes');
  }

  /** Get all plays for games on a specific date. @param {Object} opts - { date, seasonType?, playType? } */
  async getPlaysByDate(opts) {
    return this._fetch('getPlaysByDate', opts);
  }

  /** Get all plays for a specific team. @param {Object} opts - { team, season?, seasonType?, playType?, shootingPlaysOnly? } */
  async getPlaysByTeam(opts) {
    return this._fetch('getPlaysByTeam', opts);
  }

  // ============================================================================
  // RANKINGS
  // ============================================================================

  /** Get poll rankings (AP, Coaches, etc.). @param {Object} opts - { season, week?, seasonType? } */
  async getRankings(opts) {
    return this._fetch('getRankings', opts);
  }

  // ============================================================================
  // RATINGS
  // ============================================================================

  /** Get Simple Rating System ratings. @param {Object} opts - { season } */
  async getSRSRatings(opts) {
    return this._fetch('getSRSRatings', opts);
  }

  // ============================================================================
  // STATS
  // ============================================================================

  /** Get player season statistics. @param {Object} opts - { season, seasonType?, team?, conference?, startDateRange?, endDateRange? } */
  async getPlayerSeasonStats(opts) {
    return this._fetch('getPlayerSeasonStats', opts);
  }

  /** Get player season shooting statistics. @param {Object} opts - { season, seasonType?, team?, conference?, startDateRange?, endDateRange? } (team or conference required) */
  async getPlayerShootingStats(opts) {
    return this._fetch('getPlayerShootingStats', opts);
  }

  /** Get team season statistics. @param {Object} opts - { season?, seasonType?, team?, conference?, startDateRange?, endDateRange? } (season or team required) */
  async getTeamSeasonStats(opts = {}) {
    return this._fetch('getTeamSeasonStats', opts);
  }

  /** Get team season shooting statistics. @param {Object} opts - { season, seasonType?, team?, conference?, startDateRange?, endDateRange? } (team or conference required) */
  async getTeamShootingStats(opts) {
    return this._fetch('getTeamShootingStats', opts);
  }

  // ============================================================================
  // TEAMS
  // ============================================================================

  /** Get historical team information. @param {Object} opts - { conference?, season? } */
  async getTeams(opts = {}) {
    return this._fetch('getTeams', opts);
  }

  /** Get team roster with player details. @param {Object} opts - { team, season? } */
  async getTeamRoster(opts) {
    return this._fetch('getTeamRoster', opts);
  }

  // ============================================================================
  // VENUES
  // ============================================================================

  /** Get arena/venue information. */
  async getVenues() {
    return this._fetch('getVenues');
  }
}

// Default export
export default CBBDataAPI;
