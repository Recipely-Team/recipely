import { Text } from 'react-native';
import { act } from 'react-test-renderer';
import { AssistantActionRegistry } from '@application/assistant/actions/assistant-action-registry';
import { ScreenPressOutcome } from '@application/assistant/screen/screen-press-outcome';
import { renderComponent } from '@presentation/base/test-support/render-component';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';

const controlsOf = (registry: AssistantActionRegistry): readonly string[] => registry.screenElements.snapshot().controls;

describe('Pressable', () => {
  it('is named by its aria-label when it has no accessibility label', () => {
    const registry = new AssistantActionRegistry();
    renderComponent(<Pressable aria-label="Share recipe" onPress={() => undefined} />, { assistantActionRegistry: registry });

    expect(controlsOf(registry)).toEqual(['Share recipe']);
  });

  it('prefers the accessibility label over the words inside it', () => {
    const registry = new AssistantActionRegistry();
    renderComponent(
      <Pressable accessibilityLabel="Close" onPress={() => undefined}>
        <Text>X</Text>
      </Pressable>,
      { assistantActionRegistry: registry },
    );

    expect(controlsOf(registry)).toEqual(['Close']);
  });

  it('has no spoken name when its children are a render function and it has no label', () => {
    const registry = new AssistantActionRegistry();
    renderComponent(<Pressable onPress={() => undefined}>{() => <Text>Hidden</Text>}</Pressable>, { assistantActionRegistry: registry });

    expect(controlsOf(registry)).toEqual([]);
  });

  it('is not pressable by the assistant when its accessibility state says disabled', () => {
    const registry = new AssistantActionRegistry();
    const onPress = jest.fn();
    renderComponent(<Pressable accessibilityLabel="Save" accessibilityState={{ disabled: true }} onPress={onPress} />, { assistantActionRegistry: registry });

    expect(registry.screenElements.press('save').outcome).toBe(ScreenPressOutcome.NotFound);
    expect(onPress).not.toHaveBeenCalled();
  });

  it('is not pressable by the assistant when it has no press handler', () => {
    const registry = new AssistantActionRegistry();
    renderComponent(<Pressable accessibilityLabel="Decoration" />, { assistantActionRegistry: registry });

    expect(registry.screenElements.press('decoration').outcome).toBe(ScreenPressOutcome.NotFound);
  });

  it('hands the handler an event it can stop and prevent when the assistant presses', () => {
    const registry = new AssistantActionRegistry();
    const seen: string[] = [];
    renderComponent(
      <Pressable
        accessibilityLabel="Open"
        onPress={(event) => {
          event.stopPropagation();
          event.preventDefault();
          event.persist();
          seen.push('handled');
        }}
      />,
      { assistantActionRegistry: registry },
    );

    act(() => {
      expect(registry.screenElements.press('open').outcome).toBe(ScreenPressOutcome.Pressed);
    });
    expect(seen).toEqual(['handled']);
  });

  it('draws a focus ring only while focused and still tells the caller about focus and blur', () => {
    const events: string[] = [];
    const { root } = renderComponent(
      <Pressable accessibilityLabel="Go" onFocus={() => events.push('focus')} onBlur={() => events.push('blur')} style={{ opacity: 1 }} />,
    );
    const target = () => root.find((n) => n.props['accessibilityLabel'] === 'Go' && n.props['accessible'] === true);
    const styleOf = () => JSON.stringify(target().props['style']);

    expect(styleOf()).not.toContain('outlineWidth');
    act(() => (target().props['onFocus'] as (e: object) => void)({}));
    expect(styleOf()).toContain('outlineWidth');
    act(() => (target().props['onBlur'] as (e: object) => void)({}));
    expect(styleOf()).not.toContain('outlineWidth');
    expect(events).toEqual(['focus', 'blur']);
  });

  it('resolves a function style for the idle state and appends the ring slot', () => {
    const { root } = renderComponent(<Pressable accessibilityLabel="Go" style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1 })} />);
    const target = root.find((n) => n.props['accessibilityLabel'] === 'Go' && n.props['accessible'] === true);

    expect(target.props['style']).toEqual([{ opacity: 1 }, null]);
  });
});
