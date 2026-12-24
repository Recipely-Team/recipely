import { AssistantAction } from '@domain/assistant/actions/assistant-action-type';
import { AssistantActionRegistry } from '@application/assistant/actions/assistant-action-registry';

describe('AssistantActionRegistry: unregistering', () => {
  it('forgets a handler once its screen leaves, and tolerates leaving twice', async () => {
    const registry = new AssistantActionRegistry();
    const off = registry.register(AssistantAction.Save, async () => ({ ok: true }));

    off();
    off();

    expect(registry.registeredActions()).toEqual([]);
    expect(registry.hasScreenHandler(AssistantAction.Save)).toBe(false);
  });

  it('leaves the other handler of the same action in place when one screen leaves', async () => {
    const registry = new AssistantActionRegistry();
    registry.register(AssistantAction.Save, async () => ({ ok: true, title: 'outer' }));
    const off = registry.register(AssistantAction.Save, async () => ({ ok: true, title: 'inner' }));

    off();

    await expect(registry.run(AssistantAction.Save)).resolves.toMatchObject({ title: 'outer' });
  });

  it('forgets a fallback only when it is still the registered one', async () => {
    const registry = new AssistantActionRegistry();
    const offOld = registry.registerFallback(AssistantAction.Save, async () => ({ ok: true, title: 'old' }));
    registry.registerFallback(AssistantAction.Save, async () => ({ ok: true, title: 'new' }));

    offOld();

    await expect(registry.run(AssistantAction.Save)).resolves.toMatchObject({ title: 'new' });
  });

  it('forgets a fallback that is still the registered one', async () => {
    const registry = new AssistantActionRegistry();
    const off = registry.registerFallback(AssistantAction.Save, async () => ({ ok: true }));

    off();

    await expect(registry.run(AssistantAction.Save)).resolves.toMatchObject({ error: 'unavailable_here' });
  });

  it('tolerates a screen content describer being removed twice', () => {
    const registry = new AssistantActionRegistry();
    const off = registry.registerScreenContent(() => 'recipes=3');

    off();
    off();

    expect(registry.screenContext).toBe('');
  });

  it('tolerates a screen reading being removed twice', () => {
    const registry = new AssistantActionRegistry();
    const off = registry.registerScreenReading(() => 'a long reading');

    off();
    off();

    expect(registry.screenReading).toBe('');
  });
});

describe('AssistantActionRegistry: waiting for a screen', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('answers at once when a screen already handles the action', async () => {
    const registry = new AssistantActionRegistry();
    registry.register(AssistantAction.Save, async () => ({ ok: true }));

    await expect(registry.waitForScreenHandler(AssistantAction.Save, 1000)).resolves.toBe(true);
  });

  it('answers true when a handler for the action arrives in time, and ignores one for another action', async () => {
    const registry = new AssistantActionRegistry();
    const waiting = registry.waitForScreenHandler(AssistantAction.Save, 1000);

    registry.register(AssistantAction.AttachPhoto, async () => ({ ok: true }));
    registry.register(AssistantAction.Save, async () => ({ ok: true }));

    await expect(waiting).resolves.toBe(true);
  });

  it('answers false when nothing arrives before the timeout', async () => {
    const registry = new AssistantActionRegistry();
    const waiting = registry.waitForScreenHandler(AssistantAction.Save, 1000);

    jest.advanceTimersByTime(1000);

    await expect(waiting).resolves.toBe(false);
  });

  it('waits for the next screen even when one already answers, and ignores other actions', async () => {
    const registry = new AssistantActionRegistry();
    registry.register(AssistantAction.Save, async () => ({ ok: true }));
    const waiting = registry.waitForNextScreenHandler(AssistantAction.Save, 1000);

    registry.register(AssistantAction.AttachPhoto, async () => ({ ok: true }));
    registry.register(AssistantAction.Save, async () => ({ ok: true }));

    await expect(waiting).resolves.toBe(true);
  });

  it('gives up waiting for the next screen after the timeout', async () => {
    const registry = new AssistantActionRegistry();
    const waiting = registry.waitForNextScreenHandler(AssistantAction.Save, 500);

    jest.advanceTimersByTime(500);

    await expect(waiting).resolves.toBe(false);
  });
});

describe('AssistantActionRegistry: answers', () => {
  it('answers failed when the fallback throws', async () => {
    const registry = new AssistantActionRegistry();
    registry.registerFallback(AssistantAction.Save, async () => {
      throw new Error('boom');
    });

    await expect(registry.run(AssistantAction.Save)).resolves.toMatchObject({ ok: false, error: 'failed' });
  });

  it('answers not_found when every screen declined and there is no fallback', async () => {
    const registry = new AssistantActionRegistry();
    registry.register(AssistantAction.Save, async () => ({ ok: false, notMine: true }));

    await expect(registry.run(AssistantAction.Save)).resolves.toMatchObject({ ok: false, error: 'not_found' });
  });

  it('remembers a failure that named no error as unnamed, with the screen line', async () => {
    const registry = new AssistantActionRegistry();
    registry.setScreenDescriber(() => 'route=/home');
    registry.register(AssistantAction.Save, async () => ({ ok: false }));

    await registry.run(AssistantAction.Save);

    expect(registry.lastFailure).toContain('route=/home');
  });

  it('keeps a handler\'s own context and does not append the screen line', async () => {
    const registry = new AssistantActionRegistry();
    registry.setScreenDescriber(() => 'route=/home');
    registry.register(AssistantAction.Save, async () => ({ ok: true, ctx: 'mine' }));

    await expect(registry.run(AssistantAction.Save)).resolves.toMatchObject({ ctx: 'mine' });
  });

  it('adds nothing when no screen line exists', async () => {
    const registry = new AssistantActionRegistry();
    registry.register(AssistantAction.Save, async () => ({ ok: true }));

    const result = await registry.run(AssistantAction.Save);

    expect(result).toEqual({ ok: true });
  });

  it('survives a screen describer that throws', () => {
    const registry = new AssistantActionRegistry();
    registry.setScreenDescriber(() => {
      throw new Error('boom');
    });

    expect(registry.screenContext).toBe('');
  });
});
