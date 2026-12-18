import { mergeResavedItem } from './resave';
import { ItemStatus, ItemType, SavedItem } from './types';

const base = (extra: Partial<SavedItem> = {}): SavedItem => ({
  id: '1',
  url: 'https://example.com',
  title: 'Title',
  status: ItemStatus.Unread,
  isFavorite: false,
  type: ItemType.Article,
  tags: [],
  savedAt: '2026-01-01T00:00:00.000Z',
  ...extra,
});

describe('mergeResavedItem', () => {
  it('refreshes defined metadata and keeps curation, origin and snapshot', () => {
    const existing = base({
      id: 'stored',
      isFavorite: true,
      tags: ['keep'],
      status: ItemStatus.Archived,
      snapshotUrl: 'data:old',
      aiFolder: 'Tech',
      aiTags: ['ai'],
      originalFolder: 'Imported',
    });
    const incoming = base({
      id: 'new',
      title: 'Fresh',
      excerpt: undefined,
      snapshotUrl: 'data:new',
    });

    expect(mergeResavedItem(existing, incoming, 'stored')).toEqual({
      ...existing,
      title: 'Fresh',
      excerpt: existing.excerpt,
      snapshotUrl: 'data:old',
      content: undefined,
    });
  });

  it('uses the incoming snapshot when the stored item has none', () => {
    const existing = base();
    const incoming = base({ snapshotUrl: 'data:new' });
    expect(mergeResavedItem(existing, incoming, '1').snapshotUrl).toBe('data:new');
  });
});
