/**
 * Tests for api.js
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { CBBDataAPI } from '../api.js';

describe('api.js', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
    process.env.CBB_DATA_API_KEY = 'test-api-key';
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.restoreAllMocks();
  });

  // ============================================================================
  // INITIALIZATION
  // ============================================================================

  describe('CBBDataAPI constructor', () => {
    it('should initialize with API key from environment', () => {
      const api = new CBBDataAPI({ logLevel: 'NONE' });
      expect(api.apiKey).toBe('test-api-key');
    });

    it('should initialize with provided API key', () => {
      const api = new CBBDataAPI({ apiKey: 'custom-key', logLevel: 'NONE' });
      expect(api.apiKey).toBe('custom-key');
    });

    it('should throw when no API key available', () => {
      delete process.env.CBB_DATA_API_KEY;
      expect(() => new CBBDataAPI({ logLevel: 'NONE' })).toThrow('API key not found');
    });

    it('should not have client until connect is called', () => {
      const api = new CBBDataAPI({ logLevel: 'NONE' });
      expect(api.client).toBeNull();
    });
  });

  describe('connect', () => {
    it('should create HTTP client', () => {
      const api = new CBBDataAPI({ logLevel: 'NONE' });
      api.connect();
      expect(api.client).not.toBeNull();
    });
  });

  describe('close', () => {
    it('should close the client', () => {
      const api = new CBBDataAPI({ logLevel: 'NONE' });
      api.connect();
      api.close();
      expect(api.client).toBeNull();
    });

    it('should handle close when not connected', () => {
      const api = new CBBDataAPI({ logLevel: 'NONE' });
      expect(() => api.close()).not.toThrow();
    });
  });

  // ============================================================================
  // GAMES METHODS
  // ============================================================================

  describe('getGames', () => {
    let api;

    beforeEach(() => {
      api = new CBBDataAPI({ logLevel: 'NONE' });
    });

    it('should throw when not connected', async () => {
      await expect(api.getGames()).rejects.toThrow('Call connect() first');
    });

    it('should validate date format', async () => {
      api.connect();
      await expect(api.getGames({ startDateRange: 'invalid' }))
        .rejects.toThrow('YYYY-MM-DD');
    });

    it('should validate season minimum', async () => {
      api.connect();
      await expect(api.getGames({ season: 2002 }))
        .rejects.toThrow('before minimum year 2003');
    });

    it('should fetch games with correct parameters', async () => {
      api.connect();
      const mockData = [{ id: 1, homeTeam: 'Duke', awayTeam: 'UNC' }];
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockData),
      });
      vi.stubGlobal('fetch', mockFetch);

      const result = await api.getGames({ season: 2025, team: 'Duke' });

      expect(result).toEqual(mockData);
      const [url, options] = mockFetch.mock.calls[0];
      expect(url).toContain('/games');
      expect(url).toContain('season=2025');
      expect(url).toContain('team=Duke');
      expect(options.headers.Authorization).toBe('Bearer test-api-key');
    });
  });

  describe('getGamesMedia', () => {
    let api;

    beforeEach(() => {
      api = new CBBDataAPI({ logLevel: 'NONE' });
    });

    it('should throw when not connected', async () => {
      await expect(api.getGamesMedia()).rejects.toThrow('Call connect() first');
    });

    it('should fetch media with correct parameters', async () => {
      api.connect();
      const mockData = [{ gameId: 1, network: 'ESPN' }];
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockData),
      });
      vi.stubGlobal('fetch', mockFetch);

      const result = await api.getGamesMedia({ season: 2025, conference: 'ACC' });

      expect(result).toEqual(mockData);
      const [url] = mockFetch.mock.calls[0];
      expect(url).toContain('/games/media');
      expect(url).toContain('season=2025');
      expect(url).toContain('conference=ACC');
    });

    it('should validate season minimum', async () => {
      api.connect();
      await expect(api.getGamesMedia({ season: 2002 }))
        .rejects.toThrow('before minimum year 2003');
    });
  });

  describe('getGamesPlayers', () => {
    let api;

    beforeEach(() => {
      api = new CBBDataAPI({ logLevel: 'NONE' });
    });

    it('should throw when not connected', async () => {
      await expect(api.getGamesPlayers()).rejects.toThrow('Call connect() first');
    });

    it('should fetch player box scores with correct parameters', async () => {
      api.connect();
      const mockData = [{ playerId: 1, points: 25, team: 'Duke' }];
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockData),
      });
      vi.stubGlobal('fetch', mockFetch);

      const result = await api.getGamesPlayers({
        startDateRange: '2025-03-15',
        endDateRange: '2025-03-16',
        team: 'Duke',
      });

      expect(result).toEqual(mockData);
      const [url] = mockFetch.mock.calls[0];
      expect(url).toContain('/games/players');
      expect(url).toContain('startDateRange=2025-03-15');
      expect(url).toContain('endDateRange=2025-03-16');
      expect(url).toContain('team=Duke');
    });

    it('should validate date format', async () => {
      api.connect();
      await expect(api.getGamesPlayers({ startDateRange: '03-15-2025' }))
        .rejects.toThrow('YYYY-MM-DD');
    });
  });

  describe('getGamesTeams', () => {
    let api;

    beforeEach(() => {
      api = new CBBDataAPI({ logLevel: 'NONE' });
    });

    it('should throw when not connected', async () => {
      await expect(api.getGamesTeams()).rejects.toThrow('Call connect() first');
    });

    it('should fetch team box scores with correct parameters', async () => {
      api.connect();
      const mockData = [{ gameId: 1, homeTeam: 'Duke', homeScore: 85 }];
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockData),
      });
      vi.stubGlobal('fetch', mockFetch);

      const result = await api.getGamesTeams({ season: 2025, tournament: 'NCAA' });

      expect(result).toEqual(mockData);
      const [url] = mockFetch.mock.calls[0];
      expect(url).toContain('/games/teams');
      expect(url).toContain('season=2025');
      expect(url).toContain('tournament=NCAA');
    });
  });

  // ============================================================================
  // LINES METHODS
  // ============================================================================

  describe('getLinesProviders', () => {
    let api;

    beforeEach(() => {
      api = new CBBDataAPI({ logLevel: 'NONE' });
    });

    it('should throw when not connected', async () => {
      await expect(api.getLinesProviders()).rejects.toThrow('Call connect() first');
    });

    it('should fetch line providers', async () => {
      api.connect();
      const mockData = [{ id: 1, name: 'DraftKings' }, { id: 2, name: 'FanDuel' }];
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockData),
      });
      vi.stubGlobal('fetch', mockFetch);

      const result = await api.getLinesProviders();

      expect(result).toEqual(mockData);
      const [url] = mockFetch.mock.calls[0];
      expect(url).toContain('/lines/providers');
    });
  });

  describe('getLines', () => {
    let api;

    beforeEach(() => {
      api = new CBBDataAPI({ logLevel: 'NONE' });
    });

    it('should throw when not connected', async () => {
      await expect(api.getLines()).rejects.toThrow('Call connect() first');
    });

    it('should validate season minimum', async () => {
      api.connect();
      await expect(api.getLines({ season: 2012 }))
        .rejects.toThrow('before minimum year 2013');
    });

    it('should fetch lines with correct parameters', async () => {
      api.connect();
      const mockData = [{ gameId: 1, spread: -5.5, provider: 'DraftKings' }];
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockData),
      });
      vi.stubGlobal('fetch', mockFetch);

      const result = await api.getLines({
        startDateRange: '2025-03-15',
        endDateRange: '2025-03-16',
        team: 'Duke',
      });

      expect(result).toEqual(mockData);
      const [url] = mockFetch.mock.calls[0];
      expect(url).toContain('/lines');
      expect(url).toContain('startDateRange=2025-03-15');
      expect(url).toContain('team=Duke');
    });
  });

  // ============================================================================
  // TEAMS METHODS
  // ============================================================================

  describe('getTeams', () => {
    let api;

    beforeEach(() => {
      api = new CBBDataAPI({ logLevel: 'NONE' });
    });

    it('should throw when not connected', async () => {
      await expect(api.getTeams()).rejects.toThrow('Call connect() first');
    });
  });

  // ============================================================================
  // STATS METHODS
  // ============================================================================

  describe('getPlayerSeasonStats', () => {
    let api;

    beforeEach(() => {
      api = new CBBDataAPI({ logLevel: 'NONE' });
    });

    it('should throw when not connected', async () => {
      await expect(api.getPlayerSeasonStats({ season: 2025 }))
        .rejects.toThrow('Call connect() first');
    });

    it('should require season parameter', async () => {
      api.connect();
      await expect(api.getPlayerSeasonStats({}))
        .rejects.toThrow("'season' is missing");
    });
  });

  describe('getPlayerShootingStats', () => {
    let api;

    beforeEach(() => {
      api = new CBBDataAPI({ logLevel: 'NONE' });
    });

    it('should throw when not connected', async () => {
      await expect(api.getPlayerShootingStats({ season: 2025, team: 'Duke' }))
        .rejects.toThrow('Call connect() first');
    });

    it('should require season parameter', async () => {
      api.connect();
      await expect(api.getPlayerShootingStats({ team: 'Duke' }))
        .rejects.toThrow("'season' is missing");
    });

    it('should require team or conference', async () => {
      api.connect();
      await expect(api.getPlayerShootingStats({ season: 2025 }))
        .rejects.toThrow('At least one of');
    });
  });

  describe('getTeamSeasonStats', () => {
    let api;

    beforeEach(() => {
      api = new CBBDataAPI({ logLevel: 'NONE' });
    });

    it('should throw when not connected', async () => {
      await expect(api.getTeamSeasonStats({ season: 2025 }))
        .rejects.toThrow('Call connect() first');
    });

    it('should require season or team', async () => {
      api.connect();
      await expect(api.getTeamSeasonStats({}))
        .rejects.toThrow('At least one of');
    });

    it('should accept season alone', async () => {
      api.connect();
      // This will fail on actual API call, but validation should pass
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve([]),
      });
      vi.stubGlobal('fetch', mockFetch);

      await api.getTeamSeasonStats({ season: 2025 });
      expect(mockFetch).toHaveBeenCalled();
    });

    it('should accept team alone', async () => {
      api.connect();
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve([]),
      });
      vi.stubGlobal('fetch', mockFetch);

      await api.getTeamSeasonStats({ team: 'Duke' });
      expect(mockFetch).toHaveBeenCalled();
    });
  });

  describe('getTeamShootingStats', () => {
    let api;

    beforeEach(() => {
      api = new CBBDataAPI({ logLevel: 'NONE' });
    });

    it('should throw when not connected', async () => {
      await expect(api.getTeamShootingStats({ season: 2025, team: 'Duke' }))
        .rejects.toThrow('Call connect() first');
    });

    it('should require season parameter', async () => {
      api.connect();
      await expect(api.getTeamShootingStats({ team: 'Duke' }))
        .rejects.toThrow("'season' is missing");
    });

    it('should require team or conference', async () => {
      api.connect();
      await expect(api.getTeamShootingStats({ season: 2025 }))
        .rejects.toThrow('At least one of');
    });
  });

  // ============================================================================
  // HTTP CLIENT
  // ============================================================================

  describe('HTTP Client', () => {
    it('should make GET requests with auth header', async () => {
      const api = new CBBDataAPI({ logLevel: 'NONE' });
      api.connect();

      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve([{ id: 1 }]),
      });
      vi.stubGlobal('fetch', mockFetch);

      await api.getTeams();

      expect(mockFetch).toHaveBeenCalled();
      const [url, options] = mockFetch.mock.calls[0];
      expect(url).toContain('https://api.collegebasketballdata.com/teams');
      expect(options.headers.Authorization).toBe('Bearer test-api-key');
    });

    it('should throw on HTTP error', async () => {
      const api = new CBBDataAPI({ logLevel: 'NONE' });
      api.connect();

      const mockFetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        statusText: 'Unauthorized',
      });
      vi.stubGlobal('fetch', mockFetch);

      await expect(api.getTeams()).rejects.toThrow('HTTP 401');
    });

    it('should throw on rate limit (429)', async () => {
      const api = new CBBDataAPI({ logLevel: 'NONE' });
      api.connect();

      const mockFetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 429,
        statusText: 'Too Many Requests',
      });
      vi.stubGlobal('fetch', mockFetch);

      await expect(api.getTeams()).rejects.toThrow('HTTP 429');
    });

    it('should throw on server error (500)', async () => {
      const api = new CBBDataAPI({ logLevel: 'NONE' });
      api.connect();

      const mockFetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
      });
      vi.stubGlobal('fetch', mockFetch);

      await expect(api.getTeams()).rejects.toThrow('HTTP 500');
    });

    it('should include query parameters', async () => {
      const api = new CBBDataAPI({ logLevel: 'NONE' });
      api.connect();

      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve([]),
      });
      vi.stubGlobal('fetch', mockFetch);

      await api.getTeams({ conference: 'ACC', season: 2025 });

      const [url] = mockFetch.mock.calls[0];
      expect(url).toContain('conference=ACC');
      expect(url).toContain('season=2025');
    });
  });
});
