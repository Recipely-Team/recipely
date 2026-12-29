/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@presentation/base/feedback/show-toast', () => ({ showErrorToast: jest.fn(), showSuccessToast: jest.fn(), showWarningToast: jest.fn() }));

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { NetworkFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import { MealSlot } from '@domain/diary/meal-slot';
import type { NewFoodLogEntry } from '@domain/diary/entry/new-food-log-entry';
import { foodLogEntryOf } from '@domain/diary/__fixtures__/food-log-entry-of';
import type { ApplicationStores } from '@application/di/application-stores';
import { toastStore } from '@presentation/base/feedback/toast-store';
import { showErrorToast, showSuccessToast, showWarningToast } from '@presentation/base/feedback/show-toast';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { AddFoodRequestKind } from '@presentation/base/widgets/diary/add-food/request/add-food-request-kind';
import type { AddFoodRequestType } from '@presentation/base/widgets/diary/add-food/request/add-food-request';
import { useAddFoodWrites } from '@presentation/base/hooks/diary/use-add-food-writes';

const offline = new NetworkFailure('offline');
const ENTRY = foodLogEntryOf({ name: 'Menemen', meal: MealSlot.Lunch });
const EDIT: AddFoodRequestType = { kind: AddFoodRequestKind.Edit, entry: ENTRY };
const newEntry = (meal: typeof MealSlot[keyof typeof MealSlot] = MealSlot.Lunch) => ({ meal, name: 'x' }) as unknown as NewFoodLogEntry;

const mount = (request: AddFoodRequestType | null = null, onOpenDiary?: () => void) => {
  const actions = {
    addEntry: jest.fn(async () => ok(undefined) as unknown),
    updateEntry: jest.fn(async () => ok(undefined) as unknown),
    deleteEntry: jest.fn(async () => ok(undefined) as unknown),
  };
  const diaryStore = createStore(() => actions);
  const onClose = jest.fn();
  const hook = renderHookIn(() => useAddFoodWrites(request, onClose, onOpenDiary), { diaryStore } as unknown as Partial<ApplicationStores>);
  return { hook, actions, onClose };
};

describe('useAddFoodWrites', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    toastStore.setState({ toasts: [] });
  });

  describe('add', () => {
    it('closes the sheet and confirms with a link to the diary when there is one', async () => {
      const open = jest.fn();
      const { hook, onClose } = mount(null, open);

      await act(async () => hook.current.add(newEntry()));

      expect(onClose).toHaveBeenCalled();
      expect(showSuccessToast).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ onRetry: open }));
    });

    it('confirms without a link when the sheet was opened from the diary itself', async () => {
      const { hook } = mount();

      await act(async () => hook.current.add(newEntry()));

      expect(showSuccessToast).toHaveBeenCalledWith(expect.any(String), undefined);
    });

    it('keeps the sheet open and shows the failure when the entry could not be saved', async () => {
      const { hook, actions, onClose } = mount();
      actions.addEntry.mockResolvedValue(fail(offline));

      await act(async () => hook.current.add(newEntry()));

      expect(onClose).not.toHaveBeenCalled();
      expect(showErrorToast).toHaveBeenCalledWith(offline);
      expect(hook.current.isSubmitting).toBe(false);
    });
  });

  describe('addMany', () => {
    it('saves each entry in turn, closes and reports the number added', async () => {
      const { hook, actions, onClose } = mount();

      const saved = await act(async () => hook.current.addMany([newEntry(), newEntry()]));

      expect(saved).toEqual([true, true]);
      expect(actions.addEntry).toHaveBeenCalledTimes(2);
      expect(onClose).toHaveBeenCalled();
      expect(showSuccessToast).toHaveBeenCalledWith(expect.stringContaining('2'), undefined);
    });

    it('offers the link to the diary in the confirmation when there is one', async () => {
      const open = jest.fn();
      const { hook } = mount(null, open);

      await act(async () => hook.current.addMany([newEntry()]));

      expect(showSuccessToast).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ onRetry: open }));
    });

    it('keeps the sheet and warns how many went in when only some were saved', async () => {
      const { hook, actions, onClose } = mount();
      actions.addEntry.mockResolvedValueOnce(ok(undefined)).mockResolvedValueOnce(fail(offline));

      const saved = await act(async () => hook.current.addMany([newEntry(), newEntry()]));

      expect(saved).toEqual([true, false]);
      expect(onClose).not.toHaveBeenCalled();
      expect(showWarningToast).toHaveBeenCalledWith(expect.stringContaining('1'));
      expect(showErrorToast).not.toHaveBeenCalled();
    });

    it('shows the failure when none were saved', async () => {
      const { hook, actions } = mount();
      actions.addEntry.mockResolvedValue(fail(offline));

      const saved = await act(async () => hook.current.addMany([newEntry(), newEntry()]));

      expect(saved).toEqual([false, false]);
      expect(showErrorToast).toHaveBeenCalledWith(offline);
      expect(showWarningToast).not.toHaveBeenCalled();
    });

    it('does nothing for an empty meal', async () => {
      const { hook, onClose } = mount();

      expect(await act(async () => hook.current.addMany([]))).toEqual([]);

      expect(onClose).not.toHaveBeenCalled();
      expect(showSuccessToast).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('only closes when nothing changed, and writes nothing', async () => {
      const { hook, actions, onClose } = mount(EDIT);

      await act(async () => hook.current.update(null));

      expect(onClose).toHaveBeenCalled();
      expect(actions.updateEntry).not.toHaveBeenCalled();
    });

    it('saves the change, closes and confirms', async () => {
      const { hook, actions, onClose } = mount(EDIT);

      await act(async () => hook.current.update({ servings: 2 }));

      expect(actions.updateEntry).toHaveBeenCalledWith(ENTRY, { servings: 2 });
      expect(onClose).toHaveBeenCalled();
      expect(showSuccessToast).toHaveBeenCalled();
    });

    it('keeps the sheet open and shows the failure when the change was refused', async () => {
      const { hook, actions, onClose } = mount(EDIT);
      actions.updateEntry.mockResolvedValue(fail(offline));

      await act(async () => hook.current.update({ servings: 2 }));

      expect(onClose).not.toHaveBeenCalled();
      expect(showErrorToast).toHaveBeenCalledWith(offline);
    });

    it('is not an edit when the sheet was opened to add a food', async () => {
      const { hook, actions, onClose } = mount(null);

      await act(async () => hook.current.update({ servings: 2 }));
      await act(async () => hook.current.remove());

      expect(actions.updateEntry).not.toHaveBeenCalled();
      expect(actions.deleteEntry).not.toHaveBeenCalled();
      expect(onClose).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('closes at once, deletes, and offers an undo that adds the same entry back', async () => {
      const { hook, actions, onClose } = mount(EDIT);

      await act(async () => hook.current.remove());
      const [toast] = toastStore.getState().toasts;
      await act(async () => toast?.onAction?.());

      expect(onClose).toHaveBeenCalled();
      expect(actions.deleteEntry).toHaveBeenCalledWith(ENTRY);
      expect(actions.addEntry).toHaveBeenCalledWith(ENTRY.toNew());
    });

    it('offers no undo when the delete was refused', async () => {
      const { hook, actions } = mount(EDIT);
      actions.deleteEntry.mockResolvedValue(fail(offline));

      await act(async () => hook.current.remove());

      expect(showErrorToast).toHaveBeenCalledWith(offline);
      expect(toastStore.getState().toasts).toEqual([]);
    });

    it('tells the user when the undo itself fails', async () => {
      const { hook, actions } = mount(EDIT);
      await act(async () => hook.current.remove());
      actions.addEntry.mockResolvedValue(fail(offline));

      await act(async () => toastStore.getState().toasts[0]?.onAction?.());

      expect(showErrorToast).toHaveBeenCalledWith(offline);
    });
  });
});
