/**
 * Time utility functions for SILN.
 * Handles time calculations, formatting, and comparisons.
 */

/**
 * Returns the number of minutes between two dates.
 * Positive if `to` is after `from`.
 */
export function minutesBetween(from: Date, to: Date): number {
  return (to.getTime() - from.getTime()) / 60000;
}

/**
 * Returns the number of seconds between two dates.
 */
export function secondsBetween(from: Date, to: Date): number {
  return (to.getTime() - from.getTime()) / 1000;
}

/**
 * Adds minutes to a date and returns a new Date.
 */
export function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60000);
}

/**
 * Adds seconds to a date and returns a new Date.
 */
export function addSeconds(date: Date, seconds: number): Date {
  return new Date(date.getTime() + seconds * 1000);
}

/**
 * Subtracts minutes from a date and returns a new Date.
 */
export function subtractMinutes(date: Date, minutes: number): Date {
  return addMinutes(date, -minutes);
}

/**
 * Formats seconds into a human-readable duration string.
 * e.g. 3725 → "1h 2m"
 */
export function formatDuration(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.round((totalSeconds % 3600) / 60);

  if (hours === 0) return `${minutes}m`;
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes}m`;
}

/**
 * Formats a Date to a compact time string (e.g. "2:30 PM").
 */
export function formatTime(date: Date): string {
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

/**
 * Checks if a date is in the past.
 */
export function isPast(date: Date): boolean {
  return date.getTime() < Date.now();
}

/**
 * Checks if a date is within the next N minutes.
 */
export function isWithinMinutes(date: Date, minutes: number): boolean {
  const diff = date.getTime() - Date.now();
  return diff > 0 && diff <= minutes * 60000;
}

/**
 * Rounds a date to the nearest N-minute interval.
 * e.g. roundToMinutes(date, 5) → round to nearest 5 minutes.
 */
export function roundToMinutes(date: Date, intervalMinutes: number): Date {
  const ms = intervalMinutes * 60000;
  return new Date(Math.round(date.getTime() / ms) * ms);
}

/**
 * Clamps a value between min and max.
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
