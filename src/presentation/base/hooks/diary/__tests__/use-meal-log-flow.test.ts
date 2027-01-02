/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockPick = jest.fn();
jest.mock('@presentation/base/hooks/diary/use-meal-photo-pick', () => ({ useMealPhotoPick: () => mockPick }));

import { act } from 'react-test-renderer';
import { ok } from '@shared-kernel/core';
import { MealSlot } from '@domain/diary/meal-slot';
import type { MealCandidate } from '@domain/diary/meal/meal-candidate';
import { MealParseInputKind } from '@domain/diary/meal/meal-parse-input-kind';
import { MealParseNote } from '@domain/diary/meal/meal-parse-note';
import { mealCandidateOf } from '@domain/diary/__fixtures__/meal-candidate-of';
import type { ApplicationStores } from '@application/di/application-stores';
import { bringPhotoBack } from '@presentation/base/photo-pick/__fixtures__/bring-photo-back';
import { PhotoPickPurpose } from '@presentation/base/photo-pick/photo-pick-purpose';
import { recoveredPhotosStore } from '@presentation/base/photo-pick/recovered-photos-store';
import type { PickedPhoto } from '@presentation/base/photo-pick/picked-photo';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useMealLog } from '@presentation/base/hooks/diary/use-meal-log';
import { MealLogPhase } from '@presentation/base/widgets/diary/add-food/meal/state/meal-log-phase';

interface Pending {
  resolve: (value: unknown) => void;
}

const setup = (initialText: string | null = null) => {
  const pending: Pending[] = [];
  const parseMeal = {
    execute: jest.fn(
      () =>
        new Promise((resolve) => {
          pending.push({ resolve });
        }),
    ),
  };
  const onLog = jest.fn(async (candidates: readonly MealCandidate[]) => candidates.map(() => true));
  const args = { initialText };
  const hook = renderHookIn(() => useMealLog({ date: '2027-01-01', meal: MealSlot.Lunch, initialPhoto: null, initialText: args.initialText, onLog }), { parseMeal } as unknown as Partial<ApplicationStores>);
  const answer = (index: number, labels: string[]) =>
    act(async () => {
      pending[index]?.resolve(ok({ items: labels.map((label) => mealCandidateOf({ label })), note: MealParseNote.SomeEstimated }));
    });
  return { hook, parseMeal, onLog, args, answer, pending };
};

describe('a meal photo taken before Android closed the app', () => {
  const reopened = (photos: readonly PickedPhoto[]) => {
    bringPhotoBack({ purpose: PhotoPickPurpose.MealLog, text: 'half a plate' }, photos);
    const initialPhoto = recoveredPhotosStore.getState().take(PhotoPickPurpose.MealLog, null);
    const parseMeal = { execute: jest.fn(() => new Promise(() => undefined)) };
    const hook = renderHookIn(() => useMealLog({ date: '2027-01-01', meal: MealSlot.Lunch, initialText: null, initialPhoto, onLog: jest.fn() }), {
      parseMeal,
    } as unknown as Partial<ApplicationStores>);
    return { hook, parseMeal };
  };

  it('is read at once, with the text that was typed beside it', async () => {
    const { hook, parseMeal } = reopened([{ uri: 'file:///meal.jpg', width: 4, height: 3 }]);
    await act(async () => undefined);
    expect(hook.current.state.phase).toBe(MealLogPhase.Parsing);
    expect(parseMeal.execute).toHaveBeenCalledWith(expect.objectContaining({ kind: MealParseInputKind.Photo, note: 'half a plate' }));
  });

  it('leaves the form open with that text when the photo did not survive', async () => {
    const { hook, parseMeal } = reopened([]);
    await act(async () => undefined);
    expect(hook.current.state.phase).toBe(MealLogPhase.Compose);
    expect(hook.current.text).toBe('half a plate');
    expect(parseMeal.execute).not.toHaveBeenCalled();
  });
});

