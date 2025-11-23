/**
 * Tests for utils.js
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'fs';
import path from 'path';
import {
  writeToFile,
  readFromFile,
  pause,
  randomDelay,
  randomPause,
  generateYearRange,
  generateDateRange,
  getNextDay,
  ncaamStartDate,
  ncaamEndDate,
} from '../utils.js';

describe('utils.js', () => {
  // ============================================================================
  // FILE I/O
  // ============================================================================

  describe('writeToFile', () => {
    const testDir = '/tmp/cbb-data-api-test';
    const testFile = `${testDir}/test.json`;

    beforeEach(() => {
      if (fs.existsSync(testDir)) {
        fs.rmSync(testDir, { recursive: true });
      }
    });

    afterEach(() => {
      if (fs.existsSync(testDir)) {
        fs.rmSync(testDir, { recursive: true });
      }
    });

    it('should create directory if it does not exist', () => {
      writeToFile({ test: true }, testFile);
      expect(fs.existsSync(testDir)).toBe(true);
    });

    it('should write JSON data', () => {
      const data = { name: 'Duke', conference: 'ACC' };
      writeToFile(data, testFile);
      const content = JSON.parse(fs.readFileSync(testFile, 'utf-8'));
      expect(content).toEqual(data);
    });

    it('should write array data', () => {
      const data = [{ team: 'Duke' }, { team: 'UNC' }];
      writeToFile(data, testFile);
      const content = JSON.parse(fs.readFileSync(testFile, 'utf-8'));
      expect(content).toEqual(data);
    });

    it('should write CSV when format is csv', () => {
      const data = [
        { name: 'Duke', score: 85 },
        { name: 'UNC', score: 72 },
      ];
      const csvFile = `${testDir}/test.csv`;
      writeToFile(data, csvFile, 'csv');
      const content = fs.readFileSync(csvFile, 'utf-8');
      expect(content).toContain('name,score');
      expect(content).toContain('Duke,85');
      expect(content).toContain('UNC,72');
    });

    it('should auto-detect CSV from extension', () => {
      const data = [{ a: 1, b: 2 }];
      const csvFile = `${testDir}/test.csv`;
      writeToFile(data, csvFile);
      const content = fs.readFileSync(csvFile, 'utf-8');
      expect(content).toContain('a,b');
    });

    it('should escape CSV values with commas', () => {
      const data = [{ name: 'Duke, Blue Devils', score: 85 }];
      const csvFile = `${testDir}/test.csv`;
      writeToFile(data, csvFile, 'csv');
      const content = fs.readFileSync(csvFile, 'utf-8');
      expect(content).toContain('"Duke, Blue Devils"');
    });
  });

  describe('readFromFile', () => {
    const testDir = '/tmp/cbb-data-api-test';
    const testFile = `${testDir}/test.json`;

    beforeEach(() => {
      if (!fs.existsSync(testDir)) {
        fs.mkdirSync(testDir, { recursive: true });
      }
    });

    afterEach(() => {
      if (fs.existsSync(testDir)) {
        fs.rmSync(testDir, { recursive: true });
      }
    });

    it('should read JSON file', () => {
      const data = { team: 'Duke' };
      fs.writeFileSync(testFile, JSON.stringify(data));
      expect(readFromFile(testFile)).toEqual(data);
    });

    it('should read text file', () => {
      const txtFile = `${testDir}/test.txt`;
      fs.writeFileSync(txtFile, 'hello world');
      expect(readFromFile(txtFile)).toBe('hello world');
    });

    it('should throw for non-existent file', () => {
      expect(() => readFromFile('/tmp/does-not-exist.json')).toThrow('File not found');
    });
  });

  // ============================================================================
  // RATE LIMITING
  // ============================================================================

  describe('pause', () => {
    it('should pause for specified milliseconds', async () => {
      const start = Date.now();
      await pause(50);
      const elapsed = Date.now() - start;
      expect(elapsed).toBeGreaterThanOrEqual(45); // Allow some tolerance
    });
  });

  describe('randomDelay', () => {
    it('should return delay within range', () => {
      for (let i = 0; i < 100; i++) {
        const delay = randomDelay(100, 200);
        expect(delay).toBeGreaterThanOrEqual(100);
        expect(delay).toBeLessThanOrEqual(200);
      }
    });

    it('should use default values', () => {
      const delay = randomDelay();
      expect(delay).toBeGreaterThanOrEqual(2000);
      expect(delay).toBeLessThanOrEqual(7000);
    });
  });

  describe('randomPause', () => {
    it('should pause for random duration', async () => {
      const start = Date.now();
      await randomPause(50, 100);
      const elapsed = Date.now() - start;
      expect(elapsed).toBeGreaterThanOrEqual(45);
      expect(elapsed).toBeLessThanOrEqual(150);
    });
  });

  // ============================================================================
  // DATE HELPERS
  // ============================================================================

  describe('generateYearRange', () => {
    it('should generate range of years', () => {
      expect(generateYearRange(2020, 2023)).toEqual([2020, 2021, 2022, 2023]);
    });

    it('should handle single year', () => {
      expect(generateYearRange(2025, 2025)).toEqual([2025]);
    });

    it('should return empty for invalid range', () => {
      expect(generateYearRange(2025, 2020)).toEqual([]);
    });
  });

  describe('generateDateRange', () => {
    it('should generate range of dates', () => {
      const dates = generateDateRange('2025-03-01', '2025-03-03');
      expect(dates).toEqual(['2025-03-01', '2025-03-02', '2025-03-03']);
    });

    it('should handle single date', () => {
      const dates = generateDateRange('2025-03-15', '2025-03-15');
      expect(dates).toEqual(['2025-03-15']);
    });

    it('should handle month boundaries', () => {
      const dates = generateDateRange('2025-01-30', '2025-02-02');
      expect(dates).toEqual(['2025-01-30', '2025-01-31', '2025-02-01', '2025-02-02']);
    });
  });

  describe('getNextDay', () => {
    it('should return next day', () => {
      expect(getNextDay('2025-03-15')).toBe('2025-03-16');
    });

    it('should handle month boundaries', () => {
      expect(getNextDay('2025-01-31')).toBe('2025-02-01');
    });

    it('should handle year boundaries', () => {
      expect(getNextDay('2024-12-31')).toBe('2025-01-01');
    });

    it('should handle leap year', () => {
      expect(getNextDay('2024-02-28')).toBe('2024-02-29');
      expect(getNextDay('2024-02-29')).toBe('2024-03-01');
    });
  });

  describe('ncaamStartDate', () => {
    it('should return November 1 of previous year', () => {
      expect(ncaamStartDate(2025)).toBe('2024-11-01');
      expect(ncaamStartDate(2024)).toBe('2023-11-01');
    });
  });

  describe('ncaamEndDate', () => {
    it('should return April 30 of season year', () => {
      expect(ncaamEndDate(2025)).toBe('2025-04-30');
      expect(ncaamEndDate(2024)).toBe('2024-04-30');
    });
  });
});
