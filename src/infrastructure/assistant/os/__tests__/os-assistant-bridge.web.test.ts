import { OsAssistantBridge } from '@infrastructure/assistant/os/os-assistant-bridge.web';

/** The web half: no operating-system assistant exists, so every call answers "nothing" and never throws. */
describe('OsAssistantBridge (web)', () => {
  const bridge = new OsAssistantBridge();

  it('says no OS assistant is available, which is the one question callers ask', () => {
    expect(bridge.isAvailable).toBe(false);
  });

  it('has no pending invocations, and acknowledging one is harmless', async () => {
    await expect(bridge.pendingInvocations()).resolves.toEqual([]);
    await expect(bridge.acknowledge('inv-1')).resolves.toBeUndefined();
  });

  it('never delivers an invocation, and unsubscribing is harmless', () => {
    const listener = jest.fn();
    expect(bridge.subscribe(listener)()).toBeUndefined();
    expect(listener).not.toHaveBeenCalled();
  });

  it('publishing recipes and credentials is a quiet no-op', async () => {
    await expect(bridge.publishRecipes([{ id: 'r1', title: 'Menemen', subtitle: null }])).resolves.toBeUndefined();
    await expect(bridge.publishCredentials('token', 'tr')).resolves.toBeUndefined();
  });
});
