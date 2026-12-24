import { resolveTaxonomyKey } from '@presentation/base/hooks/assistant/args/resolving/resolve-taxonomy-key';

describe('resolveTaxonomyKey edges', () => {
  it('skips an option that has no name to match against, and still finds the one that has', () => {
    const options = [
      { key: 'BLANK', name: '   ' },
      { key: 'TURKISH', name: 'Türk mutfağı' },
    ];

    expect(resolveTaxonomyKey(options, 'türk')).toBe('TURKISH');
  });

  it('resolves nothing from a blank request, and nothing from options that are all blank', () => {
    expect(resolveTaxonomyKey([{ key: 'TURKISH', name: 'Türk' }], '   ')).toBeNull();
    expect(resolveTaxonomyKey([{ key: 'BLANK', name: '' }], 'türk')).toBeNull();
  });
});
