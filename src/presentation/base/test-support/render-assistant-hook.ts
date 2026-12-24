import { AssistantActionRegistry } from '@application/assistant/actions/assistant-action-registry';
import type { ApplicationStores } from '@application/di/application-stores';
import { renderHookIn } from '@presentation/base/test-support/render-hook';

/**
 * Mounts an assistant-action hook against a fresh {@link AssistantActionRegistry}
 * and hands the registry back, so a test runs an action the way the model does
 * (`registry.run(action, arg)`) and reads the screen line it published.
 *
 * @remarks
 * - **`stores` is merged over the registry**, for a hook that also reads a store.
 * - **Rerender with `handle.rerender()`** after changing a variable the hook closes over.
 */
export const renderAssistantHook = (
  hook: () => unknown,
  stores?: Partial<ApplicationStores>,
): { readonly registry: AssistantActionRegistry; readonly rerender: () => void; readonly unmount: () => void } => {
  const registry = new AssistantActionRegistry();
  const handle = renderHookIn(hook, { ...stores, assistantActionRegistry: registry });
  return { registry, rerender: handle.rerender, unmount: handle.unmount };
};
