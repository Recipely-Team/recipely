/** The profile identity block and the wide web card / settings column. */
import { Linking } from 'react-native';
import { act } from 'react-test-renderer';
import type { ApplicationStores } from '@application/di/application-stores';
import { ProfileIdentity, type ProfileIdentityProps } from '@presentation/app/profile/body/profile-identity';
import { ProfileWebCard } from '@presentation/app/profile/body/profile-web-card';
import { ProfileWebSettings, type ProfileWebSettingsProps } from '@presentation/app/profile/body/profile-web-settings';
import { inLayout } from '@presentation/base/test-support/in-layout';
import { flatStyle } from '@presentation/base/test-support/flat-style';
import { isLabelDisabled, pressByLabel, pressByText, renderComponent, resolvePressStyles, textContent } from '@presentation/base/test-support/render-component';

import { opacities } from '@presentation/base/theme';
import { t } from '@presentation/i18n';

const identity = (overrides: Partial<ProfileIdentityProps> = {}): ProfileIdentityProps => ({
  displayName: 'Ayşe Şef',
  handle: 'ayse',
  bio: 'Cooks every day',
  photoUri: undefined,
  isUploading: false,
  onPickAvatar: jest.fn(),
  onAddBio: jest.fn(),
  isCreator: false,
  ...overrides,
});

describe('ProfileIdentity', () => {
  it('shows the name, the @handle and the bio', () => {
    const { root } = renderComponent(<ProfileIdentity {...identity()} />);

    expect(textContent(root)).toEqual(expect.arrayContaining(['Ayşe Şef', '@ayse', 'Cooks every day']));
  });

  it('leaves out the handle line and offers to add a bio when both are empty', () => {
    const props = identity({ handle: '', bio: '' });
    const { root } = renderComponent(<ProfileIdentity {...props} />);

    expect(textContent(root).some((text) => text.startsWith('@'))).toBe(false);
    pressByLabel(root, t().profile.addBioPrompt);
    expect(props.onAddBio).toHaveBeenCalledTimes(1);
  });

  it('opens the photo picker from the camera button', () => {
    const props = identity();
    const { root } = renderComponent(<ProfileIdentity {...props} />);

    pressByLabel(root, t().profile.changePhoto);

    expect(props.onPickAvatar).toHaveBeenCalledTimes(1);
  });

  it('locks the camera button while a photo uploads', () => {
    const { root } = renderComponent(<ProfileIdentity {...identity({ isUploading: true })} />);

    expect(isLabelDisabled(root, t().profile.changePhoto)).toBe(true);
  });

  it('draws the approved-creator badge only for a creator, larger on the web shell', () => {
    const plain = renderComponent(<ProfileIdentity {...identity()} />);
    const creator = renderComponent(<ProfileIdentity {...identity({ isCreator: true })} />);
    const webCreator = renderComponent(inLayout(<ProfileIdentity {...identity({ isCreator: true })} />));
    const badges = (r: ReturnType<typeof renderComponent>): number => r.root.findAll((n) => n.props['accessibilityLabel'] === t().creators.approvedBadge).length;

    expect(badges(plain)).toBe(0);
    expect(badges(creator)).toBe(2);
    expect(badges(webCreator)).toBe(2);
  });
});

describe('ProfileWebCard', () => {
  it('holds its content above a sign-out button that calls back and dims while pressed', () => {
    const onSignOut = jest.fn();
    const { root } = renderComponent(
      <ProfileWebCard onSignOut={onSignOut}>
        <></>
      </ProfileWebCard>,
    );

    pressByText(root, t().settings.signOut);

    expect(onSignOut).toHaveBeenCalledTimes(1);
    const [pressed] = resolvePressStyles(root, { pressed: true });
    const [idle] = resolvePressStyles(root, {});
    expect(flatStyle(pressed).opacity).toBe(opacities.pressedSubtle);
    expect(flatStyle(idle).opacity).toBe(opacities.full);
  });
});

const reminderStores = (): Partial<ApplicationStores> =>
  ({
    getRemindersEnabled: { execute: jest.fn(() => Promise.resolve(true)) },
    setRemindersChoice: { execute: jest.fn(() => Promise.resolve(true)) },
  }) as unknown as Partial<ApplicationStores>;

const mountSettings = async (props: ProfileWebSettingsProps): Promise<ReturnType<typeof renderComponent>> => {
  const view = renderComponent(<ProfileWebSettings {...props} />, reminderStores());
  await act(async () => Promise.resolve());
  return view;
};

describe('ProfileWebSettings', () => {
  const settings = (): ProfileWebSettingsProps => ({
    language: 'en',
    onSetLanguage: jest.fn(),
    preference: 'system' as ProfileWebSettingsProps['preference'],
    onSetPreference: jest.fn(),
    themeId: 'pearl-white',
    onSetThemeId: jest.fn(),
    onSendFeedback: jest.fn(),
    onOpenHousehold: jest.fn(),
    onOpenDiet: jest.fn(),
    onOpenBlocked: jest.fn(),
    onDeleteAccount: jest.fn(),
  });

  afterEach(() => jest.restoreAllMocks());

  it('routes feedback, blocked users and account deletion to their handlers', async () => {
    const props = settings();
    const { root } = await mountSettings(props);

    pressByText(root, t().support.sendFeedback);
    pressByLabel(root, t().blocks.title);
    pressByLabel(root, t().settings.deleteAccount);

    expect(props.onSendFeedback).toHaveBeenCalledTimes(1);
    expect(props.onOpenBlocked).toHaveBeenCalledTimes(1);
    expect(props.onDeleteAccount).toHaveBeenCalledTimes(1);
  });

  it('opens the privacy policy and terms in the browser', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    const { root } = await mountSettings(settings());

    pressByLabel(root, t().settings.privacyPolicy);
    pressByLabel(root, t().settings.termsOfUse);

    expect(open).toHaveBeenCalledTimes(2);
    expect(open.mock.calls[0]?.[0]).not.toBe(open.mock.calls[1]?.[0]);
  });

  it('dims the feedback button while it is pressed', async () => {
    const { root } = await mountSettings(settings());

    const pressed = resolvePressStyles(root, { pressed: true }).map((s) => flatStyle(s).opacity);

    expect(pressed).toContain(opacities.pressedSubtle);
  });
});
