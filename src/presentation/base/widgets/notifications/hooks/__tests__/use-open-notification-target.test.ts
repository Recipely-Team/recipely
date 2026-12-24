/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));

import { CreatorPlatform } from '@domain/creators/creator-platform';
import { NotificationTargetKind } from '@domain/notifications/notification-target-kind';
import { RoutePaths } from '@presentation/base/constants';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useOpenNotificationTarget } from '@presentation/base/widgets/notifications/hooks/use-open-notification-target';

const open = (...args: Parameters<ReturnType<typeof useOpenNotificationTarget>>): void => {
  renderHookIn(() => useOpenNotificationTarget()).current(...args);
};

describe('useOpenNotificationTarget', () => {
  beforeEach(() => mockPush.mockClear());

  it('opens an import draft in the editor, the way My Recipes resumes one', () => {
    open({ kind: NotificationTargetKind.Draft, draftId: 'd-7' });

    expect(mockPush).toHaveBeenCalledWith({ pathname: RoutePaths.createRecipe, params: { draftId: 'd-7' } });
  });

  it('opens Edit Profile at the creator account for a creator-claim decision', () => {
    open({ kind: NotificationTargetKind.CreatorAccount, platform: CreatorPlatform.TikTok });

    expect(mockPush).toHaveBeenCalledWith(RoutePaths.editProfileCreatorAccount);
  });

  it('opens the recipe page for a recipe target, with an awkward id encoded', () => {
    open({ kind: NotificationTargetKind.Recipe, recipeId: 'a b/c' });

    expect(mockPush).toHaveBeenCalledWith('/recipes/a%20b%2Fc');
  });

  it('opens the recipe scrolled to the comment for a comment target', () => {
    open({ kind: NotificationTargetKind.Comment, recipeId: 'r-1', commentId: 'c-2' });

    expect(mockPush).toHaveBeenCalledWith('/recipes/r-1?commentId=c-2');
  });
});
