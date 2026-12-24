/**
 * `AppThemeProvider` colour scheme: a stored preference wins, otherwise the device decides; the
 * web static export stays light until hydrated; changes persist; unreadable storage means defaults.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockDevice = { scheme: 'dark' as 'dark' | 'light' | null, isWeb: false, isHydrated: true };
jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({ __esModule: true, default: () => mockDevice.scheme }));
jest.mock('@infrastructure/constants/platform', () => ({ isWeb: () => mockDevice.isWeb }));
jest.mock('@presentation/base/responsive/use-is-hydrated', () => ({ useIsHydrated: () => mockDevice.isHydrated }));

import { act, create } from 'react-test-renderer';
import { container } from '@core/di/container';
import { fail } from '@core/result/result-helpers';
import { NotFoundFailure } from '@core/failure';
import { TOKENS } from '@application/di/tokens';
import { FakeKeyValueStore } from '@application/__fixtures__/fake-key-value-store';
import { AppThemeProvider } from '@presentation/base/theme/context/theme-context';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import type { ThemeContextValue } from '@presentation/base/theme/context/theme-context-value';
import { DEFAULT_THEME_ID } from '@presentation/base/theme/context/theme-defaults';
import { ThemePreference } from '@presentation/base/theme/context/theme-preference';
import { ThemeVariant } from '@presentation/base/theme/context/theme-variant';

const store = new FakeKeyValueStore();
container.register(TOKENS.KeyValueStore, () => store);

const settle = async (): Promise<void> => {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
};

const mount = async (): Promise<() => ThemeContextValue> => {
  let latest!: ThemeContextValue;
  const Probe = (): null => {
    latest = useTheme();
    return null;
  };
  act(() => {
    create(
      <AppThemeProvider>
        <Probe />
      </AppThemeProvider>,
    );
  });
  await settle();
  return () => latest;
};

afterEach(() => jest.restoreAllMocks());

beforeEach(() => {
  store.clear();
  Object.assign(mockDevice, { scheme: 'dark', isWeb: false, isHydrated: true });
});

describe('AppThemeProvider colour scheme', () => {
  it('follows the device while the preference is System', async () => {
    const theme = await mount();

    expect(theme().preference).toBe(ThemePreference.System);
    expect(theme().scheme).toBe(ThemeVariant.Dark);
  });

  it('falls back to light when the device reports no scheme', async () => {
    mockDevice.scheme = null;

    expect((await mount())().scheme).toBe(ThemeVariant.Light);
  });

  it('applies a stored explicit preference over the device scheme', async () => {
    store.seed('theme_preference', ThemePreference.Light);

    const theme = await mount();

    expect(theme().preference).toBe(ThemePreference.Light);
    expect(theme().scheme).toBe(ThemeVariant.Light);
  });

  it('ignores a stored preference that is not one of the known values', async () => {
    store.seed('theme_preference', 'sepia');

    const theme = await mount();

    expect(theme().preference).toBe(ThemePreference.System);
  });

  it('renders light on web until hydrated, even on a dark device', async () => {
    Object.assign(mockDevice, { isWeb: true, isHydrated: false });

    expect((await mount())().scheme).toBe(ThemeVariant.Light);
  });

  it('follows the dark device on web once hydrated', async () => {
    Object.assign(mockDevice, { isWeb: true, isHydrated: true });

    expect((await mount())().scheme).toBe(ThemeVariant.Dark);
  });

  it('persists a changed preference and a changed theme', async () => {
    const theme = await mount();

    act(() => theme().setPreference(ThemePreference.Light));
    act(() => theme().setThemeId('royal-purple'));
    await settle();

    expect(theme().scheme).toBe(ThemeVariant.Light);
    expect(theme().themeId).toBe('royal-purple');
    expect(store.peek('theme_preference')).toBe(ThemePreference.Light);
    expect(store.peek('theme_id')).toBe('royal-purple');
  });

  it('keeps the defaults when storage cannot be read', async () => {
    jest.spyOn(store, 'getItem').mockResolvedValue(fail(new NotFoundFailure('no storage')));

    const theme = await mount();

    expect(theme().themeId).toBe(DEFAULT_THEME_ID);
    expect(theme().preference).toBe(ThemePreference.System);
  });
});
