import { act } from 'react-test-renderer';
import { AssistantAction } from '@domain/assistant/actions/assistant-action-type';
import { renderAssistantHook } from '@presentation/base/test-support/render-assistant-hook';
import { t } from '@presentation/i18n';
import type { ThemePreference } from '@presentation/base/theme/context/theme-preference';
import { useAssistantSettingsActions } from '@presentation/app/profile/hooks/use-assistant-settings-actions';

const mount = (language = 'tr', preference: ThemePreference = 'system') => {
  const spies = { onSetLanguage: jest.fn(), onSetThemePreference: jest.fn(), onSetThemeId: jest.fn(), onRequestSignOut: jest.fn() };
  const handle = renderAssistantHook(() => useAssistantSettingsActions({ language, preference, themeId: 'pearl-white', ...spies }));
  const set = (arg?: string) => act(async () => handle.registry.run(AssistantAction.SetPreference, arg));
  return { ...handle, spies, set };
};

describe('useAssistantSettingsActions palette, theme and reading', () => {
  it('changes the palette by the name on its swatch', async () => {
    const { set, spies } = mount();

    const result = await set(`palette=${t().settings.themeNames['crimson-ember']}`);

    expect(result).toMatchObject({ ok: true });
    expect(spies.onSetThemeId).toHaveBeenCalledWith('crimson-ember');
  });

  it('changes the palette by its id, and by a name in any case', async () => {
    const { set, spies } = mount();

    await set('palette=royal-purple');
    await set(`palette=${t().settings.themeNames['emerald-garden'].toUpperCase()}`);

    expect(spies.onSetThemeId).toHaveBeenNthCalledWith(1, 'royal-purple');
    expect(spies.onSetThemeId).toHaveBeenNthCalledWith(2, 'emerald-garden');
  });

  it('refuses a palette the app does not have', async () => {
    const { set, spies } = mount();

    expect(await set('palette=neon-pink')).toMatchObject({ ok: false, error: 'unknown_palette' });
    expect(spies.onSetThemeId).not.toHaveBeenCalled();
  });

  it.each([['light'], ['DARK'], ['system']])('sets the theme to %s', async (value) => {
    const { set, spies } = mount();

    expect(await set(`theme=${value}`)).toMatchObject({ ok: true });
    expect(spies.onSetThemePreference).toHaveBeenCalledWith(value.toLowerCase());
  });

  it('refuses a theme that is not light, dark or system', async () => {
    const { set, spies } = mount();

    expect(await set('theme=sepia')).toMatchObject({ ok: false, error: 'unknown_theme' });
    expect(spies.onSetThemePreference).not.toHaveBeenCalled();
  });

  it('refuses a setting it does not have, and text that is not key=value', async () => {
    const { set } = mount();

    expect(await set('volume=11')).toMatchObject({ ok: false, error: 'unknown_preference' });
    expect(await set('dark')).toMatchObject({ ok: false, error: 'expected_key_equals_value' });
  });

  it('sets a language by the name shown for it, Turkish letters included', async () => {
    const { set, spies } = mount();

    await set('language=Türkçe');

    expect(spies.onSetLanguage).toHaveBeenCalledWith('tr');
  });

  it('asks for confirmation before signing out', async () => {
    const { registry, spies } = mount();

    const result = await act(async () => registry.run(AssistantAction.SignOut));

    expect(result).toMatchObject({ ok: true, awaiting: true });
    expect(spies.onRequestSignOut).toHaveBeenCalled();
  });

  describe('what the assistant reads', () => {
    it('tells the language, theme and palette in force', () => {
      const { registry } = mount('tr', 'dark');

      expect(registry.screenContext).toContain('language=tr');
      expect(registry.screenContext).toContain('theme=dark');
      expect(registry.screenContext).toContain('palette=pearl-white');
    });

    it('reads the language by its shown name and the palette by its swatch name', () => {
      const { registry } = mount('tr');

      expect(registry.screenReading).toContain('language=Türkçe');
      expect(registry.screenReading).toContain(`palette=${t().settings.themeNames['pearl-white']}`);
    });

    it('reads a language it has no name for by its code', () => {
      const { registry } = mount('xx');

      expect(registry.screenReading).toContain('language=xx');
    });
  });
});
