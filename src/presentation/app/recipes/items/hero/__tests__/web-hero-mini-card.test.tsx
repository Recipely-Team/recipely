import { Difficulty } from '@domain/recipes/difficulty';
import { RecipeOrigin } from '@domain/recipes/provenance/recipe-origin';
import { RecipeSummaryEntity } from '@domain/recipes/recipe-summary-entity';
import { WebHeroMiniCard } from '@presentation/app/recipes/items/hero/web-hero-mini-card';
import { flatStyle } from '@presentation/base/test-support/flat-style';
import { pressByLabel, renderComponent, resolvePressStyles, textContent } from '@presentation/base/test-support/render-component';
import { opacities } from '@presentation/base/theme';
import { t } from '@presentation/i18n';

const summary = (totalTimeMinutes: number | null): RecipeSummaryEntity => {
  const created = RecipeSummaryEntity.create({
    id: 'r7', name: 'Mercimek Çorbası', image: '', cuisine: 'TURKISH', category: 'SOUP', difficulty: Difficulty.Easy, totalTimeMinutes, rating: 4.5,
    isPublished: true, moderationStatus: 'approved', likeCount: 3, likedByMe: false, commentCount: 0, viewCount: 10,
    origin: RecipeOrigin.User, sourcePlatform: null, aiWritten: false, photoCount: 1, caloriesPerServing: 200,
  });
  if (!created.ok) throw new Error(created.failure.message);
  return created.value;
};

describe('WebHeroMiniCard', () => {
  it('shows the rank, the name, the rating and the total time', () => {
    const { root } = renderComponent(<WebHeroMiniCard recipe={summary(35)} rank={2} onPress={jest.fn()} />);

    expect(textContent(root)).toEqual(expect.arrayContaining(['2', 'Mercimek Çorbası', `35 ${t().recipes.minutes}`]));
  });

  it('leaves out the clock when the recipe has no total time', () => {
    const { root } = renderComponent(<WebHeroMiniCard recipe={summary(null)} rank={3} onPress={jest.fn()} />);

    expect(textContent(root).some((text) => text.includes(t().recipes.minutes))).toBe(false);
  });

  it('opens the recipe by id and fades while pressed', () => {
    const onPress = jest.fn();
    const { root } = renderComponent(<WebHeroMiniCard recipe={summary(35)} rank={2} onPress={onPress} />);

    pressByLabel(root, 'Mercimek Çorbası');

    expect(onPress).toHaveBeenCalledWith('r7');
    const [pressed] = resolvePressStyles(root, { pressed: true });
    const [idle] = resolvePressStyles(root, {});
    expect(flatStyle(pressed).opacity).toBe(opacities.pressedFaint);
    expect(flatStyle(idle).opacity).toBeUndefined();
  });
});
