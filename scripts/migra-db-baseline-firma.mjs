import { createHash } from 'node:crypto';

function ordered(value) {
  if (Array.isArray(value)) return value.map(ordered);
  if (value !== null && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map((key) => [key, ordered(value[key])]));
  if (value === null || typeof value === 'string' || typeof value === 'boolean'
    || (typeof value === 'number' && Number.isFinite(value))) return value;
  throw new Error('Valore non JSON nel manifesto baseline');
}
export const jsonCanonico = (value) => JSON.stringify(ordered(value));
export const firma = (value) => createHash('sha256').update(jsonCanonico(value)).digest('hex');
