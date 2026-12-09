/**
 * The symptom: an owner could share a link to a recipe that was still private
 * (or waiting for review). Anyone who opened it got "not found" — the recipe
 * was never published.
 *
 * A recipe is shareable only once it is published and approved
 * (`RecipeEntity.isShareable`); until then the screen offers no share button.
 * The voice path is held to the same rule in `use-recipe-detail-assistant.test`.
 */

import { RecipeFloatingActions } from '@presentation/app/recipes/[recipeId]/body/recipe-floating-actions';
import { renderComponent } from '@presentation/base/test-support/render-component';
import { recipeEntityOf } from '@application/__fixtures__/recipe-entity-of';
import { t } from '@presentation/i18n';

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));

const shareButtons = (onShare: (() => void) | null) =>
  renderComponent(
    <RecipeFloatingActions
      insetsTop={0}
      recipeId="r1"
      canCook={false}
      liked={false}
      isSaved={false}
      saveDisabled={false}
      onShare={onShare}
      onCopyToDraft={jest.fn()}
      onToggleLike={jest.fn()}
      onToggleSave={jest.fn()}
    />,
  ).root.findAll((node) => node.props['accessibilityLabel'] === t().recipes.share && typeof node.props['onPress'] === 'function');

describe('a recipe link is shared only once the recipe is published', () => {
  it.each([
    ['private', { isPublished: false, moderationStatus: 'unreviewed' }],
    ['in review', { isPublished: true, moderationStatus: 'pending' }],
    ['rejected', { isPublished: false, moderationStatus: 'rejected' }],
  ])('a %s recipe is not shareable', (_label, state) => {
    expect(recipeEntityOf(state).isShareable).toBe(false);
  });

  it('a published, approved recipe is shareable', () => {
    expect(recipeEntityOf({ isPublished: true, moderationStatus: 'approved' }).isShareable).toBe(true);
  });

  it('offers no share button while the recipe is not published', () => {
    expect(shareButtons(null)).toHaveLength(0);
  });

  it('offers the share button for a published recipe', () => {
    expect(shareButtons(jest.fn()).length).toBeGreaterThan(0);
  });
});