describe('useMealLog flow', () => {
  beforeEach(() => mockPick.mockReset());

  it('drops a parse answer that arrives after the user went back to editing', async () => {
    const h = setup();
    act(() => h.hook.current.setText('menemen'));
    act(() => h.hook.current.parseText());
    act(() => h.hook.current.edit());

    await h.answer(0, ['Menemen']);

    expect(h.hook.current.state.phase).toBe(MealLogPhase.Compose);
  });

  it('lands only the latest of two overlapping parses', async () => {
    const h = setup();
    act(() => h.hook.current.setText('menemen'));
    act(() => h.hook.current.parseText());
    act(() => h.hook.current.parseText());

    await h.answer(1, ['Second']);
    await h.answer(0, ['First']);

    const state = h.hook.current.state;
    expect(state.phase).toBe(MealLogPhase.Review);
    expect(state.phase === MealLogPhase.Review && state.rows.map((r) => r.candidate.label)).toEqual(['Second']);
  });

  it('parses a new assistant description handed in after the sheet opened', async () => {
    const h = setup();
    expect(h.hook.current.state.phase).toBe(MealLogPhase.Compose);

    h.args.initialText = 'lahmacun';
    h.hook.rerender();

    expect(h.hook.current.text).toBe('lahmacun');
    expect(h.hook.current.state.phase).toBe(MealLogPhase.Parsing);
    expect(h.parseMeal.execute).toHaveBeenCalledWith(expect.objectContaining({ kind: 'text', text: 'lahmacun' }));
  });

  it('keeps the typed text when the assistant description goes back to nothing', () => {
    const h = setup('menemen');
    h.args.initialText = null;

    h.hook.rerender();

    expect(h.hook.current.text).toBe('menemen');
  });

  describe('photo', () => {
    it('parses the picked photo', async () => {
      const photo = { kind: MealParseInputKind.Photo, uri: 'file:///m.jpg', fileName: 'm.jpg', mimeType: 'image/jpeg', locale: 'tr', note: null };
      mockPick.mockResolvedValue({ photo });
      const h = setup();

      await act(async () => h.hook.current.pickPhoto());

      expect(h.parseMeal.execute).toHaveBeenCalledWith(photo);
      expect(h.hook.current.state.phase).toBe(MealLogPhase.Parsing);
    });

    it('says the camera was refused when permission was denied, and clears it on the next try', async () => {
      mockPick.mockResolvedValue({ photo: null, denied: true });
      const h = setup();

      await act(async () => h.hook.current.pickPhoto());
      expect(h.hook.current.photoDenied).toBe(true);

      mockPick.mockResolvedValue({ photo: null, denied: false });
      await act(async () => h.hook.current.pickPhoto());
      expect(h.hook.current.photoDenied).toBe(false);
      expect(h.parseMeal.execute).not.toHaveBeenCalled();
    });
  });

  it('retry does nothing unless a parse failed', () => {
    const h = setup();

    act(() => h.hook.current.retry());

    expect(h.parseMeal.execute).not.toHaveBeenCalled();
  });

  it('ignores row edits and toggles outside the review', () => {
    const h = setup();

    act(() => h.hook.current.toggle('0'));
    act(() => h.hook.current.setGrams('0', '99'));

    expect(h.hook.current.state.phase).toBe(MealLogPhase.Compose);
    expect(h.hook.current.selectedCount).toBe(0);
  });

  it('logs nothing when every row is unticked', async () => {
    const h = setup();
    act(() => h.hook.current.setText('menemen'));
    act(() => h.hook.current.parseText());
    await h.answer(0, ['Menemen']);
    act(() => h.hook.current.toggle('0'));

    await act(async () => h.hook.current.add(MealSlot.Lunch));

    expect(h.onLog).not.toHaveBeenCalled();
  });

  it('does not bring the review back when the user left it while a partial save was running', async () => {
    const h = setup();
    act(() => h.hook.current.setText('menemen'));
    act(() => h.hook.current.parseText());
    await h.answer(0, ['Menemen', 'Bread']);
    h.onLog.mockImplementationOnce(async () => {
      h.hook.current.edit();
      return [true, false];
    });

    await act(async () => h.hook.current.add(MealSlot.Lunch));

    expect(h.hook.current.state.phase).toBe(MealLogPhase.Compose);
  });
});
