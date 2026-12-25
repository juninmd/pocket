import browser from 'webextension-polyfill';
import { SavedItem } from './types';
import { getSavedItems } from './storage';
import { withStorageLock } from './storageLock';

/**
 * Items for the dashboard: metadata plus hasContent, which tells the card to open the reader.
 * Items saved before the flag existed are checked once, and the answer is stored with them.
 *
 * @returns {Promise<SavedItem[]>} Every saved item with hasContent filled in.
 */
export const getListItems = async (): Promise<SavedItem[]> => {
  const items = await getSavedItems();
  const unknown = items.filter(item => item.hasContent === undefined);
  if (unknown.length === 0) return items;

  const stored = await browser.storage.local.get(unknown.map(item => `content_${item.id}`));
  const flagOf = (item: SavedItem) => !!(item.content || stored[`content_${item.id}`]);
  const flags = new Map(unknown.map(item => [item.id, flagOf(item)]));
  const withFlags = (list: SavedItem[]) =>
    list.map(item => (flags.has(item.id) ? { ...item, hasContent: flags.get(item.id) } : item));

  // Read again before writing: something may have been saved while the contents were loading.
  await withStorageLock(async () =>
    browser.storage.local.set({ savedItems: withFlags(await getSavedItems()) }));
  return withFlags(items);
};
