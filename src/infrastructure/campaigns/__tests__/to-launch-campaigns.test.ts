import { toLaunchCampaigns } from '@infrastructure/campaigns/to-launch-campaigns';

const campaign = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
  id: 'ramadan', variant: 'splash', art: 'crescent', colorStart: '#0B1437', colorEnd: '#3730A3', imageUrl: null, title: 'Ramazan',
  body: 'İftar sofrası', ctaLabel: 'Tarifler', ctaLink: '/recipes', startsAt: '2027-02-08T00:00:00.000Z', endsAt: '2027-03-10T00:00:00.000Z', priority: 3,
  ...overrides,
});

/** The campaigns the list keeps once one entry is mapped (the others are dropped, never failing the list). */
const mapped = (...items: unknown[]) => {
  const result = toLaunchCampaigns({ campaigns: items } as never);
  if (!result.ok) throw new Error(result.failure.message);
  return result.value;
};

describe('toLaunchCampaigns', () => {
  it('fails the whole response when the campaigns field is not a list', () => {
    expect(toLaunchCampaigns({ campaigns: 'soon' } as never).ok).toBe(false);
    expect(toLaunchCampaigns({} as never).ok).toBe(false);
  });

  it('maps a valid campaign, with its window as epoch milliseconds', () => {
    const [first] = mapped(campaign());
    expect(first).toMatchObject({
      id: 'ramadan', title: 'Ramazan', body: 'İftar sofrası', ctaLabel: 'Tarifler', ctaLink: '/recipes', priority: 3,
      startsAtMs: Date.parse('2027-02-08T00:00:00.000Z'), endsAtMs: Date.parse('2027-03-10T00:00:00.000Z'),
    });
  });

  it('drops only the bad entry, never the other campaigns', () => {
    const kept = mapped(campaign({ id: 'a' }), campaign({ id: '' }), 'garbage', null, campaign({ id: 'b' }));
    expect(kept.map((item) => item.id)).toEqual(['a', 'b']);
  });

  it.each([
    ['a variant a newer server invented', { variant: 'hologram' }],
    ['a missing title', { title: '' }],
    ['a window that ends before it starts', { startsAt: '2027-03-10T00:00:00.000Z', endsAt: '2027-02-08T00:00:00.000Z' }],
    ['a window of zero length', { endsAt: '2027-02-08T00:00:00.000Z' }],
    ['a start date that is not a date', { startsAt: 'next week' }],
    ['a start date that is not even a string', { startsAt: 1_800_000_000 }],
    ['an end date that is not a string', { endsAt: null }],
    ['a start colour that is not a string', { colorStart: 123 }],
    ['an end colour that is not a string', { colorEnd: null }],
    ['a colour that is not six-digit hex', { colorStart: 'red' }],
    ['a shorthand hex colour', { colorEnd: '#fff' }],
  ])('skips a campaign with %s', (_name, overrides) => {
    expect(mapped(campaign(overrides))).toEqual([]);
  });

  describe('optional fields fall back instead of dropping the campaign', () => {
    it('an unknown art becomes none', () => {
      expect(mapped(campaign({ art: 'confetti' }))[0]?.art).toBe('none');
    });

    it('a missing body becomes empty text', () => {
      expect(mapped(campaign({ body: undefined }))[0]?.body).toBe('');
    });

    it.each([[''], [null], [42]])('a button label of %p means no button label', (label) => {
      expect(mapped(campaign({ ctaLabel: label }))[0]?.ctaLabel).toBeNull();
    });

    it.each([
      ['a missing priority', undefined],
      ['a text priority', '9'],
      ['a non-finite priority', Number.POSITIVE_INFINITY],
    ])('%s counts as zero', (_name, priority) => {
      expect(mapped(campaign({ priority }))[0]?.priority).toBe(0);
    });
  });

  describe('links are re-checked here, so the server cannot send the app anywhere unexpected', () => {
    it.each([
      ['an https link', 'https://recipely.net/ramadan', 'https://recipely.net/ramadan'],
      ['an in-app path', '/recipes', '/recipes'],
      ['a protocol-relative URL', '//evil.example/x', null],
      ['a plain http link', 'http://recipely.net', null],
      ['a javascript: link', 'javascript:alert(1)', null],
      ['a non-string link', 7, null],
    ])('treats %s as the button link', (_name, link, expected) => {
      expect(mapped(campaign({ ctaLink: link }))[0]?.ctaLink).toBe(expected);
    });

    it('accepts an https image and rejects an in-app path as an image, which has no meaning there', () => {
      expect(mapped(campaign({ imageUrl: 'https://cdn.recipely.net/a.webp' }))[0]?.imageUrl).toBe('https://cdn.recipely.net/a.webp');
      expect(mapped(campaign({ imageUrl: '/local/a.webp' }))[0]?.imageUrl).toBeNull();
    });
  });
});
