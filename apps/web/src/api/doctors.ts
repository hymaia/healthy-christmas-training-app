// Wait-time label for an appointment ("under 10 min"…).
export function waitLabel(startsAt: string): string {
  const min = Math.floor((new Date(startsAt).getTime() - Date.now()) / 60000);
  if (min <= 10) return 'under 10 min';
  if (min <= 30) return '10–30 min';
  if (min <= 60) return '30–60 min';
  return 'over 1 hour';
}
