let last: Promise<unknown> = Promise.resolve();

/**
 * Runs one storage change at a time. Every change reads the whole list, edits it and writes it back,
 * so two at once would start from the same list and the second write would erase the first.
 * All writes happen in the background page, so a queue in memory is enough.
 *
 * @param change - Reads, edits and writes the list. It must not call another locked function.
 * @returns What the change returns. A failure reaches the caller and does not stop the queue.
 */
export const withStorageLock = <T>(change: () => Promise<T>): Promise<T> => {
  const result = last.then(change);
  last = result.catch(() => {});
  return result;
};
