/**
 * Greedy nearest-neighbor sort for delivery destinations.
 * Minimises total travel distance from the origin point.
 *
 * @param {{ lat: number, lng: number }} origin
 * @param {Array<{ lat: number, lng: number, [key: string]: any }>} destinations
 * @returns {Array} sorted destinations
 */
function sortByNearestNeighbor(origin, destinations) {
  const remaining = [...destinations];
  const sorted = [];
  let current = origin;

  while (remaining.length) {
    let nearestIdx = 0;
    let nearestDist = Infinity;
    remaining.forEach((d, i) => {
      const dist = Math.hypot(d.lat - current.lat, d.lng - current.lng);
      if (dist < nearestDist) {
        nearestDist = dist;
        nearestIdx = i;
      }
    });
    sorted.push(remaining[nearestIdx]);
    current = remaining[nearestIdx];
    remaining.splice(nearestIdx, 1);
  }
  return sorted;
}

/**
 * Builds a Google Maps Directions URL (no API key required).
 * Supports up to 10 waypoints — safe for MVP ~10-customer cap.
 *
 * @param {{ lat: number, lng: number }} origin
 * @param {Array<{ lat: number, lng: number }>} destinations - in desired visit order
 * @returns {string} Google Maps URL
 */
function buildGoogleMapsRoute(origin, destinations) {
  if (!destinations || destinations.length === 0) return '';
  const sorted = sortByNearestNeighbor(origin, destinations);
  const dest = sorted[sorted.length - 1];
  const waypoints = sorted
    .slice(0, -1)
    .map((d) => `${d.lat},${d.lng}`)
    .join('|');
  const url = `https://www.google.com/maps/dir/?api=1&origin=${origin.lat},${origin.lng}&destination=${dest.lat},${dest.lng}${waypoints ? `&waypoints=${waypoints}` : ''}`;
  return url;
}

module.exports = { buildGoogleMapsRoute, sortByNearestNeighbor };
