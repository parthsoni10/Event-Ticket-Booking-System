/**
 * Clock utility for testable time
 * In tests, this can be mocked to control time
 */
let clockOverride = null;

/**
 * Gets the current time
 * @returns {Date} Current date/time
 */
function now() {
  return clockOverride || new Date();
}

/**
 * Sets a fixed time for testing
 * @param {Date|string|number} date - Fixed date/time
 */
function setClock(date) {
  clockOverride = date instanceof Date ? date : new Date(date);
}

/**
 * Resets the clock to real time
 */
function resetClock() {
  clockOverride = null;
}

module.exports = {
  now,
  setClock,
  resetClock
};