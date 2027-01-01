/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockCameraPerm = jest.fn();
const mockLibraryPerm = jest.fn();
const mockLaunchCamera = jest.fn();
const mockLaunchLibrary = jest.fn();
const mockAsk = jest.fn();
jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: (...a: unknown[]) => mockCameraPerm(...a),
  requestMediaLibraryPermissionsAsync: (...a: unknown[]) => mockLibraryPerm(...a),
  launchCameraAsync: (...a: unknown[]) => mockLaunchCamera(...a),
  launchImageLibraryAsync: (...a: unknown[]) => mockLaunchLibrary(...a),
}));
jest.mock('@presentation/base/utils/ask-pick-source', () => ({ askPickSource: (...a: unknown[]) => mockAsk(...a) }));
jest.mock('@presentation/base/feedback/show-toast', () => ({ showSuccessToast: jest.fn() }));

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { ErrorMessageKey, NetworkFailure, ValidationFailure } from '@core/failure';
import type { ApplicationStores } from '@application/di/application-stores';
import type { MediaItem } from '@domain/recipes/media/media-item';
import { bringPhotoBack } from '@presentation/base/photo-pick/__fixtures__/bring-photo-back';
import { PhotoPickPurpose } from '@presentation/base/photo-pick/photo-pick-purpose';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { showSuccessToast } from '@presentation/base/feedback/show-toast';
import { PickSource } from '@presentation/base/utils/pick-source';
import { en } from '@presentation/i18n/locales/en';
import { useRecipePhotoUpload } from '@presentation/app/recipes/[recipeId]/hooks/photos/use-recipe-photo-upload';

const item = { type: 'image', url: 'https://cdn.example.com/a.webp' } as unknown as MediaItem;

const setup = (overrides: { addPhoto?: jest.Mock; removePhoto?: jest.Mock; isPhotoBusy?: boolean } = {}) => {
  const addPhoto = overrides.addPhoto ?? jest.fn(async () => null);
  const removePhoto = overrides.removePhoto ?? jest.fn(async () => null);
  const recipeDetailStore = createStore(() => ({ addPhoto, removePhoto, isPhotoBusy: overrides.isPhotoBusy ?? false }));
  const hook = renderHookIn(() => useRecipePhotoUpload('r1'), { recipeDetailStore } as unknown as Partial<ApplicationStores>);
  return { hook, addPhoto, removePhoto };
};

describe('a recipe photo taken before Android closed the app', () => {
  it('is added to the recipe it was taken for', async () => {
    bringPhotoBack({ purpose: PhotoPickPurpose.RecipePhoto, subjectId: 'r1' });
    const { addPhoto } = setup();
    await act(async () => undefined);
    expect(addPhoto).toHaveBeenCalledWith('r1', 'file:///back.jpg', expect.any(String), 'image/jpeg');
  });

  it('is never added to another recipe', async () => {
    bringPhotoBack({ purpose: PhotoPickPurpose.RecipePhoto, subjectId: 'r2' });
    const { addPhoto } = setup();
    await act(async () => undefined);
    expect(addPhoto).not.toHaveBeenCalled();
  });
});

