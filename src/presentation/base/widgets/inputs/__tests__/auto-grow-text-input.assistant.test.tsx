/**
 * The symptom: the voice assistant said it could not read a recipe that was
 * open in the draft editor. The editor's name, ingredients and steps are all
 * `AutoGrowTextInput` fields, and a text field — unlike `ThemedText` — put
 * nothing on the assistant's view of the screen, so "read me this page" had
 * only the labels and buttons to go on.
 *
 * Now a field's typed text registers like any label, so every page the user
 * types into can be read back. A secret is the one exception: it is on screen
 * but must never be read out or placed in a result.
 */

import { AssistantActionRegistry } from '@application/assistant/actions/assistant-action-registry';
import type { ApplicationStores } from '@application/di/application-stores';
import { StoresProvider } from '@presentation/bootstrap/stores-context';
import { renderComponent } from '@presentation/base/test-support/render-component';
import { AutoGrowTextInput } from '@presentation/base/widgets/inputs/auto-grow-text-input';
import { controlSizes } from '@presentation/base/theme';

const mount = (node: React.ReactNode): AssistantActionRegistry => {
  const registry = new AssistantActionRegistry();
  renderComponent(
    <StoresProvider value={{ assistantActionRegistry: registry } as unknown as ApplicationStores}>
      {node}
    </StoresProvider>,
  );
  return registry;
};

describe('AutoGrowTextInput — the assistant reads its text', () => {
  it('puts its typed value on the screen snapshot', () => {
    const registry = mount(
      <AutoGrowTextInput minHeight={controlSizes.textArea} value="2 eggs, beaten" onChangeText={jest.fn()} />,
    );

    expect(registry.screenElements.snapshot().texts).toContain('2 eggs, beaten');
  });

  it('registers nothing while it is empty', () => {
    const registry = mount(
      <AutoGrowTextInput minHeight={controlSizes.textArea} value="" onChangeText={jest.fn()} />,
    );

    expect(registry.screenElements.snapshot().texts).toHaveLength(0);
  });

  it('never exposes a secret field', () => {
    const registry = mount(
      <AutoGrowTextInput minHeight={controlSizes.textArea} value="hunter2" secureTextEntry onChangeText={jest.fn()} />,
    );

    expect(registry.screenElements.snapshot().texts).not.toContain('hunter2');
  });
});
