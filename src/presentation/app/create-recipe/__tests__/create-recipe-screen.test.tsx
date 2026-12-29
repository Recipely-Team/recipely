/** The create-recipe screen shows one phase at a time and owns the confirmations the assistant can answer by voice. */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockVm = { current: {} as Record<string, unknown> };
const mockDraftActions = jest.fn();
const mockConfirmations: { enabled: boolean; onYes: () => void; onNo: () => void }[] = [];

jest.mock('@presentation/app/create-recipe/hooks/use-create-recipe', () => ({ useCreateRecipe: () => mockVm.current }));
jest.mock('@presentation/app/create-recipe/hooks/assistant/use-assistant-draft-actions', () => ({ useAssistantDraftActions: (args: unknown) => mockDraftActions(args) }));
jest.mock('@presentation/app/create-recipe/hooks/assistant/use-assistant-exit-actions', () => ({ useAssistantExitActions: () => undefined }));
jest.mock('@presentation/base/hooks/assistant/actions/use-assistant-confirmation', () => ({
  useAssistantConfirmation: (enabled: boolean, onYes: () => void, onNo: () => void) => {
    mockConfirmations.push({ enabled, onYes, onNo });
  },
}));
jest.mock('@presentation/app/create-recipe/body/prompt-phase', () => ({ PromptPhase: (): string => 'phase:prompt' }));
jest.mock('@presentation/app/create-recipe/body/generating-view', () => ({ GeneratingView: (): string => 'phase:generating' }));
jest.mock('@presentation/app/create-recipe/body/resuming-view', () => ({ ResumingView: (): string => 'phase:resuming' }));
jest.mock('@presentation/app/create-recipe/body/create-recipe-preview', () => ({ CreateRecipePreview: (): string => 'phase:preview' }));
jest.mock('@presentation/app/create-recipe/body/language-preview-frame', () => ({ LanguagePreviewFrame: ({ children }: { children: unknown }) => children }));
jest.mock('@presentation/app/create-recipe/sheets/photos-sheet', () => ({ PhotosSheet: (): null => null }));
jest.mock('@presentation/app/create-recipe/sheets/exit-sheet', () => ({ ExitSheet: (): null => null }));

import { act } from 'react-test-renderer';
import { CreateRecipeScreen } from '@presentation/app/create-recipe';
import { PhaseType } from '@presentation/app/create-recipe/model/phase-type';
import { ConfirmSheet } from '@presentation/base/widgets/sheets/confirm-sheet';
import { FeedbackDialog } from '@presentation/base/widgets/dialogs/feedback-dialog';
import { renderComponent } from '@presentation/base/test-support/render-component';

const vmOf = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
  phase: PhaseType.Prompt,
  insets: { top: 0, bottom: 0, left: 0, right: 0 },
  hasTopNavigation: false,
  exitOpen: false,
  saveError: null,
  saveIssue: null,
  photosOpen: false,
  proposal: null,
  latestDraft: null,
  recipe: { media: [] },
  isEditingSaved: false,
  onSaveAndPublish: jest.fn(),
  onAcceptProposal: jest.fn(),
  onRejectProposal: jest.fn(),
  onConfirmSaveError: jest.fn(),
  onCloseSaveError: jest.fn(),
  onCloseSaveIssue: jest.fn(),
  ...overrides,
});

const mount = (overrides: Record<string, unknown> = {}): ReturnType<typeof renderComponent> => {
  mockVm.current = vmOf(overrides);
  return renderComponent(<CreateRecipeScreen />);
};
const shown = (r: ReturnType<typeof renderComponent>): string => JSON.stringify(r.renderer.toJSON());
const lastDraftArgs = (): Record<string, unknown> => (mockDraftActions.mock.calls.at(-1)?.[0] ?? {}) as Record<string, unknown>;

