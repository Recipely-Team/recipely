/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockRouter = { push: jest.fn() };
const mockTake = jest.fn();
const mockClear = jest.fn();
let mockIsAndroid = true;
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
jest.mock('@presentation/base/photo-pick/take-lost-photos', () => ({ takeLostPhotos: () => mockTake() }));
jest.mock('@presentation/base/photo-pick/photo-pick-notes', () => ({ PhotoPickNotes: { clear: () => mockClear() } }));
jest.mock('@infrastructure/constants/platform', () => ({
  ...jest.requireActual<object>('@infrastructure/constants/platform'),
  isAndroid: () => mockIsAndroid,
}));

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import type { ApplicationStores } from '@application/di/application-stores';
import { StoreStatus } from '@application/store/store-status';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { toastStore } from '@presentation/base/feedback/toast-store';
import { en } from '@presentation/i18n/locales/en';
import { PhotoPickPurpose } from '@presentation/base/photo-pick/photo-pick-purpose';
import { PickSource } from '@presentation/base/utils/pick-source';
import { recoveredPhotosStore } from '@presentation/base/photo-pick/recovered-photos-store';
import { useLostPhotoRecovery } from '@presentation/navigation/photo-pick/use-lost-photo-recovery';

const RECOVERED = {
  note: { purpose: PhotoPickPurpose.RecipePhoto, source: PickSource.Camera, openedAt: 1, route: '/recipes/r1', subjectId: 'r1', keptUris: [], text: '', meal: null },
  photos: [{ uri: 'file://a.jpg', width: 1, height: 1 }],
};
type Session = { state: { status: string } };

const start = async (status: string) => {
  const authStore = createStore<Session>(() => ({ state: { status } }));
  renderHookIn(() => useLostPhotoRecovery(), { authStore } as unknown as Partial<ApplicationStores>);
  await act(async () => undefined);
  return (next: string) => act(async () => authStore.setState({ state: { status: next } }));
};

beforeEach(() => {
  jest.clearAllMocks();
  mockIsAndroid = true;
  recoveredPhotosStore.getState().clear();
  toastStore.getState().clear();
  mockTake.mockResolvedValue(RECOVERED);
});

describe('useLostPhotoRecovery', () => {
  it('reopens the screen the photo was for, once the session is known', async () => {
    const become = await start(StoreStatus.Loading);
    expect(mockTake).not.toHaveBeenCalled();
    await become(StoreStatus.Authenticated);
    expect(mockRouter.push).toHaveBeenCalledWith('/recipes/r1');
    expect(recoveredPhotosStore.getState().waiting).toBe(RECOVERED);
  });

  it('reopens the screen and says the photo can be picked again when it did not survive', async () => {
    mockTake.mockResolvedValue({ ...RECOVERED, photos: [] });
    await start(StoreStatus.Authenticated);
    expect(mockRouter.push).toHaveBeenCalledWith('/recipes/r1');
    expect(toastStore.getState().toasts).toMatchObject([{ message: en.recipes.photoPickInterrupted }]);
  });

  it('drops the photo when the user signs out while it is being read', async () => {
    let finish: (recovered: typeof RECOVERED) => void = () => undefined;
    mockTake.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    const become = await start(StoreStatus.Authenticated);
    await become(StoreStatus.Unauthenticated);
    await act(async () => finish(RECOVERED));
    expect(recoveredPhotosStore.getState().waiting).toBeNull();
    expect(mockRouter.push).not.toHaveBeenCalled();
  });

  it('goes nowhere on an ordinary start', async () => {
    mockTake.mockResolvedValue(null);
    await start(StoreStatus.Authenticated);
    expect(mockRouter.push).not.toHaveBeenCalled();
  });

  it('drops the photo when nobody is signed in, so the next account never gets it', async () => {
    recoveredPhotosStore.getState().put(RECOVERED);
    await start(StoreStatus.Unauthenticated);
    expect(mockTake).not.toHaveBeenCalled();
    expect(mockClear).toHaveBeenCalled();
    expect(recoveredPhotosStore.getState().waiting).toBeNull();
  });

  it('tells the user when the photo could not be brought back', async () => {
    mockTake.mockRejectedValue(new Error('no space'));
    await start(StoreStatus.Authenticated);
    expect(toastStore.getState().toasts).toHaveLength(1);
    expect(mockRouter.push).not.toHaveBeenCalled();
  });

  it('does nothing on other platforms', async () => {
    mockIsAndroid = false;
    await start(StoreStatus.Authenticated);
    expect(mockTake).not.toHaveBeenCalled();
  });
});
