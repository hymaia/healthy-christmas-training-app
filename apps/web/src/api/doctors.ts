import type { Doctor } from '../api';

// Wait-time label for a doctor ("under 10 min"…).
export function waitLabel(d: Doctor): string {
  const min = Math.floor((new Date(d.nextAvailableAt).getTime() - Date.now()) / 60000);
  if (min <= 10) return 'under 10 min';
  if (min <= 30) return '10–30 min';
  if (min <= 60) return '30–60 min';
  return 'over 1 hour';
}
