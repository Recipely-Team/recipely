/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockPush = jest.fn();
let mockIsWeb = false;
jest.mock('@presentation/app/profile/hooks/use-assistant-settings-actions', () => ({ useAssistantSettingsActions: jest.fn() }));
jest.mock('@presentation/base/hooks/assistant/actions/use-assistant-confirmation', () => ({ useAssistantConfirmation: jest.fn() }));
jest.mock('expo-router', () => ({
  useRouter: jest.fn(() => ({ push: mockPush, replace: jest.fn(), canDismiss: () => false, dismissAll: jest.fn() })),
}));
jest.mock('@infrastructure/constants/platform', () => ({ ...jest.requireActual<object>('@infrastructure/constants/platform'), isWeb: () => mockIsWeb }));
jest.mock('@presentation/app/profile/sheets/feedback-sheet', () => ({ FeedbackSheet: (): null => null }));
jest.mock('@presentation/app/profile/sheets/web-feedback-modal', () => ({ WebFeedbackModal: (): null => null }));

import { act } from 'react-test-renderer';
import { create } from 'zustand';
import { StoresProvider } from '@presentation/bootstrap/stores-context';
import type { ApplicationStores } from '@application/di/application-stores';
import type { AuthStore } from '@application/auth/auth-store-contract';
import { renderComponent, pressByText } from '@presentation/base/test-support/render-component';
import { ProfileSettingsSections } from '@presentation/app/profile/body/profile-settings-sections';
import { ProfileWebSettings } from '@presentation/app/profile/body/profile-web-settings';
import { FeedbackSheet } from '@presentation/app/profile/sheets/feedback-sheet';
import { WebFeedbackModal } from '@presentation/app/profile/sheets/web-feedback-modal';
import { ConfirmSheet } from '@presentation/base/widgets/sheets/confirm-sheet';
import { RoutePaths } from '@presentation/base/constants';
import { useSignOutFlow } from '@presentation/app/profile/hooks/use-sign-out-flow';
import { t } from '@presentation/i18n';

const deleteAccount = jest.fn(() => Promise.resolve(null));

const Sections = ({ isWide }: { isWide: boolean }): React.JSX.Element => <ProfileSettingsSections signOut={useSignOutFlow()} isWide={isWide} />;

const mount = (isWide: boolean) => {
  const stores = {
    authStore: create<Partial<AuthStore>>(() => ({ state: { status: 'authenticated' } as never, signOut: jest.fn(), deleteAccount })),
    getRemindersEnabled: { execute: jest.fn(() => Promise.resolve(false)) },
    setRemindersChoice: { execute: jest.fn(() => Promise.resolve(false)) },
  } as unknown as ApplicationStores;
  return renderComponent(
    <StoresProvider value={stores}>
      <Sections isWide={isWide} />
    </StoresProvider>,
  );
};

const confirmSheets = (root: ReturnType<typeof mount>['root']) => root.findAllByType(ConfirmSheet);

describe('ProfileSettingsSections — account rows', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockIsWeb = false;
  });

  it('opens the blocked-people list from the Account group', () => {
    const { root } = mount(false);

    pressByText(root, t().blocks.title);

    expect(mockPush).toHaveBeenCalledWith(RoutePaths.blocked);
  });

  it('opens the feedback sheet on a phone and the feedback dialog on the web, never both', () => {
    const phone = mount(false);
    pressByText(phone.root, t().support.sendFeedback);
    expect(phone.root.findByType(FeedbackSheet).props['visible']).toBe(true);
    expect(phone.root.findAllByType(WebFeedbackModal)).toHaveLength(0);

    mockIsWeb = true;
    const web = mount(false);
    pressByText(web.root, t().support.sendFeedback);
    expect(web.root.findByType(WebFeedbackModal).props['visible']).toBe(true);
    expect(web.root.findAllByType(FeedbackSheet)).toHaveLength(0);
  });

  it('closes the feedback sheet again', () => {
    const { root } = mount(false);
    pressByText(root, t().support.sendFeedback);

    act(() => (root.findByType(FeedbackSheet).props['onClose'] as () => void)());

    expect(root.findByType(FeedbackSheet).props['visible']).toBe(false);
  });

  it('asks before deleting the account and deletes only on confirm', async () => {
    const { root } = mount(false);
    const deleteSheet = () => confirmSheets(root)[1];
    expect(deleteSheet()?.props['visible']).toBe(false);

    pressByText(root, t().settings.deleteAccount);
    expect(deleteSheet()?.props['visible']).toBe(true);
    expect(deleteAccount).not.toHaveBeenCalled();

    await act(async () => (deleteSheet()?.props['onConfirm'] as () => void)());
    expect(deleteAccount).toHaveBeenCalledTimes(1);
  });

  it('wires the wide settings column to the same feedback, blocked and delete flows', () => {
    const { root } = mount(true);
    const wide = root.findByType(ProfileWebSettings);

    act(() => (wide.props['onOpenBlocked'] as () => void)());
    expect(mockPush).toHaveBeenCalledWith(RoutePaths.blocked);

    act(() => (wide.props['onSendFeedback'] as () => void)());
    expect(root.findByType(FeedbackSheet).props['visible']).toBe(true);

    act(() => (wide.props['onDeleteAccount'] as () => void)());
    expect(confirmSheets(root)[1]?.props['visible']).toBe(true);
  });
});
