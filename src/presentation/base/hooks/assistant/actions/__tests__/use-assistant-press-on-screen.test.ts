import { act } from 'react-test-renderer';
import { AssistantAction } from '@domain/assistant/actions/assistant-action-type';
import { ScreenElementKind } from '@domain/assistant/screen/screen-element-kind';
import type { AssistantActionRegistry } from '@application/assistant/actions/assistant-action-registry';
import { renderAssistantHook } from '@presentation/base/test-support/render-assistant-hook';
import { useAssistantPressOnScreen } from '@presentation/base/hooks/assistant/actions/use-assistant-press-on-screen';

const addControl = (registry: AssistantActionRegistry, label: string, press: () => void) =>
  registry.screenElements.register({ kind: ScreenElementKind.Control, label: () => label, isVisible: () => true, press });

const mount = () => {
  const handle = renderAssistantHook(useAssistantPressOnScreen);
  const press = (arg?: string) => act(async () => handle.registry.run(AssistantAction.PressOnScreen, arg));
  return { ...handle, press };
};

describe('useAssistantPressOnScreen', () => {
  it('taps the control the user named, as their own finger would, and says which one it pressed', async () => {
    const { registry, press } = mount();
    const onSave = jest.fn();
    addControl(registry, 'Kaydet', onSave);
    addControl(registry, 'Vazgeç', jest.fn());

    const result = await press('kaydet');

    expect(onSave).toHaveBeenCalledTimes(1);
    expect(result).toMatchObject({ ok: true, summary: 'Kaydet' });
  });

  it('refuses to guess when the name fits several controls, and lists them so the model can ask', async () => {
    const { registry, press } = mount();
    const first = jest.fn();
    const second = jest.fn();
    addControl(registry, 'Tarifi paylaş', first);
    addControl(registry, 'Listeyi paylaş', second);

    const result = await press('paylaş');

    expect(result).toMatchObject({ ok: false, error: 'ambiguous_control', summary: 'Tarifi paylaş | Listeyi paylaş' });
    expect(first).not.toHaveBeenCalled();
    expect(second).not.toHaveBeenCalled();
  });

  it('says nothing matched and lists what is on screen so the model can retry with the right word', async () => {
    const { registry, press } = mount();
    addControl(registry, 'Kaydet', jest.fn());
    addControl(registry, 'Vazgeç', jest.fn());

    const result = await press('sil');

    expect(result).toMatchObject({ ok: false, error: 'not_found', summary: 'Kaydet | Vazgeç' });
  });

  it('says nothing matched, with an empty list, on a screen with no controls', async () => {
    const { press } = mount();

    expect(await press('kaydet')).toMatchObject({ ok: false, error: 'not_found', summary: '' });
  });

  it('treats a missing name as no match instead of pressing something', async () => {
    const { registry, press } = mount();
    const onSave = jest.fn();
    addControl(registry, 'Kaydet', onSave);

    const result = await press();

    expect(result).toMatchObject({ ok: false });
    expect(onSave).not.toHaveBeenCalled();
  });
});
