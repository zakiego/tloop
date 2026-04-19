export function formatInterval(interval: string): string {
  const match = interval.match(/^(\d+)(s|m|h|d)$/);
  if (!match) return interval;
  const value = parseInt(match[1]!);
  const units: Record<string, string> = { s: "sec", m: "min", h: "hr", d: "day" };
  return `${value}${units[match[2]!]}`;
}
