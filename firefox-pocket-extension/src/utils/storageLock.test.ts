import browser from 'webextension-polyfill';
import { deleteItem, getItem, saveItem, updateItem } from './storage';
import { saveItems } from './saveItems';
import { withStorageLock } from './storageLock';
import { ItemStatus, ItemType, SavedItem } from './types';

const item = (id: string): SavedItem => ({
  id, url: `https://example.com/${id}`, title: id, status: ItemStatus.Unread, isFavorite: false,
  type: ItemType.Article, tags: [], savedAt: '2026-01-01T00:00:00.000Z',
});
const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value));
const tick = () => new Promise(resolve => setTimeout(resolve, 2));

let store: Record<string, unknown>;
const ids = () => (store.savedItems as SavedItem[]).map(i => i.id).sort();

beforeEach(() => {
  store = { savedItems: [] };
  // Like the real storage, every call takes a moment and works on copies.
  (browser.storage.local.get as jest.Mock).mockReset().mockImplementation(async (keys: string | string[]) => {
    await tick();
    return copy(Object.fromEntries([keys].flat().filter(k => k in store).map(k => [k, store[k]])));
  });
  (browser.storage.local.set as jest.Mock).mockReset().mockImplementation(async (values: object) => {
    await tick();
    Object.assign(store, copy(values));
  });
});

describe('withStorageLock', () => {
  it('keeps both items when two are saved at the same time', async () => {
    await Promise.all([saveItem(item('a')), saveItem(item('b'))]);
    expect(ids()).toEqual(['a', 'b']);
  });

  it('keeps a favorite marked while bookmarks are being imported', async () => {
    await saveItem(item('a'));
    const batch = Array.from({ length: 100 }, (_, n) => item(`import${n}`));
    await Promise.all([saveItems(batch), updateItem('a', { isFavorite: true }), saveItems([item('last')])]);
    expect(ids()).toHaveLength(102);
    expect((await getItem('a'))?.isFavorite).toBe(true);
  });

  it('does not bring back an item deleted during another change', async () => {
    await saveItems([item('a'), item('b')]);
    await Promise.all([updateItem('a', { isFavorite: true }), deleteItem('b')]);
    expect(ids()).toEqual(['a']);
  });

  it('reports a failure and carries on with the next change', async () => {
    const failing = withStorageLock(async () => { throw new Error('quota'); });
    const next = saveItem(item('a'));
    await expect(failing).rejects.toThrow('quota');
    await next;
    expect(ids()).toEqual(['a']);
  });
});
