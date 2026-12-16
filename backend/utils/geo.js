const EARTH_RADIUS_METERS = 6371000;

function toRadians(deg) {
  return (deg * Math.PI) / 180;
}

/**
 * Computes great-circle distance in meters using the Haversine formula.
 */
export function calculateDistanceMeters(lat1, lon1, lat2, lon2) {
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_METERS * c * 100) / 100;
}

/**
 * Validates GPS coordinates and runs anti-spoofing heuristics on the backend.
 * Returns { valid, spoofSuspected, reason }.
 */
export function validateGpsPayload({
  latitude,
  longitude,
  accuracyMeters = null,
  isMocked = false,
  previousAttempt = null,
}) {
  const lat = Number(latitude);
  const lon = Number(longitude);

  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return { valid: false, spoofSuspected: false, reason: 'Invalid GPS coordinates provided.' };
  }
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    return { valid: false, spoofSuspected: false, reason: 'GPS coordinates out of valid range.' };
  }
  if (Math.abs(lat) < 0.0001 && Math.abs(lon) < 0.0001) {
    return { valid: false, spoofSuspected: true, reason: 'Null-island (0,0) coordinates rejected.' };
  }
  if (isMocked === true) {
    return { valid: false, spoofSuspected: true, reason: 'Mocked location provider detected.' };
  }

  if (accuracyMeters !== null && accuracyMeters !== undefined) {
    const acc = Number(accuracyMeters);
    if (!Number.isFinite(acc) || acc < 0) {
      return { valid: false, spoofSuspected: true, reason: 'Invalid GPS accuracy reading.' };
    }
    if (acc === 0) {
      return {
        valid: false,
        spoofSuspected: true,
        reason: 'Suspicious zero-meter GPS accuracy detected (possible location spoofing).',
      };
    }
    if (acc > 300) {
      return {
        valid: false,
        spoofSuspected: false,
        reason: `GPS signal accuracy too low (${Math.round(acc)}m). Move to an open area and retry.`,
      };
    }
  }

  // Velocity / teleportation check against a recent attempt by the same user
  if (previousAttempt && previousAttempt.latitude != null && previousAttempt.longitude != null) {
    const elapsedSeconds = Math.max(
      1,
      (Date.now() - new Date(previousAttempt.createdAt).getTime()) / 1000
    );
    if (elapsedSeconds < 300) {
      const jumpMeters = calculateDistanceMeters(
        Number(previousAttempt.latitude),
        Number(previousAttempt.longitude),
        lat,
        lon
      );
      const speedMps = jumpMeters / elapsedSeconds;
      if (jumpMeters > 500 && speedMps > 60) {
        return {
          valid: false,
          spoofSuspected: true,
          reason: 'Impossible location jump detected between consecutive attendance requests.',
        };
      }
    }
  }

  return { valid: true, spoofSuspected: false, reason: null };
}
