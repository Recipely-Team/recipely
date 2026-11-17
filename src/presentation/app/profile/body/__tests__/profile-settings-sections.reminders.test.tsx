import { act } from 'react-test-renderer';
import { create } from 'zustand';
import type { ApplicationStores } from '@application/di/application-stores';
import { StoreStatus } from '@application/store/store-status';
import { renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { ProfileSettingsSections } from '@presentation/app/profile/body/profile-settings-sections';
import { useSignOutFlow } from '@presentation/app/profile/hooks/use-sign-out-flow';
import { t } from '@presentation/i18n';

jest.mock('expo-router', () => ({
  useRouter: jest.fn(() => ({ push: jest.fn(), replace: jest.fn() })),
}));
jest.mock('@presentation/app/profile/sheets/feedback-sheet', () => ({ FeedbackSheet: () => null }));

/** The page owns the sign-out flow; tests mount it the way the page does. */
const Sections = ({ isWide = false }: { isWide?: boolean }): React.JSX.Element => {
  const signOut = useSignOutFlow();
  return <ProfileSettingsSections signOut={signOut} isWide={isWide} />;
};

/**
 * Reported as: "I said yes to reminders and can't find where to turn them off."
 * The reminders switch lived only on `/settings`, which nothing links to; the
 * settings list Profile actually shows had no reminders section at all.
 */
describe('ProfileSettingsSections — reminders', () => {
  it('shows the recipe reminders switch', async () => {
    const getRemindersEnabled = { execute: jest.fn(() => Promise.resolve(true)) };
    const stores = {
      authStore: create(() => ({ state: { status: StoreStatus.Unauthenticated }, signOut: jest.fn() })),
      getRemindersEnabled,
      setRemindersChoice: { execute: jest.fn(() => Promise.resolve(true)) },
    } as unknown as Partial<ApplicationStores>;

    const { root } = renderComponent(<Sections />, stores);
    await act(async () => Promise.resolve());

    expect(textContent(root)).toContain(t().reminders.setting);
    expect(getRemindersEnabled.execute).toHaveBeenCalled();
  });

  it('keeps reminders and account deletion in the wide web column, and leaves sign out to the identity card', async () => {
    const stores = {
      authStore: create(() => ({ state: { status: StoreStatus.Unauthenticated }, signOut: jest.fn() })),
      getRemindersEnabled: { execute: jest.fn(() => Promise.resolve(true)) },
      setRemindersChoice: { execute: jest.fn(() => Promise.resolve(true)) },
    } as unknown as Partial<ApplicationStores>;

    const { root } = renderComponent(<Sections isWide />, stores);
    await act(async () => Promise.resolve());

    const text = textContent(root);
    expect(text).toContain(t().reminders.setting);
    expect(text).toContain(t().settings.deleteAccount);
    expect(text).toContain(t().support.subtitle);
    expect(text).not.toContain(t().settings.signOut);
  });
});
