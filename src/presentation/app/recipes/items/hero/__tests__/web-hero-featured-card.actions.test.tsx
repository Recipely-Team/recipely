import { create } from 'zustand';
import type { ApplicationStores } from '@application/di/application-stores';
import { renderComponent, textContent, resolvePressStyles } from '@presentation/base/test-support/render-component';
import { flatStyle } from '@presentation/base/test-support/flat-style';
import { WebHeroFeaturedCard } from '@presentation/app/recipes/items/hero/web-hero-featured-card';
import { WebHeroActionRow } from '@presentation/app/recipes/items/hero/web-hero-action-row';
import { Difficulty } from '@domain/recipes/difficulty';
import { RecipeOrigin } from '@domain/recipes/provenance/recipe-origin';
import { RecipeSummaryEntity } from '@domain/recipes/recipe-summary-entity';
import { t } from '@presentation/i18n';
import { recipeSummaryOf } from '@application/__fixtures__/recipe-summary-of';

const stores = (saved: string[] = []): Partial<ApplicationStores> =>
  ({ savedRecipesStore: create(() => ({ savedIds: new Set<string>(saved) })) }) as unknown as Partial<ApplicationStores>;

const renderCard = (props: Partial<React.ComponentProps<typeof WebHeroFeaturedCard>> = {}, saved: string[] = []) => {
  const onPress = jest.fn();
  const view = renderComponent(<WebHeroFeaturedCard recipe={recipeSummaryOf('r9', 'Menemen')} onPress={onPress} {...props} />, stores(saved));
  return { ...view, onPress };
};

describe('WebHeroFeaturedCard actions', () => {
  it('opens the recipe by id from the full-card overlay and from the View button', () => {
    const { root, onPress } = renderCard();

    (root.find((n) => n.props['accessibilityRole'] === 'button' && n.props['accessibilityLabel'] === 'Menemen' && typeof n.props['onPress'] === 'function').props['onPress'] as () => void)();
    (root.findByType(WebHeroActionRow).props['onView'] as () => void)();

    expect(onPress.mock.calls).toEqual([['r9'], ['r9']]);
  });

  it('shows no Save action unless the page supplies one, and passes the id when it does', () => {
    const plain = renderCard();
    expect(plain.root.findByType(WebHeroActionRow).props['onSave']).toBeUndefined();

    const onSave = jest.fn();
    const withSave = renderCard({ onSave });
    (withSave.root.findByType(WebHeroActionRow).props['onSave'] as () => void)();

    expect(onSave).toHaveBeenCalledWith('r9');
  });

  it('tells the action row when the viewer already saved the recipe', () => {
    expect(renderCard({}, ['r9']).root.findByType(WebHeroActionRow).props['savedByMe']).toBe(true);
    expect(renderCard({}, ['other']).root.findByType(WebHeroActionRow).props['savedByMe']).toBe(false);
  });

  it('dims the open overlay only while it is pressed', () => {
    const { root } = renderCard();
    const overlay = (pressed: boolean) => resolvePressStyles(root, { pressed }).map((style) => flatStyle(style)).find((style) => style.position === 'absolute' || style.opacity !== undefined);

    expect(overlay(true)).not.toEqual(overlay(false));
  });

  it('shows the total time with a clock only when the recipe has one', () => {
    const timed = RecipeSummaryEntity.create({
      id: 'r9', name: 'Menemen', image: '', cuisine: '', category: '', difficulty: Difficulty.Easy, totalTimeMinutes: 30, rating: 4,
      isPublished: true, moderationStatus: 'approved', likeCount: 0, likedByMe: false, commentCount: 0, viewCount: 0,
      origin: RecipeOrigin.User, sourcePlatform: null, aiWritten: false, photoCount: 0, caloriesPerServing: 0,
    });
    if (!timed.ok) throw new Error('fixture');
    const clocks = (r: ReturnType<typeof renderCard>) => r.root.findAll((n) => n.props['name'] === 'time-outline').length;

    expect(clocks(renderCard({ recipe: timed.value }))).toBeGreaterThan(0);
    expect(clocks(renderCard())).toBe(0);
    expect(textContent(renderCard({ recipe: timed.value }).root)).toContain(t().recipes.heroTotalMin.replace('{n}', '30'));
  });
});