describe('useRecipePhotoUpload', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockCameraPerm.mockResolvedValue({ granted: true });
    mockLibraryPerm.mockResolvedValue({ granted: true });
  });

  it('adds a library photo, naming it for upload, and says it was added', async () => {
    mockAsk.mockResolvedValue(PickSource.Library);
    mockLaunchLibrary.mockResolvedValue({ canceled: false, assets: [{ uri: 'file:///x/dish.PNG' }] });
    const { hook, addPhoto } = setup();
    await act(async () => hook.current.pickAndAdd());
    expect(addPhoto).toHaveBeenCalledWith('r1', 'file:///x/dish.PNG', expect.stringMatching(/^recipe-\d+\.png$/), 'image/png');
    expect(showSuccessToast).toHaveBeenCalledWith(en.recipes.photoAdded);
    expect(hook.current.error).toBeNull();
  });

  it('takes a camera photo through the camera permission', async () => {
    mockAsk.mockResolvedValue(PickSource.Camera);
    mockLaunchCamera.mockResolvedValue({ canceled: false, assets: [{ uri: 'file:///x/a.jpg' }] });
    const { hook, addPhoto } = setup();
    await act(async () => hook.current.pickAndAdd());
    expect(mockCameraPerm).toHaveBeenCalled();
    expect(mockLibraryPerm).not.toHaveBeenCalled();
    expect(addPhoto).toHaveBeenCalledTimes(1);
  });

  it('does nothing when the source question is dismissed', async () => {
    mockAsk.mockResolvedValue(null);
    const { hook, addPhoto } = setup();
    await act(async () => hook.current.pickAndAdd());
    expect(addPhoto).not.toHaveBeenCalled();
  });

  it('says so in a dialog when the permission is refused, and opens no picker', async () => {
    mockAsk.mockResolvedValue(PickSource.Camera);
    mockCameraPerm.mockResolvedValue({ granted: false });
    const { hook } = setup();
    await act(async () => hook.current.pickAndAdd());
    expect(hook.current.error).toBe(en.recipes.photoPermissionDenied);
    expect(mockLaunchCamera).not.toHaveBeenCalled();
    act(() => hook.current.onDismissError());
    expect(hook.current.error).toBeNull();
  });

  it.each([
    ['cancelled', { canceled: true, assets: [] }],
    ['empty', { canceled: false, assets: [] }],
  ])('adds nothing when the picker comes back %s', async (_name, result) => {
    mockAsk.mockResolvedValue(PickSource.Library);
    mockLaunchLibrary.mockResolvedValue(result);
    const { hook, addPhoto } = setup();
    await act(async () => hook.current.pickAndAdd());
    expect(addPhoto).not.toHaveBeenCalled();
    expect(showSuccessToast).not.toHaveBeenCalled();
  });

  it('shows the catalogue sentence when the server refused the photo', async () => {
    mockAsk.mockResolvedValue(PickSource.Library);
    mockLaunchLibrary.mockResolvedValue({ canceled: false, assets: [{ uri: 'file:///a.jpg' }] });
    const failure = new ValidationFailure('refused', undefined, ErrorMessageKey.invalidMediaType);
    const { hook } = setup({ addPhoto: jest.fn(async () => failure) });
    await act(async () => hook.current.pickAndAdd());
    expect(hook.current.error).not.toBeNull();
    expect(hook.current.error).not.toBe(en.recipes.photoAddFailed);
    expect(showSuccessToast).not.toHaveBeenCalled();
  });

  it('falls back to the generic line when the failure carries no catalogue key', async () => {
    mockAsk.mockResolvedValue(PickSource.Library);
    mockLaunchLibrary.mockResolvedValue({ canceled: false, assets: [{ uri: 'file:///a.jpg' }] });
    const { hook } = setup({ addPhoto: jest.fn(async () => new NetworkFailure()) });
    await act(async () => hook.current.pickAndAdd());
    expect(hook.current.error).toBe(en.recipes.photoAddFailed);
  });

  it('ignores add and remove while another photo request is running', async () => {
    const { hook, addPhoto, removePhoto } = setup({ isPhotoBusy: true });
    expect(hook.current.isBusy).toBe(true);
    await act(async () => hook.current.pickAndAdd());
    await act(async () => hook.current.remove(item));
    expect(mockAsk).not.toHaveBeenCalled();
    expect(addPhoto).not.toHaveBeenCalled();
    expect(removePhoto).not.toHaveBeenCalled();
  });

  it('removes a photo and says so', async () => {
    const { hook, removePhoto } = setup();
    await act(async () => hook.current.remove(item));
    expect(removePhoto).toHaveBeenCalledWith('r1', item);
    expect(showSuccessToast).toHaveBeenCalledWith(en.recipes.photoRemoved);
  });

  it('shows the generic line when removing fails without a catalogue key', async () => {
    const { hook } = setup({ removePhoto: jest.fn(async () => new NetworkFailure()) });
    await act(async () => hook.current.remove(item));
    expect(hook.current.error).toBe(en.recipes.photoRemoveFailed);
    expect(showSuccessToast).not.toHaveBeenCalled();
  });

  it('shows the catalogue sentence when removing is refused with a key', async () => {
    const failure = new ValidationFailure('refused', undefined, ErrorMessageKey.invalidMediaType);
    const { hook } = setup({ removePhoto: jest.fn(async () => failure) });
    await act(async () => hook.current.remove(item));
    expect(hook.current.error).not.toBe(en.recipes.photoRemoveFailed);
    expect(hook.current.error).not.toBeNull();
  });
});
