/**
 * Parses an address and returns it only when it is a web page.
 * Firefox bookmarks also hold separators (`data:`), queries (`place:`), bookmarklets (`javascript:`)
 * and internal pages (`about:`), and none of them is something to read later.
 */
export const parseWebUrl = (raw: string): URL | null => {
  try {
    const url = new URL(raw);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url : null;
  } catch {
    return null;
  }
};
