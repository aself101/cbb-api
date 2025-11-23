/**
 * CBB Data API Utilities
 *
 * Helper functions for file I/O, rate limiting, date helpers, and CLI progress.
 */

import fs from 'fs';
import path from 'path';

// ============================================================================
// FILE I/O
// ============================================================================

/**
 * Write data to a file.
 * Creates directories if they don't exist.
 *
 * @param {any} data - Data to write (will be JSON stringified if object/array)
 * @param {string} filepath - Path to write to
 * @param {string} format - 'json', 'csv', or 'auto' (default: 'auto')
 */
export function writeToFile(data, filepath, format = 'auto') {
  // Create directory if it doesn't exist
  const dir = path.dirname(filepath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  // Determine format
  let resolvedFormat = format;
  if (format === 'auto') {
    const ext = path.extname(filepath).toLowerCase();
    resolvedFormat = ext === '.csv' ? 'csv' : 'json';
  }

  if (resolvedFormat === 'csv' && Array.isArray(data) && data.length > 0) {
    // Convert array of objects to CSV
    const headers = Object.keys(data[0]);
    const csvLines = [headers.join(',')];

    for (const row of data) {
      const values = headers.map(h => {
        const val = row[h] ?? '';
        // Escape values with commas or quotes
        if (typeof val === 'string' && (val.includes(',') || val.includes('"'))) {
          return `"${val.replace(/"/g, '""')}"`;
        }
        return val;
      });
      csvLines.push(values.join(','));
    }

    fs.writeFileSync(filepath, csvLines.join('\n'));
  } else {
    // Write as JSON
    const content = typeof data === 'string' ? data : JSON.stringify(data, null, 2);
    fs.writeFileSync(filepath, content);
  }
}

/**
 * Read data from a file.
 *
 * @param {string} filepath - Path to read from
 * @param {string} format - 'json', 'text', or 'auto' (default: 'auto')
 * @returns {any} Parsed data
 */
export function readFromFile(filepath, format = 'auto') {
  if (!fs.existsSync(filepath)) {
    throw new Error(`File not found: ${filepath}`);
  }

  const content = fs.readFileSync(filepath, 'utf-8');

  let resolvedFormat = format;
  if (format === 'auto') {
    const ext = path.extname(filepath).toLowerCase();
    resolvedFormat = ext === '.json' ? 'json' : 'text';
  }

  if (resolvedFormat === 'json') {
    return JSON.parse(content);
  }

  return content;
}

// ============================================================================
// RATE LIMITING
// ============================================================================

/**
 * Pause execution for specified milliseconds.
 *
 * @param {number} ms - Milliseconds to pause
 * @returns {Promise<void>}
 */
export function pause(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Generate a random delay between min and max milliseconds.
 *
 * @param {number} minMs - Minimum milliseconds
 * @param {number} maxMs - Maximum milliseconds
 * @returns {number} Random delay in milliseconds
 */
export function randomDelay(minMs = 2000, maxMs = 7000) {
  return Math.floor(Math.random() * (maxMs - minMs + 1)) + minMs;
}

/**
 * Pause for a random delay between min and max.
 *
 * @param {number} minMs - Minimum milliseconds
 * @param {number} maxMs - Maximum milliseconds
 * @returns {Promise<void>}
 */
export async function randomPause(minMs = 2000, maxMs = 7000) {
  const delay = randomDelay(minMs, maxMs);
  await pause(delay);
}

// ============================================================================
// DATE HELPERS
// ============================================================================

/**
 * Generate an array of years from start to end (inclusive).
 *
 * @param {number} startYear - Start year
 * @param {number} endYear - End year
 * @returns {Array<number>} Array of years
 */
export function generateYearRange(startYear, endYear) {
  const years = [];
  for (let year = startYear; year <= endYear; year++) {
    years.push(year);
  }
  return years;
}

/**
 * Generate an array of dates from start to end (inclusive).
 *
 * @param {string} startDate - Start date (YYYY-MM-DD)
 * @param {string} endDate - End date (YYYY-MM-DD)
 * @returns {Array<string>} Array of date strings
 */
export function generateDateRange(startDate, endDate) {
  const dates = [];
  const current = new Date(startDate);
  const end = new Date(endDate);

  while (current <= end) {
    dates.push(current.toISOString().split('T')[0]);
    current.setDate(current.getDate() + 1);
  }

  return dates;
}

/**
 * Get the next day from a date string.
 *
 * @param {string} dateStr - Date string (YYYY-MM-DD)
 * @returns {string} Next day (YYYY-MM-DD)
 */
export function getNextDay(dateStr) {
  const date = new Date(dateStr);
  date.setDate(date.getDate() + 1);
  return date.toISOString().split('T')[0];
}

/**
 * Get the NCAAM season start date (November 1 of previous year).
 *
 * @param {number} season - Season year (e.g., 2025)
 * @returns {string} Start date (YYYY-MM-DD)
 */
export function ncaamStartDate(season) {
  return `${season - 1}-11-01`;
}

/**
 * Get the NCAAM season end date (April 30).
 *
 * @param {number} season - Season year (e.g., 2025)
 * @returns {string} End date (YYYY-MM-DD)
 */
export function ncaamEndDate(season) {
  return `${season}-04-30`;
}

// ============================================================================
// SPINNER / PROGRESS
// ============================================================================

const spinnerFrames = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];

/**
 * Create a simple CLI spinner.
 *
 * @param {string} message - Message to display
 * @returns {{ update: Function, stop: Function }} Spinner controls
 */
export function createSpinner(message) {
  let frameIndex = 0;
  let interval = null;
  let currentMessage = message;

  const update = (newMessage) => {
    currentMessage = newMessage || currentMessage;
  };

  const start = () => {
    interval = setInterval(() => {
      process.stdout.write(`\r${spinnerFrames[frameIndex]} ${currentMessage}`);
      frameIndex = (frameIndex + 1) % spinnerFrames.length;
    }, 80);
  };

  const stop = (finalMessage, success = true) => {
    if (interval) {
      clearInterval(interval);
      interval = null;
    }
    const symbol = success ? '✓' : '✗';
    process.stdout.write(`\r${symbol} ${finalMessage || currentMessage}\n`);
  };

  start();
  return { update, stop };
}

// ============================================================================
// API CALL WRAPPER
// ============================================================================

/**
 * Call an API function and save the result to a file.
 * Similar to Python's call_api utility.
 *
 * @param {Function} apiFn - API function to call
 * @param {string} filepath - Path to save result
 * @param {Object} params - Parameters to pass to API function
 * @returns {Promise<Object>} Result object with success, data, error, statusCode
 */
export async function callApi(apiFn, filepath, params = {}) {
  try {
    const data = await apiFn(params);
    writeToFile(data, filepath);
    return {
      success: true,
      data,
      error: null,
      statusCode: 200,
    };
  } catch (error) {
    return {
      success: false,
      data: null,
      error: error.message,
      statusCode: error.statusCode || null,
    };
  }
}
