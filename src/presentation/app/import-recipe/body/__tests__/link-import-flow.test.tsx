/**
 * The link import flow: paste a link, watch the queue, or see a failure with a
 * retry — chosen from what the import hook reports.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn() }), usePathname: () => '/import-recipe' }));
let mockVm: Record<string, unknown>;
jest.mock('@presentation/app/import-recipe/hooks/use-import-recipe', () => ({ useImportRecipe: () => mockVm }));
jest.mock('@presentation/app/import-recipe/hooks/use-assistant-import-actions', () => ({ useAssistantImportActions: () => undefined }));
jest.mock('@presentation/app/import-recipe/hooks/use-paste-import-link', () => ({
  usePasteImportLink: () => ({ value: '', onChangeValue: jest.fn(), isEmpty: false, failure: null, showManualHint: false, onPaste: jest.fn(), recognised: null, onBlur: jest.fn(), onDismissFailure: jest.fn(), submit: jest.fn(() => null) }),
}));

import { NetworkFailure } from '@core/failure';
import { LinkImportFlow } from '@presentation/app/import-recipe/body/link-import-flow';
import { pressByText, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const vmOf = (over: Record<string, unknown> = {}) => ({
  isQueueing: false, isAwaitingLink: false, failure: null, jobStatus: 'queued', activeStage: 0, stageCount: 4, platform: 'instagram', host: '',
  progress: 0, isDone: false, queuePosition: null, onRetry: jest.fn(), onSubmitLink: jest.fn(), onClose: jest.fn(), onNotifyMe: jest.fn(),
  onOpenDraft: jest.fn(), onPrimary: jest.fn(), ...over,
});
const show = (over: Record<string, unknown> = {}) => {
  mockVm = vmOf(over);
  return { vm: mockVm as ReturnType<typeof vmOf>, ...renderComponent(<LinkImportFlow importUrl={undefined} />) };
};

describe('LinkImportFlow', () => {
  it('asks for a link first when none was shared', () => {
    const { root } = show({ isAwaitingLink: true });

    expect(textContent(root)).toContain(t().importRecipe.pasteSubmit);
  });

  it('shows the queue once a link was submitted', () => {
    const { root } = show();

    expect(textContent(root)).not.toContain(t().importRecipe.pasteSubmit);
  });

  it('shows the failure with retry and cancel', () => {
    const { root, vm } = show({ failure: new NetworkFailure('x') });

    expect(textContent(root)).toContain(t().importRecipe.failTitle);
    pressByText(root, t().common.retry);
    pressByText(root, t().common.cancel);

    expect(vm.onRetry).toHaveBeenCalled();
    expect(vm.onClose).toHaveBeenCalled();
  });
});
