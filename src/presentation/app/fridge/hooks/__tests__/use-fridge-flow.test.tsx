/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockPick = jest.fn();
jest.mock('@presentation/app/fridge/hooks/use-fridge-photo-pick', () => ({ useFridgePhotoPick: () => mockPick }));
jest.mock('@presentation/base/feedback/show-toast', () => ({ showErrorToast: jest.fn() }));

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { fail, type Failure, ok, type Result } from '@shared-kernel/core';
import { ErrorMessageKey, NetworkFailure, RateLimitFailure } from '@core/failure';
import type { ApplicationStores } from '@application/di/application-stores';
import { FridgeConfidence } from '@domain/fridge/scan/fridge-confidence';
import type { FridgeIngredient } from '@domain/fridge/scan/fridge-ingredient';
import type { FridgeIdea } from '@domain/fridge/ideas/fridge-idea';
import { bringPhotoBack } from '@presentation/base/photo-pick/__fixtures__/bring-photo-back';
import { PhotoPickPurpose } from '@presentation/base/photo-pick/photo-pick-purpose';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { showErrorToast } from '@presentation/base/feedback/show-toast';
import { toastStore } from '@presentation/base/feedback/toast-store';
import { PickSource } from '@presentation/base/utils/pick-source';
import { useFridgeFlow } from '@presentation/app/fridge/hooks/use-fridge-flow';
import { FridgeStep } from '@presentation/app/fridge/model/flow/fridge-step';
import { IdeasLoad } from '@presentation/app/fridge/model/ideas/ideas-load';

const photo = { uri: 'file:///p.jpg', fileName: 'p.jpg', mimeType: 'image/jpeg' };
const idea = (title: string): FridgeIdea => ({ title, summary: 's', totalMinutes: 20, uses: [], missing: [] }) as unknown as FridgeIdea;
const eggs: FridgeIngredient[] = [{ name: 'eggs', confidence: FridgeConfidence.High }];

interface Deferred<T> {
  promise: Promise<T>;
  resolve: (value: T) => void;
}
const deferred = <T,>(): Deferred<T> => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
};

const setup = (scan: jest.Mock = jest.fn(async () => ok(eggs)), suggestIdeas: jest.Mock = jest.fn(async () => ok([idea('Menemen')]))) => {
  const fridgeStore = createStore(() => ({ scan, suggestIdeas }));
  const hook = renderHookIn(() => useFridgeFlow(), { fridgeStore } as unknown as Partial<ApplicationStores>);
  return { hook, scan, suggestIdeas };
};

const scanToIngredients = async (hook: ReturnType<typeof setup>['hook']) => {
  mockPick.mockResolvedValueOnce([photo]);
  await act(async () => hook.current.addPhotos(PickSource.Camera));
  await act(async () => hook.current.findIngredients());
};

describe('fridge photos taken before Android closed the app', () => {
  it('are all there again, with the note', async () => {
    bringPhotoBack({ purpose: PhotoPickPurpose.Fridge, keptUris: ['file:///1.jpg'], text: 'old milk' });
    const { hook } = setup();
    await act(async () => undefined);
    expect(hook.current.state.photos.map((p) => p.uri)).toEqual(['file:///1.jpg', 'file:///back.jpg']);
    expect(hook.current.state.note).toBe('old milk');
  });
});

