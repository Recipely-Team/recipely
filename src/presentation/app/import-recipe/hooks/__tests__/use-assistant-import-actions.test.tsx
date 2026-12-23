import { AssistantActionRegistry } from '@application/assistant/actions/assistant-action-registry';
import type { ApplicationStores } from '@application/di/application-stores';
import { AssistantAction } from '@domain/assistant/actions/assistant-action-type';
import { AssistantActionError } from '@domain/assistant/actions/assistant-action-error';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useAssistantImportActions } from '@presentation/app/import-recipe/hooks/use-assistant-import-actions';

type Deps = Parameters<typeof useAssistantImportActions>[0];

const mount = (overrides: Partial<Deps> = {}) => {
  const registry = new AssistantActionRegistry();
  const deps: Deps = {
    sharedUrl: undefined,
    jobStatus: null,
    activeStage: 0,
    stageCount: 4,
    queuePosition: null,
    isDone: false,
    onSubmitLink: jest.fn(),
    onOpenDraft: jest.fn(),
    ...overrides,
  };
  renderHookIn(() => useAssistantImportActions(deps), { assistantActionRegistry: registry } as unknown as Partial<ApplicationStores>);
  return { registry, deps };
};

describe('useAssistantImportActions', () => {
  it('submits the link the screen was opened with when the assistant gives none', async () => {
    const { registry, deps } = mount({ sharedUrl: 'https://youtu.be/abc' });
    await expect(registry.run(AssistantAction.ImportRecipe)).resolves.toMatchObject({ ok: true });
    expect(deps.onSubmitLink).toHaveBeenCalledWith('https://youtu.be/abc');
  });

  it('prefers a link the assistant was given over the shared one', async () => {
    const { registry, deps } = mount({ sharedUrl: 'https://youtu.be/abc' });
    await registry.run(AssistantAction.ImportRecipe, 'https://example.com/tarif');
    expect(deps.onSubmitLink).toHaveBeenCalledWith('https://example.com/tarif');
  });

  it('refuses with no link when nothing was shared and nothing was said', async () => {
    const { registry, deps } = mount();
    await expect(registry.run(AssistantAction.ImportRecipe)).resolves.toMatchObject({ ok: false, error: AssistantActionError.NoLink });
    expect(deps.onSubmitLink).not.toHaveBeenCalled();
  });

  it('opens the draft on request', async () => {
    const { registry, deps } = mount();
    await expect(registry.run(AssistantAction.OpenDraft)).resolves.toMatchObject({ ok: true });
    expect(deps.onOpenDraft).toHaveBeenCalledTimes(1);
  });

  it('describes a job not yet accepted as none, with no queue', () => {
    const { registry } = mount();
    const reading = registry.screenReading;
    expect(reading).toContain('import=none');
    expect(reading).toContain('stage=0/4');
    expect(reading).not.toContain('queue=');
    expect(reading).toContain('done=no');
  });

  it('describes the job status, stage, queue position and completion', () => {
    const { registry } = mount({ jobStatus: 'processing' as never, activeStage: 2, stageCount: 3, queuePosition: 5, isDone: true });
    const reading = registry.screenReading;
    expect(reading).toContain('import=processing');
    expect(reading).toContain('stage=2/3');
    expect(reading).toContain('queue=5');
    expect(reading).toContain('done=yes');
  });
});
