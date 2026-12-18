import { SavedItem } from './types';

const definedEntries = (obj: object) =>
  Object.fromEntries(Object.entries(obj).filter(([, value]) => value !== undefined));

/**
 * Merges refreshed page metadata over a stored item when its URL is saved again.
 * Keeps the stored id and user-owned state (favorite, archive, tags, folders, savedAt)
 * and ignores undefined metadata so a failed extraction never wipes existing fields.
 *
 * @param {SavedItem} existing - The item already stored for this URL.
 * @param {SavedItem} incoming - The freshly built item for the same URL.
 * @param {string} id - The stored id that must survive the re-save.
 * @returns {SavedItem} The metadata entry to persist (content stays in its own key).
 */
export const mergeResavedItem = (existing: SavedItem, incoming: SavedItem, id: string): SavedItem => ({
  ...existing,
  ...definedEntries(incoming),
  id,
  content: undefined,
  status: existing.status,
  isFavorite: existing.isFavorite,
  tags: existing.tags,
  savedAt: existing.savedAt,
  readAt: existing.readAt,
  aiFolder: existing.aiFolder,
  aiTags: existing.aiTags,
  originalFolder: existing.originalFolder,
  snapshotUrl: existing.snapshotUrl ?? incoming.snapshotUrl,
});
