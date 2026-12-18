/** Appends to a map bucket in place instead of reallocating the array per item. */
export function pushGrouped<K, V>(groups: Map<K, V[]>, key: K, value: V): void {
  const bucket = groups.get(key);
  if (bucket) {
    bucket.push(value);
  } else {
    groups.set(key, [value]);
  }
}
