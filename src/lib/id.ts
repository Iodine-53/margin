let counter = 0;

/** Short, collision-resistant id that survives a reload (unlike a bare counter). */
export function createId(prefix = 'n'): string {
  counter += 1;
  const random = Math.random().toString(36).slice(2, 7);
  return `${prefix}_${Date.now().toString(36)}${counter.toString(36)}${random}`;
}
