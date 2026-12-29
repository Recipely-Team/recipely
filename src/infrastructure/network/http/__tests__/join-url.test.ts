import { joinUrl } from '@infrastructure/network/http/join-url';

describe('joinUrl', () => {
  it('adds exactly one slash when the path has none', () => {
    expect(joinUrl('https://api.test', 'recipes')).toBe('https://api.test/recipes');
  });

  it('does not double the slash when the path already has one', () => {
    expect(joinUrl('https://api.test', '/recipes')).toBe('https://api.test/recipes');
  });

  it('passes an absolute URL through untouched', () => {
    expect(joinUrl('https://api.test', 'https://other.example/legal')).toBe('https://other.example/legal');
  });

  it('keeps non-ASCII path text as written', () => {
    expect(joinUrl('https://api.test', '/tarif/çorba')).toBe('https://api.test/tarif/çorba');
  });
});
