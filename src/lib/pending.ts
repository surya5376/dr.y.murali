import { REVIEW_MODE } from '@/lib/env';

/** A value is pending if it is missing, empty, or a TODO_ placeholder. */
export function isPending(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value === 'string') return value.trim() === '' || value.startsWith('TODO_');
  if (Array.isArray(value)) return value.length === 0 || value.every(isPending);
  return false;
}

export const has = (value: unknown): boolean => !isPending(value);

/** Whether to render a labelled row: filled in, or pending in review mode (where it shows a chip). */
export const showRow = (value: unknown): boolean => has(value) || REVIEW_MODE;

/** True once 'YYYY-MM-DD' is over in India. Null means "no end date". */
export function isPast(date: string | null, now = new Date()): boolean {
  return date !== null && now.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }) > date;
}
