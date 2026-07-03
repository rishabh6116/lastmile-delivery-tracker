const User = require('../models/User');

// Haversine distance in km, used when agents have live lat/lng.
const distanceKm = (a, b) => {
  const toRad = (v) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
};

/**
 * Finds the best available agent for a drop zone.
 * Strategy:
 *  1. Candidate pool = agents with agentStatus='available' AND zone === dropZoneId
 *  2. If any candidates have currentLocation set, pick the nearest by Haversine distance
 *     to the zone (approximated by the closest agent overall, since we don't have exact
 *     drop coordinates in this simplified model).
 *  3. Otherwise, fall back to the agent who has been available the longest (least recently updated)
 *     as a simple load-balancing heuristic.
 */
const findNearestAvailableAgent = async (dropZoneId, dropCoords = null) => {
  const candidates = await User.find({
    role: 'agent',
    agentStatus: 'available',
    zone: dropZoneId,
  });

  if (candidates.length === 0) return null;

  if (dropCoords && candidates.some((c) => c.currentLocation?.lat != null)) {
    const withDistance = candidates
      .filter((c) => c.currentLocation?.lat != null && c.currentLocation?.lng != null)
      .map((c) => ({ agent: c, dist: distanceKm(dropCoords, c.currentLocation) }))
      .sort((a, b) => a.dist - b.dist);
    if (withDistance.length > 0) return withDistance[0].agent;
  }

  // Fallback: least-recently-updated available agent (simple round-robin/load balance)
  candidates.sort((a, b) => new Date(a.updatedAt) - new Date(b.updatedAt));
  return candidates[0];
};

module.exports = { findNearestAvailableAgent, distanceKm };
