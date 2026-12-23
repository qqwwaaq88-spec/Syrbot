import { time, TimestampStyles } from 'discord.js';

export const truncate = (text, max) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

export const fullDate = (ms) => time(Math.floor(ms / 1000), TimestampStyles.LongDateTime);
export const relativeDate = (ms) => time(Math.floor(ms / 1000), TimestampStyles.RelativeTime);

export const MAX_TIMEOUT_MS = 28 * 24 * 60 * 60 * 1000;
const UNIT_MS = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000, w: 604_800_000 };

/** "10m", "1h30m", "2d" -> milliseconds. Returns null if invalid or above 28 days. */
export function parseDuration(input) {
  const text = input
    .replace(/[٠-٩]/g, (digit) => '٠١٢٣٤٥٦٧٨٩'.indexOf(digit))
    .replace(/\s+/g, '')
    .toLowerCase();
  if (!/^(\d+[smhdw])+$/.test(text)) return null;
  let total = 0;
  for (const [, amount, unit] of text.matchAll(/(\d+)([smhdw])/g)) total += Number(amount) * UNIT_MS[unit];
  return total > 0 && total <= MAX_TIMEOUT_MS ? total : null;
}
