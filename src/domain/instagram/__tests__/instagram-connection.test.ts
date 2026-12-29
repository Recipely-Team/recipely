import { InstagramConnection } from '@domain/instagram/connect/instagram-connection';
import { readReturnQuery } from '@domain/instagram/connect/read-return-query';
import { DmKeywords } from '@domain/instagram/dm/dm-keywords';
import { DmRuleEntity } from '@domain/instagram/dm/dm-rule-entity';
import type { DmRuleEntityProps } from '@domain/instagram/dm/dm-rule-entity-props';

const connection = (over: Record<string, unknown> = {}) =>
  InstagramConnection.of({
    available: true, connected: true, username: 'ayse_cooks', status: 'active', tokenExpiresAt: new Date('2027-01-01'), connectedAt: new Date('2026-12-01'), ...over,
  } as Parameters<typeof InstagramConnection.of>[0]);

describe('InstagramConnection', () => {
  it('is an unavailable, unconnected account when there is none', () => {
    const none = InstagramConnection.none();

    expect(none).toMatchObject({ isAvailable: false, isConnected: false, isActive: false, isExpired: false, username: null, displayHandle: '', tokenExpiresAt: null });
  });

  it('is active and shows an @handle while the token is fine', () => {
    const active = connection();

    expect(active).toMatchObject({ isAvailable: true, isConnected: true, isActive: true, isExpired: false, displayHandle: '@ayse_cooks', username: 'ayse_cooks' });
    expect(active.tokenExpiresAt).toEqual(new Date('2027-01-01'));
  });

  it('is expired, not active, once the token lapsed', () => {
    expect(connection({ status: 'expired' })).toMatchObject({ isExpired: true, isActive: false });
  });

  it('is never expired or active when not connected, whatever the stored status', () => {
    expect(connection({ connected: false, status: 'expired' })).toMatchObject({ isExpired: false, isActive: false });
  });
});

describe('readReturnQuery edge cases', () => {
  it('ignores a fragment, an empty pair and a pair without a name', () => {
    expect(readReturnQuery('app://x?a=1&&=2&b=hello+world#frag=9')).toEqual({ a: '1', b: 'hello world' });
  });

  it('gives a name without a value an empty string', () => {
    expect(readReturnQuery('app://x?flag')).toEqual({ flag: '' });
  });

  it('is empty without a query', () => {
    expect(readReturnQuery('app://x')).toEqual({});
  });
});

describe('DmRuleEntity', () => {
  const propsOf = (over: Partial<DmRuleEntityProps> = {}): DmRuleEntityProps => ({
    id: 'rule-1', mediaId: 'm1', media: { permalink: 'https://ig/p/1', thumbnailUrl: null, caption: 'Mercimek' },
    keywords: ['tarif'], recipeId: 'r1', recipe: { id: 'r1', name: 'Mercimek çorbası', image: null }, dmText: 'Merhaba {link}',
    publicReplyText: 'Gönderdim', enabled: true, sentCount: 3, createdAt: new Date('2026-12-01'), ...over,
  });

  it('returns ValidationFailure when the id is blank', () => {
    expect(DmRuleEntity.create(propsOf({ id: '  ' })).ok).toBe(false);
  });

  it('exposes what it was built from', () => {
    const result = DmRuleEntity.create(propsOf());
    if (!result.ok) throw new Error('rule');

    expect(result.value).toMatchObject({
      mediaId: 'm1', keywords: ['tarif'], recipeId: 'r1', dmText: 'Merhaba {link}', publicReplyText: 'Gönderdim', enabled: true, sentCount: 3,
    });
    expect(result.value.media.caption).toBe('Mercimek');
    expect(result.value.recipe?.name).toBe('Mercimek çorbası');
  });

  it('switches off without touching the original', () => {
    const result = DmRuleEntity.create(propsOf());
    if (!result.ok) throw new Error('rule');

    const off = result.value.withEnabled(false);

    expect(off.enabled).toBe(false);
    expect(result.value.enabled).toBe(true);
  });
});

describe('DmKeywords more', () => {
  it('counts and removes words', () => {
    const words = DmKeywords.of(['a', 'b']);

    expect(words.count).toBe(2);
    expect(words.without('a').value).toEqual(['b']);
    expect(words.isValid).toBe(true);
    expect(DmKeywords.empty().isValid).toBe(false);
  });

  it('is equal only to the same words in the same order', () => {
    expect(DmKeywords.of(['a', 'b']).equals(DmKeywords.of(['a', 'b']))).toBe(true);
    expect(DmKeywords.of(['a', 'b']).equals(DmKeywords.of(['b', 'a']))).toBe(false);
    expect(DmKeywords.of(['a']).equals(DmKeywords.of(['a', 'b']))).toBe(false);
  });

  it('answers the same keywords when adding a word it already has', () => {
    const words = DmKeywords.of(['a']);

    const again = words.with('A ');

    expect(again.ok && again.value).toBe(words);
  });
});
