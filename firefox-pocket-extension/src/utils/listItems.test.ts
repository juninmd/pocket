import browser from 'webextension-polyfill';
import { getListItems } from './listItems';
import { getItem, saveItem, updateItem } from './storage';
import { saveItems } from './saveItems';
import { ItemStatus, ItemType, SavedItem } from './types';

const item = (id: string, extra: Partial<SavedItem> = {}): SavedItem => ({
  id, url: `https://example.com/${id}`, title: id, status: ItemStatus.Unread, isFavorite: false,
  type: ItemType.Article, tags: [], savedAt: '2026-01-01T00:00:00.000Z', ...extra,
});

let store: Record<string, unknown>;
const get = browser.storage.local.get as jest.Mock;
const set = browser.storage.local.set as jest.Mock;

beforeEach(() => {
  store = {};
  get.mockReset().mockImplementation(async (keys: string | string[]) =>
    Object.fromEntries([keys].flat().filter(k => k in store).map(k => [k, store[k]])));
  set.mockReset().mockImplementation(async (values: object) => { Object.assign(store, values); });
});

const flags = async () => Object.fromEntries((await getListItems()).map(i => [i.id, i.hasContent]));

describe('getListItems', () => {
  it('tells which saved items can be opened in the reader', async () => {
    await saveItem(item('article', { content: '<p>text</p>' }));
    await saveItem(item('link'));
    await saveItems([item('batch', { content: '<p>text</p>' }), item('bookmark')]);
    expect(await flags()).toEqual({ article: true, link: false, batch: true, bookmark: false });
    expect((await getItem('article'))?.content).toBe('<p>text</p>');
  });

  it('checks items saved by older versions once and remembers the answer', async () => {
    store = { savedItems: [item('old'), item('bare'), item('inline', { content: '<p>x</p>' })], content_old: '<p>text</p>' };
    expect(await flags()).toEqual({ old: true, bare: false, inline: true });
    get.mockClear();
    expect(await flags()).toEqual({ old: true, bare: false, inline: true });
    expect(get).toHaveBeenCalledTimes(1);
    expect(get).toHaveBeenCalledWith('savedItems');
  });

  it('keeps items saved while the old contents were loading', async () => {
    store = { savedItems: [item('old')] };
    const load = get.getMockImplementation()!;
    get.mockImplementationOnce(load).mockImplementationOnce(async (keys) => {
      store.savedItems = [item('new'), item('old')];
      return load(keys);
    });
    await getListItems();
    expect((store.savedItems as SavedItem[]).map(i => i.id)).toEqual(['new', 'old']);
  });

  it('turns the flag on when content arrives later', async () => {
    await saveItem(item('a'));
    await saveItem(item('b'));
    await saveItem(item('a', { content: '<p>now</p>' }));
    await saveItems([item('b', { content: '<p>now</p>' })]);
    await saveItem(item('c'));
    await updateItem('c', { content: '<p>now</p>' });
    expect(await flags()).toEqual({ a: true, b: true, c: true });
  });
});
