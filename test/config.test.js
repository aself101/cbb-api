/**
 * Tests for config.js
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  BASE_URL,
  ENDPOINTS,
  MIN_SEASONS,
  getApiKey,
  validateSeason,
  validateDateFormat,
  validateRequired,
  validateMutuallyRequired,
  buildParams,
} from '../config.js';

describe('config.js', () => {
  // ============================================================================
  // CONSTANTS
  // ============================================================================

  describe('BASE_URL', () => {
    it('should be the CBB Data API base URL', () => {
      expect(BASE_URL).toBe('https://api.collegebasketballdata.com');
    });
  });

  describe('ENDPOINTS', () => {
    it('should have all game endpoints', () => {
      expect(ENDPOINTS.GAMES).toBe('/games');
      expect(ENDPOINTS.GAMES_MEDIA).toBe('/games/media');
      expect(ENDPOINTS.GAMES_PLAYERS).toBe('/games/players');
      expect(ENDPOINTS.GAMES_TEAMS).toBe('/games/teams');
    });

    it('should have lines endpoints', () => {
      expect(ENDPOINTS.LINES).toBe('/lines');
      expect(ENDPOINTS.LINES_PROVIDERS).toBe('/lines/providers');
    });

    it('should have teams endpoint', () => {
      expect(ENDPOINTS.TEAMS).toBe('/teams');
    });

    it('should have stats endpoints', () => {
      expect(ENDPOINTS.PLAYER_SEASON_STATS).toBe('/stats/player/season');
      expect(ENDPOINTS.PLAYER_SHOOTING_STATS).toBe('/stats/player/shooting/season');
      expect(ENDPOINTS.TEAM_SEASON_STATS).toBe('/stats/team/season');
      expect(ENDPOINTS.TEAM_SHOOTING_STATS).toBe('/stats/team/shooting/season');
    });
  });

  describe('MIN_SEASONS', () => {
    it('should have correct minimum seasons for game endpoints', () => {
      expect(MIN_SEASONS.GAMES).toBe(2003);
      expect(MIN_SEASONS.GAMES_MEDIA).toBe(2003);
      expect(MIN_SEASONS.GAMES_PLAYERS).toBe(2003);
      expect(MIN_SEASONS.GAMES_TEAMS).toBe(2003);
    });

    it('should have correct minimum season for lines', () => {
      expect(MIN_SEASONS.LINES).toBe(2013);
    });
  });

  // ============================================================================
  // API KEY
  // ============================================================================

  describe('getApiKey', () => {
    const originalEnv = process.env;

    beforeEach(() => {
      process.env = { ...originalEnv };
      delete process.env.CBB_DATA_API_KEY;
    });

    afterEach(() => {
      process.env = originalEnv;
    });

    it('should return provided API key', () => {
      expect(getApiKey('test-key')).toBe('test-key');
    });

    it('should return env API key when not provided', () => {
      process.env.CBB_DATA_API_KEY = 'env-key';
      expect(getApiKey()).toBe('env-key');
    });

    it('should prefer provided key over env', () => {
      process.env.CBB_DATA_API_KEY = 'env-key';
      expect(getApiKey('provided-key')).toBe('provided-key');
    });

    it('should throw when no API key available', () => {
      expect(() => getApiKey()).toThrow('API key not found');
    });
  });

  // ============================================================================
  // VALIDATION
  // ============================================================================

  describe('validateSeason', () => {
    it('should pass for valid season', () => {
      expect(() => validateSeason(2025, 'GAMES')).not.toThrow();
    });

    it('should pass for exact minimum season', () => {
      expect(() => validateSeason(2003, 'GAMES')).not.toThrow();
    });

    it('should throw for season before minimum', () => {
      expect(() => validateSeason(2002, 'GAMES')).toThrow('before minimum year 2003');
    });

    it('should pass for null season', () => {
      expect(() => validateSeason(null, 'GAMES')).not.toThrow();
    });

    it('should validate lines endpoint minimum year', () => {
      expect(() => validateSeason(2012, 'LINES')).toThrow('before minimum year 2013');
      expect(() => validateSeason(2013, 'LINES')).not.toThrow();
    });
  });

  describe('validateDateFormat', () => {
    it('should pass for valid date format', () => {
      expect(() => validateDateFormat('2025-03-15', 'startDate')).not.toThrow();
    });

    it('should pass for null date', () => {
      expect(() => validateDateFormat(null, 'startDate')).not.toThrow();
    });

    it('should pass for undefined date', () => {
      expect(() => validateDateFormat(undefined, 'startDate')).not.toThrow();
    });

    it('should throw for invalid format', () => {
      expect(() => validateDateFormat('03-15-2025', 'startDate')).toThrow('YYYY-MM-DD');
    });

    it('should throw for invalid date values', () => {
      expect(() => validateDateFormat('2025-13-45', 'startDate')).toThrow();
    });

    it('should throw for non-date strings', () => {
      expect(() => validateDateFormat('not-a-date', 'startDate')).toThrow('YYYY-MM-DD');
    });
  });

  describe('validateRequired', () => {
    it('should pass for provided value', () => {
      expect(() => validateRequired(2025, 'season')).not.toThrow();
    });

    it('should pass for zero', () => {
      expect(() => validateRequired(0, 'value')).not.toThrow();
    });

    it('should pass for empty string', () => {
      expect(() => validateRequired('', 'value')).not.toThrow();
    });

    it('should throw for null', () => {
      expect(() => validateRequired(null, 'season')).toThrow("'season' is missing");
    });

    it('should throw for undefined', () => {
      expect(() => validateRequired(undefined, 'season')).toThrow("'season' is missing");
    });
  });

  describe('validateMutuallyRequired', () => {
    it('should pass when at least one OR param provided', () => {
      expect(() => validateMutuallyRequired({ team: 'Duke', conference: null }, ['team', 'conference'], 'OR')).not.toThrow();
    });

    it('should throw when no OR params provided', () => {
      expect(() => validateMutuallyRequired({ team: null, conference: null }, ['team', 'conference'], 'OR')).toThrow('At least one of');
    });

    it('should pass when exactly one XOR param provided', () => {
      expect(() => validateMutuallyRequired({ team: 'Duke', conference: null }, ['team', 'conference'], 'XOR')).not.toThrow();
    });

    it('should throw when multiple XOR params provided', () => {
      expect(() => validateMutuallyRequired({ team: 'Duke', conference: 'ACC' }, ['team', 'conference'], 'XOR')).toThrow('Exactly one of');
    });

    it('should throw when no XOR params provided', () => {
      expect(() => validateMutuallyRequired({ team: null, conference: null }, ['team', 'conference'], 'XOR')).toThrow('Exactly one of');
    });
  });

  describe('buildParams', () => {
    it('should filter out null values', () => {
      expect(buildParams({ a: 1, b: null, c: 3 })).toEqual({ a: 1, c: 3 });
    });

    it('should filter out undefined values', () => {
      expect(buildParams({ a: 1, b: undefined, c: 3 })).toEqual({ a: 1, c: 3 });
    });

    it('should keep zero values', () => {
      expect(buildParams({ a: 0, b: null })).toEqual({ a: 0 });
    });

    it('should keep empty string values', () => {
      expect(buildParams({ a: '', b: null })).toEqual({ a: '' });
    });

    it('should return empty object for all null', () => {
      expect(buildParams({ a: null, b: null })).toEqual({});
    });
  });
});
