/** A value is pending if it is missing, empty, or a TODO_ placeholder. */
export function isPending(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value === 'string') return value.trim() === '' || value.startsWith('TODO_');
  if (Array.isArray(value)) return value.length === 0 || value.every(isPending);
  return false;
}

export const has = (value: unknown): boolean => !isPending(value);
