import { LatLng } from '../types';

/**
 * Geographic utility functions for SILN.
 * Handles distance calculations, coordinate validation, and geo math.
 */

/** Earth's mean radius in meters */
const EARTH_RADIUS_M = 6_371_000;

/**
 * Calculates the Haversine distance between two lat/lng points.
 * Returns distance in meters.
 */
export function haversineDistance(a: LatLng, b: LatLng): number {
  const dLat = degToRad(b.lat - a.lat);
  const dLng = degToRad(b.lng - a.lng);

  const sinHalfLat = Math.sin(dLat / 2);
  const sinHalfLng = Math.sin(dLng / 2);

  const h =
    sinHalfLat * sinHalfLat +
    Math.cos(degToRad(a.lat)) * Math.cos(degToRad(b.lat)) *
    sinHalfLng * sinHalfLng;

  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}

/**
 * Calculates the bearing (in degrees) from point A to point B.
 * Returns a value between 0 and 360.
 */
export function bearing(from: LatLng, to: LatLng): number {
  const fromRad = degToRad(from.lat);
  const toRad = degToRad(to.lat);
  const dLng = degToRad(to.lng - from.lng);

  const y = Math.sin(dLng) * Math.cos(toRad);
  const x =
    Math.cos(fromRad) * Math.sin(toRad) -
    Math.sin(fromRad) * Math.cos(toRad) * Math.cos(dLng);

  const bearingRad = Math.atan2(y, x);
  return ((radToDeg(bearingRad) % 360) + 360) % 360;
}

/**
 * Returns a human-friendly compass direction from a bearing in degrees.
 * e.g. 45 → "NE", 180 → "S"
 */
export function bearingToCompass(degrees: number): string {
  const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const index = Math.round(degrees / 45) % 8;
  return directions[index];
}

/**
 * Checks if a point is within a circular geofence.
 * @param point - The point to check
 * @param center - Center of the geofence
 * @param radiusMeters - Radius in meters
 */
export function isWithinGeofence(
  point: LatLng,
  center: LatLng,
  radiusMeters: number,
): boolean {
  return haversineDistance(point, center) <= radiusMeters;
}

/**
 * Calculates a new point at a given distance and bearing from a start point.
 * @param start - Starting coordinates
 * @param distanceMeters - Distance to travel
 * @param bearingDegrees - Bearing in degrees
 */
export function destinationPoint(
  start: LatLng,
  distanceMeters: number,
  bearingDegrees: number,
): LatLng {
  const d = distanceMeters / EARTH_RADIUS_M;
  const brng = degToRad(bearingDegrees);
  const lat1 = degToRad(start.lat);
  const lng1 = degToRad(start.lng);

  const lat2 = Math.asin(
    Math.sin(lat1) * Math.cos(d) +
    Math.cos(lat1) * Math.sin(d) * Math.cos(brng),
  );

  const lng2 =
    lng1 +
    Math.atan2(
      Math.sin(brng) * Math.sin(d) * Math.cos(lat1),
      Math.cos(d) - Math.sin(lat1) * Math.sin(lat2),
    );

  return {
    lat: radToDeg(lat2),
    lng: radToDeg(lng2),
  };
}

/**
 * Validates that coordinates are within valid ranges.
 */
export function isValidLatLng(coords: LatLng): boolean {
  return (
    typeof coords.lat === 'number' &&
    typeof coords.lng === 'number' &&
    coords.lat >= -90 &&
    coords.lat <= 90 &&
    coords.lng >= -180 &&
    coords.lng <= 180 &&
    !isNaN(coords.lat) &&
    !isNaN(coords.lng)
  );
}

/**
 * Formats a distance in meters to a human-readable string.
 * e.g. 1500 → "1.5 km", 800 → "800 m"
 */
export function formatDistance(meters: number): string {
  if (meters >= 1000) {
    return `${(meters / 1000).toFixed(1)} km`;
  }
  return `${Math.round(meters)} m`;
}

// ─── Conversion Helpers ─────────────────────────────────────

export function degToRad(degrees: number): number {
  return degrees * (Math.PI / 180);
}

export function radToDeg(radians: number): number {
  return radians * (180 / Math.PI);
}
