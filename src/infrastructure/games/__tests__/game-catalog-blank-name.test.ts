import { toGameCatalogItem } from '@infrastructure/games/game-catalog-mapper';

/**
 * A catalogue row whose name was only spaces passed the mapper (any non-empty
 * string counted as text), so the Games screen drew a card with no title.
 */
describe('a game catalogue row with a blank name', () => {
  const row = { id: 'tiny-diner', url: 'https://games.example/tiny', coverUrl: 'https://games.example/tiny.png', blurb: '', kind: 'arcade', orientation: 'portrait' };

  it.each(['   ', '\t', '\n '])('drops a row named %j instead of showing a card with no title', (name) => {
    expect(toGameCatalogItem({ ...row, name }).ok).toBe(false);
  });

  it('still keeps a row whose name has text around spaces', () => {
    expect(toGameCatalogItem({ ...row, name: ' Tiny Diner ' }).ok).toBe(true);
  });
});
