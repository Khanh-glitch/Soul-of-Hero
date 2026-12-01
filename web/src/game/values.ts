/**
 * The values of a keyed table, in the same order as `Object.values`.
 *
 * The run's big tables (entities, residents, sources) are plain objects with hundreds of keys. V8 keeps such an object
 * as a hash table, and `Object.values` on a hash table is slow: measured in Node 22 on a table of 589 entities,
 * 80 µs a call against 23 µs for the keys followed by one lookup each. The simulation lists these tables dozens of
 * times in every frame, so the difference is milliseconds per frame once a base stands.
 * The result is a new array each time, exactly as with `Object.values`.
 */
export function valuesOf<T>(table: { [key: string]: T }): T[] {
  const keys = Object.keys(table), out = new Array<T>(keys.length);
  for (let i = 0; i < keys.length; i++) out[i] = table[keys[i]];
  return out;
}
