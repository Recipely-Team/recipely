/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockRouter = { push: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
const mockPublishing = { publish: jest.fn(async () => undefined), unpublish: jest.fn(async () => undefined), isBusy: false };
jest.mock('@presentation/base/hooks/recipes/use-publish-recipe', () => ({ usePublishRecipe: () => mockPublishing }));
jest.mock('@presentation/base/feedback/show-toast', () => ({ showErrorToast: jest.fn(), showSuccessToast: jest.fn() }));

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { NetworkFailure } from '@core/failure';
import { recipeEntityOf } from '@application/__fixtures__/recipe-entity-of';
import type { ApplicationStores } from '@application/di/application-stores';
import type { RecipeEntity } from '@domain/recipes/recipe-entity';
import { RoutePaths } from '@presentation/base/constants';
import { showErrorToast, showSuccessToast } from '@presentation/base/feedback/show-toast';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { t } from '@presentation/i18n';
import { PanelConfirm } from '@presentation/app/recipes/[recipeId]/model/publishing/panel-confirm';
import { useOwnerStatusPanel } from '@presentation/app/recipes/[recipeId]/hooks/use-owner-status-panel';

const RECIPE = recipeEntityOf({ id: 'soup' });

const mount = (recipe: RecipeEntity = RECIPE, isPhotoBusy = false) => {
  const removePhoto = jest.fn(async () => null as unknown);
  const recipeDetailStore = createStore(() => ({ removePhoto, isPhotoBusy }));
  const hook = renderHookIn(() => useOwnerStatusPanel(recipe), { recipeDetailStore } as unknown as Partial<ApplicationStores>);
  return { hook, removePhoto };
};

describe('useOwnerStatusPanel', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockPublishing.isBusy = false;
  });

  it('reflects the recipe status and whether it has a cover', () => {
    const { hook } = mount();

    expect(hook.current).toMatchObject({ status: RECIPE.ownerStatus, canPublish: RECIPE.canPublish, hasCover: true, confirm: null, isBusy: false });
  });

  it.each([
    ['publishing is in flight', true, false],
    ['a photo is being removed', false, true],
  ])('is busy while %s', (_name, isPublishing, isPhotoBusy) => {
    mockPublishing.isBusy = isPublishing;

    expect(mount(RECIPE, isPhotoBusy).hook.current.isBusy).toBe(true);
  });

  describe('the question before a change', () => {
    it('asks first, and publishes only once confirmed', () => {
      const { hook } = mount();

      act(() => hook.current.onRequestPublish());
      expect(hook.current.confirm).toBe(PanelConfirm.Publish);
      expect(mockPublishing.publish).not.toHaveBeenCalled();
      act(() => hook.current.onConfirm());

      expect(mockPublishing.publish).toHaveBeenCalledWith('soup');
      expect(mockPublishing.unpublish).not.toHaveBeenCalled();
      expect(hook.current.confirm).toBeNull();
    });

    it('unpublishes only once confirmed', () => {
      const { hook } = mount();

      act(() => hook.current.onRequestUnpublish());
      expect(hook.current.confirm).toBe(PanelConfirm.Unpublish);
      act(() => hook.current.onConfirm());

      expect(mockPublishing.unpublish).toHaveBeenCalledWith('soup');
      expect(mockPublishing.publish).not.toHaveBeenCalled();
    });

    it('changes nothing when the question is cancelled, or when confirm is pressed with none open', () => {
      const { hook } = mount();

      act(() => hook.current.onRequestPublish());
      act(() => hook.current.onCancelConfirm());
      expect(hook.current.confirm).toBeNull();
      act(() => hook.current.onConfirm());

      expect(mockPublishing.publish).not.toHaveBeenCalled();
      expect(mockPublishing.unpublish).not.toHaveBeenCalled();
    });
  });

  describe('removing the cover', () => {
    it('removes it and confirms', async () => {
      const { hook, removePhoto } = mount();

      await act(async () => hook.current.onRemoveCover());

      expect(removePhoto).toHaveBeenCalledWith('soup', RECIPE.media[0]);
      expect(showSuccessToast).toHaveBeenCalledWith(t().publishing.sitePhotoRemoved);
    });

    it('tells the user when it could not be removed, and does not say it was', async () => {
      const failure = new NetworkFailure('offline');
      const { hook, removePhoto } = mount();
      removePhoto.mockResolvedValue(failure);

      await act(async () => hook.current.onRemoveCover());

      expect(showErrorToast).toHaveBeenCalledWith(failure);
      expect(showSuccessToast).not.toHaveBeenCalled();
    });

    it('has nothing to remove on a recipe without a cover', async () => {
      const bare = recipeEntityOf({ id: 'soup', image: '', media: [] } as never);
      const { hook, removePhoto } = mount(bare);

      await act(async () => hook.current.onRemoveCover());

      expect(hook.current.hasCover).toBe(false);
      expect(removePhoto).not.toHaveBeenCalled();
    });
  });

  it('opens the editor for this recipe', () => {
    const { hook } = mount();

    hook.current.onEdit();

    expect(mockRouter.push).toHaveBeenCalledWith(RoutePaths.editRecipe('soup'));
  });
});
