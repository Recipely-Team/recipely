import { SourcePlatform } from '@domain/recipes/provenance/source-platform';
import { importSourceLine } from '@presentation/base/widgets/notifications/model/import-source-line';
import { t } from '@presentation/i18n';

describe('importSourceLine', () => {
  it('writes an Instagram account with its @ sign', () => {
    expect(importSourceLine(t(), { platform: SourcePlatform.Instagram, handle: 'ayse' })).toBe('Imported from @ayse on Instagram');
  });

  it('writes a TikTok account with its @ sign', () => {
    expect(importSourceLine(t(), { platform: SourcePlatform.TikTok, handle: 'ayse' })).toBe('Imported from @ayse on TikTok');
  });

  it.each([
    [SourcePlatform.Facebook, 'Imported from Mutfak on Facebook'],
    [SourcePlatform.YouTube, 'Imported from the Mutfak channel on YouTube'],
    [SourcePlatform.Pinterest, 'Imported from Mutfak on Pinterest'],
    [SourcePlatform.Web, 'Imported from Mutfak'],
  ])('writes a %s source without an @ sign', (platform, expected) => {
    expect(importSourceLine(t(), { platform, handle: 'Mutfak' })).toBe(expected);
  });

  it('falls back to the bare platform sentence when no account was reported', () => {
    expect(importSourceLine(t(), { platform: SourcePlatform.TikTok })).toBe(t().recipes.originTiktokA11y);
    expect(importSourceLine(t(), { platform: SourcePlatform.Web })).toBe('Imported from a website');
  });
});
