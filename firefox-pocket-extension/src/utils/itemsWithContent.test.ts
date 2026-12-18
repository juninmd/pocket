import browser from 'webextension-polyfill';
import { getItemsWithContent } from './itemsWithContent';
import { ItemStatus, ItemType, SavedItem } from './types';

const item = (id: string, extra: Partial<SavedItem> = {}): SavedItem => ({
  id,
  url: `https://example.com/${id}`,
  title: id,
  status: ItemStatus.Unread,
  isFavorite: false,
  type: ItemType.Article,
  tags: [],
  savedAt: '2026-01-01T00:00:00.000Z',
  ...extra,
});

describe('getItemsWithContent', () => {
  beforeEach(() => jest.clearAllMocks());

  it('reads savedItems and only separate content keys in one batched request', async () => {
    const items = [item('1'), item('2', { content: '<p>legacy</p>' }), item('3'), item('4')];
    (browser.storage.local.get as jest.Mock).mockImplementation(async (key: string | string[]) => {
      if (key === 'savedItems') return { savedItems: items };
      return { content_1: '<p>one</p>', content_3: '<p>three</p>' };
    });

    const result = await getItemsWithContent(['1', '2', '3', '4']);

    expect(browser.storage.local.get).toHaveBeenCalledTimes(2);
    expect(browser.storage.local.get).toHaveBeenLastCalledWith(['content_1', 'content_3', 'content_4']);
    expect(result.map(i => i.content)).toEqual(['<p>one</p>', '<p>legacy</p>', '<p>three</p>', undefined]);
  });

  it('filters by ids and skips the second read when content is embedded', async () => {
    const items = [item('1', { content: '<p>legacy</p>' }), item('2')];
    (browser.storage.local.get as jest.Mock).mockResolvedValue({ savedItems: items });

    const result = await getItemsWithContent(['1']);

    expect(browser.storage.local.get).toHaveBeenCalledTimes(1);
    expect(result).toEqual([items[0]]);
  });

  it('returns all items when no ids are given', async () => {
    const items = [item('1', { content: '<p>one</p>' }), item('2', { content: '<p>two</p>' })];
    (browser.storage.local.get as jest.Mock).mockResolvedValue({ savedItems: items });

    await expect(getItemsWithContent()).resolves.toEqual(items);
  });
});
