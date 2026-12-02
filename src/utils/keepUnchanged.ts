// After a reload, keeps the previous object for every item whose saved data
// didn't change, so banners that memoize on the item skip their work (review
// issue R5). Returns `previous` itself when nothing changed.
export function keepUnchanged<T>(
  previous: Record<string, T>,
  next: Record<string, T>,
): Record<string, T> {
  let changed = Object.keys(previous).length !== Object.keys(next).length;
  const result: Record<string, T> = {};
  for (const [id, item] of Object.entries(next)) {
    const old = previous[id];
    if (old !== undefined && JSON.stringify(old) === JSON.stringify(item)) {
      result[id] = old;
    } else {
      result[id] = item;
      changed = true;
    }
  }
  return changed ? result : previous;
}
