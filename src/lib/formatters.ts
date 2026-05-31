/**
 * Format seconds into a human-readable duration string
 * Examples: "3h 25m", "45m", "1h 02m", "0m"
 */
export function formatDuration(seconds: number): string {
  if (!seconds || seconds < 0) return '0m';

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  if (hours === 0) return `${minutes}m`;
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes.toString().padStart(2, '0')}m`;
}

/**
 * Format seconds into a compact string
 * Examples: "3.5h", "45m", "2m"
 */
export function formatDurationCompact(seconds: number): string {
  if (!seconds || seconds < 0) return '0m';

  const hours = seconds / 3600;
  if (hours >= 1) return `${hours.toFixed(1)}h`;

  const minutes = Math.floor(seconds / 60);
  return `${minutes}m`;
}

/**
 * Format seconds into hours with decimal
 * Example: "3.5"
 */
export function formatHours(seconds: number): string {
  if (!seconds || seconds < 0) return '0';
  return (seconds / 3600).toFixed(1);
}

/**
 * Format a time string (HH:MM)
 */
export function formatTime(isoString: string): string {
  const date = new Date(isoString);
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

/**
 * Format a date for display
 */
export function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Format a full date
 */
export function formatDateFull(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString([], {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

/**
 * Get today's date as YYYY-MM-DD
 */
export function getTodayStr(): string {
  const now = new Date();
  return `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, '0')}-${now.getDate().toString().padStart(2, '0')}`;
}

/**
 * Get the start of the current week (Monday) as YYYY-MM-DD
 */
export function getWeekStartStr(): string {
  const now = new Date();
  const day = now.getDay();
  const diff = day === 0 ? -6 : 1 - day; // Monday
  const monday = new Date(now);
  monday.setDate(now.getDate() + diff);
  return `${monday.getFullYear()}-${(monday.getMonth() + 1).toString().padStart(2, '0')}-${monday.getDate().toString().padStart(2, '0')}`;
}

/**
 * Format an hour number (0-23) to display string
 */
export function formatHourLabel(hour: number): string {
  if (hour === 0) return '12am';
  if (hour < 12) return `${hour}am`;
  if (hour === 12) return '12pm';
  return `${hour - 12}pm`;
}

/**
 * Calculate percentage change
 */
export function percentageChange(current: number, previous: number): number {
  if (previous === 0) return current > 0 ? 100 : 0;
  return ((current - previous) / previous) * 100;
}
