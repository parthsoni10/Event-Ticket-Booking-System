/**
 * Converts decimal price to integer cents
 * @param {number} price - Price in decimal (e.g., 29.99)
 * @returns {number} Price in cents (e.g., 2999)
 */
function toCents(price) {
  return Math.round(price * 100);
}

/**
 * Converts integer cents to decimal price
 * @param {number} cents - Price in cents
 * @returns {number} Price in decimal
 */
function fromCents(cents) {
  return cents / 100;
}

/**
 * Formats cents as currency string
 * @param {number} cents - Price in cents
 * @param {string} [currency='USD'] - Currency code
 * @returns {string} Formatted currency string
 */
function formatCents(cents, currency = 'USD') {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency
  }).format(cents / 100);
}

module.exports = {
  toCents,
  fromCents,
  formatCents
};