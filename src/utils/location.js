import { toAsciiNumber } from './formatters';

export function parseLocation(value) {
  const input = toAsciiNumber(value);
  if (!/^\s*[+-]?\d+(?:\.\d+)?\s*,\s*[+-]?\d+(?:\.\d+)?\s*$/.test(input)) return null;
  const [latitude, longitude] = input.split(',').map(Number);
  return Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180
    ? { latitude, longitude } : null;
}
