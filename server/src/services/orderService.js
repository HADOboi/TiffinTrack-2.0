/**
 * Checks if the ordering cutoff has passed for a given delivery date.
 * Cutoff is applied on the *previous* evening (cutoffTime HH:mm the night before delivery).
 *
 * @param {string} cutoffTime - "HH:mm" (e.g. "21:00")
 * @param {string} deliveryDate - "YYYY-MM-DD"
 * @returns {boolean}
 */
function isCutoffPassed(cutoffTime, deliveryDate) {
  const [h, m] = cutoffTime.split(':').map(Number);
  const cutoff = new Date(deliveryDate);
  // Move to previous day and set the cutoff hour/minute
  cutoff.setDate(cutoff.getDate() - 1);
  cutoff.setHours(h, m, 0, 0);
  return Date.now() > cutoff.getTime();
}

module.exports = { isCutoffPassed };
