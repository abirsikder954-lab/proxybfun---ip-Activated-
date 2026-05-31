export function parseDuration(input: string): number | null {
  const s = input.trim().toLowerCase();
  const combined = s.match(/^(\d+)d\s*(\d+)h$/);
  if (combined) return parseInt(combined[1]!) * 24 + parseInt(combined[2]!);
  const hoursOnly = s.match(/^(\d+)h$/);
  if (hoursOnly) { const h = parseInt(hoursOnly[1]!); return h > 0 ? h : null; }
  const daysOnly = s.match(/^(\d+)d$/);
  if (daysOnly) { const d = parseInt(daysOnly[1]!); return d > 0 ? d * 24 : null; }
  const plain = s.match(/^(\d+)$/);
  if (plain) { const d = parseInt(plain[1]!); return d > 0 ? d * 24 : null; }
  return null;
}

export function formatDuration(hours: number): string {
  if (hours < 24) return `${hours}h`;
  const d = Math.floor(hours / 24);
  const h = hours % 24;
  if (h === 0) return `${d}d`;
  return `${d}d ${h}h`;
}