describe('useFridgeFlow', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    toastStore.getState().clear();
  });

  it('adds picked photos and tells the picker what it already holds', async () => {
    const { hook } = setup();
    mockPick.mockResolvedValueOnce([photo]);
    await act(async () => hook.current.addPhotos(PickSource.Library));
    expect(mockPick).toHaveBeenCalledWith(PickSource.Library, expect.objectContaining({ photos: [] }));
    expect(hook.current.state.photos).toHaveLength(1);
    mockPick.mockResolvedValueOnce([]);
    await act(async () => hook.current.addPhotos(PickSource.Library));
    expect(mockPick).toHaveBeenLastCalledWith(PickSource.Library, expect.objectContaining({ photos: [photo] }));
    expect(hook.current.state.photos).toHaveLength(1);
  });

  it('does not scan with no photos', async () => {
    const { hook, scan } = setup();
    await act(async () => hook.current.findIngredients());
    expect(scan).not.toHaveBeenCalled();
    expect(hook.current.state.view.step).toBe(FridgeStep.Capture);
  });

  it('turns a scan into chips on the ingredients step', async () => {
    const { hook, scan } = setup();
    await scanToIngredients(hook);
    expect(scan).toHaveBeenCalledTimes(1);
    expect(hook.current.state.view.step).toBe(FridgeStep.Ingredients);
    expect(hook.current.state.chips.map((c) => c.name)).toEqual(['eggs']);
  });

  it('sends the note typed under the photos with the scan', async () => {
    const { hook, scan } = setup();
    mockPick.mockResolvedValueOnce([photo]);
    await act(async () => hook.current.addPhotos(PickSource.Camera));
    act(() => hook.current.changeNote('  süt ve yumurta  '));
    await act(async () => hook.current.findIngredients());
    expect(scan.mock.calls[0]?.[0].note).toContain('süt ve yumurta');
  });

  it('keeps the photos and shows a failure when the scan fails', async () => {
    const { hook } = setup(jest.fn(async () => fail(new NetworkFailure())));
    await scanToIngredients(hook);
    expect(hook.current.state.view.step).toBe(FridgeStep.Capture);
    expect(hook.current.state.photos).toHaveLength(1);
  });

  it('opens the limit step when the daily quota is spent', async () => {
    const quota = new RateLimitFailure('quota', undefined, ErrorMessageKey.fridgeQuotaExceeded);
    const { hook } = setup(jest.fn(async () => fail(quota)));
    await scanToIngredients(hook);
    expect(hook.current.state.view.step).toBe(FridgeStep.Limit);
  });

  it('ignores a scan answer that lands after Cancel', async () => {
    const pending = deferred<Result<readonly FridgeIngredient[], Failure>>();
    const { hook } = setup(jest.fn(() => pending.promise));
    mockPick.mockResolvedValueOnce([photo]);
    await act(async () => hook.current.addPhotos(PickSource.Camera));
    let scanning!: Promise<void>;
    act(() => {
      scanning = hook.current.findIngredients();
    });
    expect(hook.current.state.view.step).toBe(FridgeStep.Analysing);
    act(() => hook.current.cancelScan());
    await act(async () => {
      pending.resolve(ok(eggs));
      await scanning;
    });
    expect(hook.current.state.view.step).toBe(FridgeStep.Capture);
    expect(hook.current.state.chips).toEqual([]);
  });

  it('removes a photo, retakes and types instead', async () => {
    const { hook } = setup();
    mockPick.mockResolvedValueOnce([photo, { ...photo, uri: 'file:///q.jpg' }]);
    await act(async () => hook.current.addPhotos(PickSource.Library));
    act(() => hook.current.removePhoto(0));
    expect(hook.current.state.photos.map((p) => p.uri)).toEqual(['file:///q.jpg']);
    act(() => hook.current.retake());
    expect(hook.current.state.photos).toEqual([]);
    act(() => hook.current.typeInstead());
    expect(hook.current.state.view.step).toBe(FridgeStep.Ingredients);
  });

  it('does not add the same ingredient twice, whatever the case', async () => {
    const { hook } = setup();
    await scanToIngredients(hook);
    act(() => hook.current.addChip('Eggs'));
    act(() => hook.current.addChip('süt'));
    expect(hook.current.state.chips.map((c) => c.name)).toEqual(['eggs', 'süt']);
  });

  it('puts a removed chip back where it was when the toast Undo is tapped', async () => {
    const { hook } = setup();
    await scanToIngredients(hook);
    act(() => hook.current.addChip('milk'));
    const first = hook.current.state.chips[0]!;
    act(() => hook.current.removeChip(first));
    expect(hook.current.state.chips.map((c) => c.name)).toEqual(['milk']);
    const toast = toastStore.getState().toasts[0];
    act(() => toast?.onAction?.());
    expect(hook.current.state.chips.map((c) => c.name)).toEqual(['eggs', 'milk']);
  });

  it('does nothing when showing ideas with no ingredients', () => {
    const { hook, suggestIdeas } = setup();
    act(() => hook.current.showIdeas());
    expect(suggestIdeas).not.toHaveBeenCalled();
  });

  it('shows ideas for the chips and the chosen filters', async () => {
    const { hook, suggestIdeas } = setup();
    await scanToIngredients(hook);
    act(() => hook.current.changeFilters({ maxMinutes: 30 as never }));
    await act(async () => hook.current.showIdeas());
    const view = hook.current.state.view;
    expect(view.step).toBe(FridgeStep.Ideas);
    expect(suggestIdeas.mock.calls[0]?.[0]).toMatchObject({ ingredients: ['eggs'], maxMinutes: 30, exclude: [] });
    if (view.step === FridgeStep.Ideas) {
      expect(view.ideas.map((i) => i.title)).toEqual(['Menemen']);
      expect(view.load).toBe(IdeasLoad.Idle);
    }
  });

  it('asks for more ideas excluding every title already shown, and stops when nothing new comes', async () => {
    const suggest = jest.fn().mockResolvedValueOnce(ok([idea('Menemen')])).mockResolvedValueOnce(ok([idea('Menemen')]));
    const { hook } = setup(undefined, suggest);
    await scanToIngredients(hook);
    await act(async () => hook.current.showIdeas());
    await act(async () => hook.current.showMore());
    expect(suggest.mock.calls[1]?.[0].exclude).toEqual(['Menemen']);
    const view = hook.current.state.view;
    expect(view.step === FridgeStep.Ideas && view.load).toBe(IdeasLoad.Exhausted);
    await act(async () => hook.current.showMore());
    expect(suggest).toHaveBeenCalledTimes(2);
  });

  it('ignores show more when not on the ideas step', async () => {
    const { hook, suggestIdeas } = setup();
    await act(async () => hook.current.showMore());
    expect(suggestIdeas).not.toHaveBeenCalled();
  });

  it('toasts a failed further page and keeps the ideas shown', async () => {
    const failure = new NetworkFailure();
    const suggest = jest.fn().mockResolvedValueOnce(ok([idea('Menemen')])).mockResolvedValueOnce(fail(failure));
    const { hook } = setup(undefined, suggest);
    await scanToIngredients(hook);
    await act(async () => hook.current.showIdeas());
    await act(async () => hook.current.showMore());
    expect(showErrorToast).toHaveBeenCalledWith(failure);
    const view = hook.current.state.view;
    expect(view.step === FridgeStep.Ideas && view.ideas).toHaveLength(1);
    expect(view.step === FridgeStep.Ideas && view.load).toBe(IdeasLoad.Idle);
  });

  it('returns to the ingredients with a banner, not a toast, when the first page fails', async () => {
    const suggest = jest.fn().mockResolvedValue(fail(new NetworkFailure()));
    const { hook } = setup(undefined, suggest);
    await scanToIngredients(hook);
    await act(async () => hook.current.showIdeas());
    expect(showErrorToast).not.toHaveBeenCalled();
    expect(hook.current.state.view.step).toBe(FridgeStep.Ingredients);
  });

  it('clears the filters but keeps the servings, then asks again', async () => {
    const { hook, suggestIdeas } = setup();
    await scanToIngredients(hook);
    act(() => hook.current.changeFilters({ maxMinutes: 15 as never, servings: 5 }));
    await act(async () => hook.current.clearFiltersAndRetry());
    expect(suggestIdeas.mock.calls[0]?.[0]).toMatchObject({ maxMinutes: null, diet: 'none', servings: 5 });
  });

  it('marks an idea added and goes back a step', async () => {
    const { hook } = setup();
    await scanToIngredients(hook);
    await act(async () => hook.current.showIdeas());
    act(() => hook.current.markAdded('Menemen'));
    const view = hook.current.state.view;
    expect(view.step === FridgeStep.Ideas && view.added).toEqual(['Menemen']);
    act(() => hook.current.back());
    expect(hook.current.state.view.step).toBe(FridgeStep.Ingredients);
  });

  it('drops an ideas answer that lands after going back', async () => {
    const pending = deferred<Result<readonly FridgeIdea[], Failure>>();
    const { hook } = setup(undefined, jest.fn(() => pending.promise));
    await scanToIngredients(hook);
    act(() => hook.current.showIdeas());
    act(() => hook.current.back());
    await act(async () => pending.resolve(ok([idea('Late')])));
    expect(hook.current.state.view.step).toBe(FridgeStep.Ingredients);
  });
});