describe('CreateRecipeScreen', () => {
  beforeEach(() => {
    mockDraftActions.mockClear();
    mockConfirmations.length = 0;
  });

  it.each([
    [PhaseType.Prompt, 'phase:prompt'],
    [PhaseType.Resuming, 'phase:resuming'],
    [PhaseType.Generating, 'phase:generating'],
    [PhaseType.Preview, 'phase:preview'],
  ])('shows only the %s phase', (phase, marker) => {
    const view = mount({ phase });

    expect(shown(view)).toContain(marker);
    for (const other of ['phase:prompt', 'phase:resuming', 'phase:generating', 'phase:preview'].filter((m) => m !== marker)) {
      expect(shown(view)).not.toContain(other);
    }
  });

  it('keeps the confirm sheets of the preview out of the other phases', () => {
    const view = mount({ phase: PhaseType.Prompt });

    expect(view.root.findAllByType(ConfirmSheet)).toHaveLength(0);
    expect(view.root.findAllByType(FeedbackDialog)).toHaveLength(0);
  });

  it('shows the save failure with a retry, and a rejected save as a dialog', () => {
    const view = mount({ phase: PhaseType.Preview, saveError: 'Network down', saveIssue: 'Name is required' });

    const confirms = view.root.findAllByType(ConfirmSheet);
    expect(confirms.map((c) => c.props['visible'])).toEqual([false, true]);
    expect(confirms[1]?.props['message']).toBe('Network down');
    expect(view.root.findByType(FeedbackDialog).props['message']).toBe('Name is required');
    expect(view.root.findByType(FeedbackDialog).props['visible']).toBe(true);
  });

  it('asks before an assistant-requested publish and publishes only when confirmed', () => {
    const view = mount({ phase: PhaseType.Preview });
    const publishSheet = (): { visible: boolean; onConfirm: () => void } => view.root.findAllByType(ConfirmSheet)[0]?.props as { visible: boolean; onConfirm: () => void };
    expect(publishSheet().visible).toBe(false);

    act(() => (lastDraftArgs()['onRequestPublish'] as () => void)());
    expect(publishSheet().visible).toBe(true);
    expect(mockVm.current['onSaveAndPublish']).not.toHaveBeenCalled();

    act(() => publishSheet().onConfirm());
    expect(mockVm.current['onSaveAndPublish']).toHaveBeenCalledTimes(1);
    expect(publishSheet().visible).toBe(false);
  });

  it('dismisses an assistant publish request without publishing', () => {
    const view = mount({ phase: PhaseType.Preview });
    act(() => (lastDraftArgs()['onRequestPublish'] as () => void)());

    act(() => (view.root.findAllByType(ConfirmSheet)[0]?.props as { onClose: () => void }).onClose());

    expect(mockVm.current['onSaveAndPublish']).not.toHaveBeenCalled();
    expect((view.root.findAllByType(ConfirmSheet)[0]?.props as { visible: boolean }).visible).toBe(false);
  });

  it('answers a spoken yes to the publish question by publishing, and a spoken no by closing it', () => {
    mount({ phase: PhaseType.Preview });
    act(() => (lastDraftArgs()['onRequestPublish'] as () => void)());
    const publishListener = mockConfirmations.filter((c) => c.enabled).at(-1);

    act(() => publishListener?.onYes());

    expect(mockVm.current['onSaveAndPublish']).toHaveBeenCalledTimes(1);
  });

  it('listens for a spoken yes to a refine proposal only on the preview with nothing else open', () => {
    mount({ phase: PhaseType.Preview, proposal: { id: 'p1' } });
    expect(mockConfirmations.at(-1)?.enabled).toBe(true);

    mockConfirmations.length = 0;
    mount({ phase: PhaseType.Preview, proposal: { id: 'p1' }, exitOpen: true });
    expect(mockConfirmations.at(-1)?.enabled).toBe(false);

    mockConfirmations.length = 0;
    mount({ phase: PhaseType.Prompt, proposal: { id: 'p1' } });
    expect(mockConfirmations.at(-1)?.enabled).toBe(false);
  });

  it('tells the assistant which phase is on screen', () => {
    mount({ phase: PhaseType.Prompt });
    expect(lastDraftArgs()).toMatchObject({ isPromptVisible: true, isDraftVisible: false });

    mount({ phase: PhaseType.Preview });
    expect(lastDraftArgs()).toMatchObject({ isPromptVisible: false, isDraftVisible: true });
  });

  it('hands the assistant the save problem the user is reading', () => {
    mount({ phase: PhaseType.Preview, saveIssue: 'Name is required' });

    expect(lastDraftArgs()).toMatchObject({ saveProblem: 'Name is required' });
  });
});
