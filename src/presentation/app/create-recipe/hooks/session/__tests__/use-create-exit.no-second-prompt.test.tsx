/**
 * The symptoms: tapping Save popped the "Keep this draft?" exit sheet; and
 * "Discard" had to be pressed twice — the first press deleted the draft, then
 * the sheet came straight back, and the second press deleted it again (a 404
 * in production's error queue) before the editor finally closed.
 *
 * Saving navigates to the saved recipe (or back to it when editing), which
 * removes the editor screen and so trips the very same leave guard the Android
 * back button and the iOS swipe use. The editor still holds the saved content,
 * so the guard asked again — "do you want to save the draft?" — on the way out.
 *
 * `markSaved()` records that a save is what is taking us out; the guard then
 * replays that navigation (calls `release`) instead of opening the sheet. An
 * answer in the sheet itself is the same kind of decision and is let through.
 */

import { act } from 'react-test-renderer';
import type { ApplicationStores } from '@application/di/application-stores';
import { StoresProvider } from '@presentation/bootstrap/stores-context';
import { renderComponent } from '@presentation/base/test-support/render-component';
import { useCreateExit } from '@presentation/app/create-recipe/hooks/session/use-create-exit';
import { emptyEditable } from '@presentation/app/create-recipe/model/drafting/empty-editable';
import type { EditableRecipe } from '@presentation/app/create-recipe/model/drafting/editable-recipe';
import { PhaseType } from '@presentation/app/create-recipe/model/phase-type';

// Capture the guard's onAsk so a test can fire the "screen is being removed" event by hand.
let captured: { shouldAsk: boolean; onAsk: (release: () => void) => void } | null = null;
jest.mock('@presentation/base/hooks/navigation/use-leave-guard', () => ({
  useLeaveGuard: (shouldAsk: boolean, onAsk: (release: () => void) => void) => {
    captured = { shouldAsk, onAsk };
    return { release: jest.fn() };
  },
}));

const mockRouter = { replace: jest.fn(), back: jest.fn(), canGoBack: jest.fn(() => true) };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));

const mockDeleteDraft = jest.fn(() => Promise.resolve());
const stores = {
  draftsStore: { getState: () => ({ deleteDraft: mockDeleteDraft }) },
} as unknown as ApplicationStores;

const WITH_CONTENT: EditableRecipe = { ...emptyEditable(), name: 'Garlic Pasta' };

const mount = () => {
  let latest!: ReturnType<typeof useCreateExit>;
  const Probe = (): null => {
    latest = useCreateExit({
      phase: PhaseType.Preview,
      recipe: WITH_CONTENT,
      carried: undefined,
      openedAs: null,
      editRecipeId: undefined,
      activeDraftId: 'draft-1',
      originalPrompt: '',
      chatHistory: [],
      upsertDraft: jest.fn(() => Promise.resolve(null)) as never,
      cancelAutosave: jest.fn(),
    });
    return null;
  };
  renderComponent(
    <StoresProvider value={stores}>
      <Probe />
    </StoresProvider>,
  );
  return () => latest;
};

beforeEach(() => {
  jest.clearAllMocks();
  captured = null;
});

describe('useCreateExit — a save leaves without re-asking', () => {
  it('still asks when the editor is removed for any other reason', () => {
    const latest = mount();
    expect(captured?.shouldAsk).toBe(true);

    const release = jest.fn();
    act(() => captured?.onAsk(release));

    expect(release).not.toHaveBeenCalled();
    expect(latest().isExitOpen).toBe(true);
  });

  it('lets the save navigation through once markSaved() has been called', () => {
    const latest = mount();
    act(() => latest().markSaved());

    const release = jest.fn();
    act(() => captured?.onAsk(release));

    expect(release).toHaveBeenCalledTimes(1);
    expect(latest().isExitOpen).toBe(false);
  });
});

describe('useCreateExit — an answer in the exit sheet leaves on the first press', () => {
  it('Discard closes the editor at once and deletes the draft once', async () => {
    const latest = mount();
    act(() => void latest().onClose());
    expect(latest().isExitOpen).toBe(true);

    await act(async () => latest().onDiscardAndExit());
    // Leaving removes the screen, which fires the guard; it must not ask again.
    const release = jest.fn();
    act(() => captured?.onAsk(release));

    expect(release).toHaveBeenCalledTimes(1);
    expect(latest().isExitOpen).toBe(false);
    expect(mockDeleteDraft).toHaveBeenCalledTimes(1);
  });

  it('Save draft and exit closes the editor at once', async () => {
    const latest = mount();
    act(() => void latest().onClose());

    await act(async () => latest().onSaveDraftAndExit());
    const release = jest.fn();
    act(() => captured?.onAsk(release));

    expect(release).toHaveBeenCalledTimes(1);
    expect(latest().isExitOpen).toBe(false);
  });
});
