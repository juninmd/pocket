import browser from 'webextension-polyfill';
import { SavedItem } from './types';
import { getSavedItems } from './storage';

/**
 * Loads stored items together with their full content using two storage reads at most.
 * Exporting used to call getItem per item, rereading savedItems and each content key N times.
 *
 * @param {string[]} [ids] - Optional ids to keep; all items are returned when omitted.
 * @returns {Promise<SavedItem[]>} Items with content attached when a content key exists.
 */
export const getItemsWithContent = async (ids?: string[]): Promise<SavedItem[]> => {
  const items = await getSavedItems();
  const selected = ids ? items.filter(item => ids.includes(item.id)) : items;
  const contentKeys = selected.filter(item => !item.content).map(item => `content_${item.id}`);
  if (contentKeys.length === 0) return selected;

  const stored = await browser.storage.local.get(contentKeys);
  return selected.map(item => {
    if (item.content) return item;
    const content = stored[`content_${item.id}`] as string | undefined;
    return content ? { ...item, content } : item;
  });
};
