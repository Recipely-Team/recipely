/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }), usePathname: () => '/recipes/recipe-1' }));
jest.mock('@presentation/base/utils/ask-pick-source', () => ({ askPickSource: jest.fn(async () => 'library') }));
const mockLaunch = jest.fn(async () => ({ canceled: false, assets: [{ uri: 'file:///dish.jpg' }] }));
const mockPermission = jest.fn(async () => ({ granted: true }));
jest.mock('expo-image-picker', () => ({
  requestMediaLibraryPermissionsAsync: () => mockPermission(),
  launchImageLibraryAsync: () => mockLaunch(),
}));
const mockSuccessToast = jest.fn();
const mockWarningToast = jest.fn();
jest.mock('@presentation/base/feedback/show-toast', () => ({
  showSuccessToast: (message: string) => mockSuccessToast(message),
  showWarningToast: (message: string) => mockWarningToast(message),
}));

import { act, type ReactTestInstance } from 'react-test-renderer';
import { ErrorMessageKey, NetworkFailure, ValidationFailure } from '@core/failure';
import { fail } from '@core/result/result-helpers';
import { AssistantAction } from '@domain/assistant/actions/assistant-action-type';
import { AssistantActionError } from '@domain/assistant/actions/assistant-action-error';
import type { CookedPhotoEntity } from '@domain/cooked-photos/cooked-photo-entity';
import { Email } from '@domain/common/email';
import { UserEntity } from '@domain/auth/user-entity';
import { AssistantActionRegistry } from '@application/assistant/actions/assistant-action-registry';
import { cookedPhotoOf } from '@domain/cooked-photos/__fixtures__/cooked-photo-of';
import { fakeCookedPhotoRepository } from '@application/__fixtures__/fake-cooked-photo-repository';
import { recipeEntityOf } from '@application/__fixtures__/recipe-entity-of';
import { authStoreOf } from '@presentation/base/test-support/auth-store-of';
import { blocksStoreOf } from '@application/__fixtures__/blocks-store-of';
import { fakeBlockRepository } from '@application/__fixtures__/fake-block-repository';
import { withName } from '@presentation/base/utils/with-name';
import { cookedPhotosStoreOf } from '@application/__fixtures__/cooked-photos-store-of';
import { renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { CookedPhotosSection } from '@presentation/app/recipes/[recipeId]/body/cooked-photos/cooked-photos-section';
import { t } from '@presentation/i18n';

const copy = t().cookedPhotos;

interface Scene {
  photos?: CookedPhotoEntity[];
  userId?: string | null;
  isRecipeOwner?: boolean;
  isPublished?: boolean;
}

const emailOf = () => {
  const email = Email.create('cook@example.test');
  if (!email.ok) throw new Error(email.failure.message);
  return email.value;
};

const userOf = (id: string): UserEntity => {
  const user = UserEntity.create({ id, email: emailOf(), displayName: 'Cook' });
  if (!user.ok) throw new Error(user.failure.message);
  return user.value;
};

const open = async ({ photos = [], userId = 'me', isRecipeOwner = false, isPublished = true }: Scene = {}) => {
  const repo = fakeCookedPhotoRepository(photos);
  const registry = new AssistantActionRegistry();
  const blocks = fakeBlockRepository();
  const cookedPhotosStore = cookedPhotosStoreOf(repo);
  const { root } = renderComponent(
    <CookedPhotosSection recipe={recipeEntityOf({ isPublished, moderationStatus: 'approved' })} isRecipeOwner={isRecipeOwner} isGrid={false} />,
    {
      cookedPhotosStore,
      blocksStore: blocksStoreOf(blocks, (userId) => cookedPhotosStore.getState().removeCook(userId)),
      authStore: authStoreOf(userId === null ? null : userOf(userId)),
      assistantActionRegistry: registry,
    },
  );
  await act(async () => undefined);
  return { root, repo, registry, blocks };
};

const buttonsNamed = (root: ReactTestInstance, label: string): ReactTestInstance[] =>
  root.findAll(
    (node) =>
      typeof node.props['onPress'] === 'function' &&
      (node.props['accessibilityRole'] === 'button' || node.props['accessibilityRole'] === 'radio') &&
      (node.props['accessibilityLabel'] === label || textContent(node).includes(label)),
  );

const press = async (root: ReactTestInstance, label: string): Promise<void> => {
  const button = buttonsNamed(root, label).at(-1);
  if (button === undefined) throw new Error(`no "${label}" button`);
  expect(button.props['disabled']).not.toBe(true);
  await act(async () => (button.props['onPress'] as () => void)());
};

describe('CookedPhotosSection', () => {
  beforeEach(() => jest.clearAllMocks());

  it('draws nothing on a recipe nobody else can open', async () => {
    const { root, repo } = await open({ isPublished: false });
    expect(textContent(root)).toEqual([]);
    expect(repo.listByRecipe).not.toHaveBeenCalled();
  });

  it('invites the first cook when there are no photos', async () => {
    const { root } = await open();
    expect(textContent(root)).toContain(copy.emptyTitle);
  });

  it('shares a picked photo and shows it first', async () => {
    const { root, repo } = await open({ photos: [cookedPhotoOf()] });
    await press(root, copy.add);
    expect(textContent(root)).toContain(copy.note);

    await press(root, copy.share);
    expect(repo.add).toHaveBeenCalledWith('recipe-1', expect.objectContaining({ uri: 'file:///dish.jpg', mimeType: 'image/jpeg' }));
    expect(textContent(root)).not.toContain(copy.note);
    expect(textContent(root)).toContain('2');
  });

  it('a refused photo says why and can only be changed; an unchecked one can be tried again', async () => {
    const { root, repo } = await open();
    const refused = new ValidationFailure('no', undefined, ErrorMessageKey.photoRejected);
    repo.add.mockResolvedValueOnce(fail(refused));
    await press(root, copy.addPhoto);
    await press(root, copy.share);
    expect(textContent(root)).toContain(t().errors.photoRejected.body);
    expect(buttonsNamed(root, copy.share)).toEqual([]);

    repo.add.mockResolvedValueOnce(fail(new NetworkFailure('offline')));
    await press(root, copy.chooseAnother);
    await press(root, copy.share);
    expect(textContent(root)).toContain(t().errors.network.body);
    await press(root, copy.share);
    expect(repo.add).toHaveBeenCalledTimes(3);
  });

  it('says so when photo access is off', async () => {
    mockPermission.mockResolvedValueOnce({ granted: false });
    const { root } = await open();
    await press(root, copy.addPhoto);
    expect(mockWarningToast).toHaveBeenCalledWith(t().recipes.photoPermissionDenied);
    expect(mockLaunch).not.toHaveBeenCalled();
  });

  it('asks a guest to sign in before adding or reporting', async () => {
    const { root, repo } = await open({ photos: [cookedPhotoOf()], userId: null });
    await press(root, copy.add);
    expect(textContent(root)).toContain(copy.signInToAdd);

    await press(root, 'Photo by Elif K.');
    await press(root, copy.report);
    expect(textContent(root)).toContain(copy.signInToReport);
    expect(repo.report).not.toHaveBeenCalled();
  });

  it('lets the cook delete their own photo after a confirmation', async () => {
    const { root, repo } = await open({ photos: [cookedPhotoOf({ cookId: 'me' })] });
    await press(root, 'Photo by You');
    await press(root, copy.delete);
    expect(repo.remove).not.toHaveBeenCalled();
    expect(textContent(root)).toContain(copy.deleteTitle);

    await press(root, copy.delete);
    expect(repo.remove).toHaveBeenCalledWith('recipe-1', 'p1');
    expect(textContent(root)).toContain(copy.emptyTitle);
  });

  it('lets the recipe’s creator remove someone else’s photo, and keeps the sheet open when that fails', async () => {
    const { root, repo } = await open({ photos: [cookedPhotoOf()], isRecipeOwner: true });
    repo.remove.mockResolvedValueOnce(fail(new NetworkFailure('offline')));
    await press(root, 'Photo by Elif K.');
    await press(root, copy.remove);
    await press(root, copy.remove);
    expect(textContent(root)).toContain(t().errors.network.body);
    await press(root, copy.remove);
    expect(textContent(root)).toContain(copy.emptyTitle);
  });

  it('reports a photo only once a reason is picked, then hides it', async () => {
    const { root, repo } = await open({ photos: [cookedPhotoOf()] });
    await press(root, 'Photo by Elif K.');
    await press(root, copy.report);
    expect(buttonsNamed(root, copy.sendReport).at(-1)?.props['disabled']).toBe(true);

    await press(root, copy.reasonStolenPhoto);
    await press(root, copy.sendReport);
    expect(repo.report).toHaveBeenCalledWith('recipe-1', 'p1', 'stolen_photo');
    expect(mockSuccessToast).toHaveBeenCalledWith(copy.reported);
    expect(textContent(root)).toContain(copy.emptyTitle);
  });

  it('blocks the cook from the report sheet and closes the photo', async () => {
    const { root, blocks } = await open({ photos: [cookedPhotoOf()] });
    await press(root, 'Photo by Elif K.');
    await press(root, copy.report);
    await press(root, withName(t().blocks.block, 'Elif K.'));
    await press(root, t().blocks.confirm);
    expect(blocks.block).toHaveBeenCalledWith('cook-1');
    expect(textContent(root)).toContain(copy.emptyTitle);
    expect(mockSuccessToast).toHaveBeenCalledWith(withName(t().blocks.blocked, 'Elif K.'));
  });

  it('offers a retry when the photos did not load', async () => {
    const repo = fakeCookedPhotoRepository();
    repo.listByRecipe.mockResolvedValueOnce(fail(new NetworkFailure('offline')));
    const { root } = renderComponent(
      <CookedPhotosSection recipe={recipeEntityOf({ isPublished: true, moderationStatus: 'approved' })} isRecipeOwner={false} isGrid />,
      { cookedPhotosStore: cookedPhotosStoreOf(repo) },
    );
    await act(async () => undefined);
    await press(root, t().errors.retry);
    expect(textContent(root)).toContain(copy.emptyTitle);
  });

  it('answers the assistant by opening the picked photo, and tells a guest to sign in', async () => {
    const { root, registry } = await open();
    await act(async () => {
      await expect(registry.run(AssistantAction.AddCookedPhoto)).resolves.toMatchObject({ ok: true, awaiting: true });
    });
    expect(textContent(root)).toContain(copy.note);

    const guest = await open({ userId: null });
    await act(async () => {
      await expect(guest.registry.run(AssistantAction.AddCookedPhoto)).resolves.toMatchObject({ ok: false, error: AssistantActionError.SignedOut });
    });
  });
});
