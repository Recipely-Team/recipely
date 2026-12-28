/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockParams: { code?: string | undefined } = {};
const mockSetParams = jest.fn((next: { code?: string | undefined }) => void Object.assign(mockParams, next));
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: () => true, setParams: mockSetParams }),
  useLocalSearchParams: () => ({ ...mockParams }),
  usePathname: () => '/household',
  useFocusEffect: (callback: () => void) => {
    jest.requireActual<typeof import('react')>('react').useEffect(callback, [callback]);
  },
}));
const mockErrorToast = jest.fn();
jest.mock('@presentation/base/feedback/show-toast', () => ({ showSuccessToast: jest.fn(), showErrorToast: (failure: unknown) => mockErrorToast(failure) }));
jest.mock('@expo/vector-icons/Ionicons', () => () => null);

import { AppState, Share } from 'react-native';
import { act } from 'react-test-renderer';
import { fakeHouseholdRepository } from '@application/__fixtures__/fake-household-repository';
import { householdStoreOf } from '@application/__fixtures__/household-store-of';
import { AssistantActionRegistry } from '@application/assistant/actions/assistant-action-registry';
import { NetworkFailure, NotFoundFailure } from '@core/failure';
import { ErrorMessageKey } from '@core/failure/error-message-key';
import { fail, ok } from '@core/result/result-helpers';
import { AssistantAction } from '@domain/assistant/actions/assistant-action-type';
import { householdOfPeople } from '@domain/households/__fixtures__/household-of-people';
import type { HouseholdEntity } from '@domain/households/household-entity';
import { HouseholdScreen } from '@presentation/app/household';
import { authStoreOf } from '@presentation/base/test-support/auth-store-of';
import { pressByLabel, pressByText, renderComponent, resolvePressStyles, textContent, typeIntoLabel } from '@presentation/base/test-support/render-component';
import { userOf } from '@presentation/base/test-support/user-of';
import { t } from '@presentation/i18n';

const VIEWER = 'user-1';
const offline = new NetworkFailure('offline');
const dead = new NotFoundFailure('gone', ErrorMessageKey.householdInviteDead);
const settle = () => act(async () => undefined);

const mount = async (household: HouseholdEntity | null, code?: string) => {
  mockParams.code = code;
  const repo = fakeHouseholdRepository(household);
  repo.previewInvite.mockResolvedValue(ok([{ userId: '', displayName: 'Ada', photoUrl: null }, { userId: '', displayName: 'Ben', photoUrl: null }]));
  const registry = new AssistantActionRegistry();
  const stores = { householdStore: householdStoreOf(repo), authStore: authStoreOf(userOf('Cook')), assistantActionRegistry: registry };
  const { root, renderer } = renderComponent(<HouseholdScreen />, stores);
  await settle();
  const press = async (text: string) => {
    pressByText(root, text);
    await settle();
  };
  const sheet = () => root.find((node) => typeof node.props['onConfirm'] === 'function' && node.props['title'] !== undefined);
  return { repo, root, renderer, registry, press, sheet, text: () => textContent(root).join('\n') };
};

/** A household the viewer began. */
const sharedWith = (...others: string[]) => householdOfPeople(['Cook', ...others], undefined, VIEWER);

describe('HouseholdScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockParams.code = undefined;
  });

  it('starts a household for somebody in none, and shows the invite', async () => {
    const { repo, press, text } = await mount(null);
    expect(text()).toContain(t().household.startBody);
    repo.start.mockResolvedValueOnce(ok(sharedWith()));
    await press(t().household.start);
    expect(text()).toContain('K7MP-4QXR');
    expect(text()).toContain('January 4');
  });

  // Waiting beside each other for the partner to join, the screen kept showing one person.
  it('shows somebody who takes the invite while the page is open', async () => {
    jest.useFakeTimers();
    Object.assign(AppState, { currentState: 'active' });
    const { repo, renderer, text } = await mount(sharedWith());
    repo.get.mockResolvedValue(ok(sharedWith('Ada')));
    await act(async () => jest.advanceTimersByTime(5_000));
    expect(text()).toContain('Ada');
    const calls = repo.get.mock.calls.length;
    act(() => renderer.unmount());
    jest.advanceTimersByTime(20_000);
    expect(repo.get).toHaveBeenCalledTimes(calls);
    jest.useRealTimers();
  });

  it('puts a typed code in the address, and nothing for an empty field', async () => {
    const { root, press } = await mount(null);
    act(() => (root.findAll((node) => typeof node.props['onSubmitEditing'] === 'function')[0]?.props['onSubmitEditing'] as () => void)());
    expect(mockSetParams).not.toHaveBeenCalled();
    typeIntoLabel(root, t().household.codeLabel, ' k7mp-4qxr ');
    await press(t().household.join);
    expect(mockSetParams).toHaveBeenCalledWith({ code: 'k7mp-4qxr' });
  });

  it('shares nothing until "Join" is pressed on an opened invite', async () => {
    const { repo, press, text } = await mount(null, 'K7MP4QXR');
    expect(text()).toContain(t().household.joinQ.replace('{name}', 'Ada'));
    expect(text()).toContain('Ada and Ben');
    expect(repo.join).not.toHaveBeenCalled();
    repo.join.mockResolvedValueOnce(ok(sharedWith('Ada')));
    await press(t().household.join);
    expect(repo.join).toHaveBeenCalledWith('K7MP4QXR');
    expect(mockSetParams).toHaveBeenCalledWith({ code: undefined });
    expect(text()).toContain(t().household.people.replace('{n}', '2'));
  });

  it('"Not now" takes the invite out of the address', async () => {
    const { repo, press } = await mount(null, 'K7MP4QXR');
    await press(t().household.notNow);
    expect(mockSetParams).toHaveBeenCalledWith({ code: undefined });
    expect(repo.join).not.toHaveBeenCalled();
  });

  it('joins on a spoken yes', async () => {
    const { repo, registry } = await mount(null, 'K7MP4QXR');
    await act(async () => void (await registry.run(AssistantAction.Confirm)));
    expect(repo.join).toHaveBeenCalledTimes(1);
  });

  it('says an invite is over, also when it ends between the question and the tap', async () => {
    const { repo, press, text } = await mount(null, 'K7MP4QXR');
    repo.join.mockResolvedValueOnce(fail(dead));
    await press(t().household.join);
    expect(text()).toContain(t().errors.householdInviteDead.title);
    expect(text()).toContain(t().household.start);
    expect(mockErrorToast).not.toHaveBeenCalled();
  });

  it('keeps the question and says why when joining fails, and offers a retry when the invite could not be read', async () => {
    const asked = await mount(null, 'K7MP4QXR');
    asked.repo.join.mockResolvedValueOnce(fail(offline));
    await asked.press(t().household.join);
    expect(mockErrorToast).toHaveBeenCalledWith(offline);
    expect(asked.text()).toContain(t().household.joinBody);

    mockParams.code = 'BBBB2222';
    const repo = fakeHouseholdRepository(null);
    repo.previewInvite.mockResolvedValueOnce(fail(offline)).mockResolvedValue(ok([{ userId: '', displayName: 'Ada', photoUrl: null }]));
    const { root } = renderComponent(<HouseholdScreen />, { householdStore: householdStoreOf(repo), authStore: authStoreOf(userOf('Cook')) });
    await settle();
    pressByText(root, t().errors.retry);
    await settle();
    expect(textContent(root).join('\n')).toContain(t().household.joinQ.replace('{name}', 'Ada'));
  });

  it('tells somebody already in a household to leave it first, but not for their own invite', async () => {
    const other = await mount(sharedWith('Ada'), 'AAAA2222');
    expect(other.text()).toContain(t().errors.householdTaken.title);
    expect(other.repo.previewInvite).not.toHaveBeenCalled();
    const own = await mount(sharedWith('Ada'), 'k7mp-4qxr');
    expect(own.text()).not.toContain(t().errors.householdTaken.title);
  });

  it('asks before removing somebody, and only the person who began it can', async () => {
    const { repo, root, sheet } = await mount(sharedWith('Ada'));
    pressByLabel(root, t().household.remove.replace('{name}', 'Ada'));
    expect(sheet().props['title']).toBe(t().household.removeQ.replace('{name}', 'Ada'));
    expect(repo.removeMember).not.toHaveBeenCalled();
    act(() => (sheet().props['onClose'] as () => void)());
    pressByLabel(root, t().household.remove.replace('{name}', 'Ada'));
    await act(async () => (sheet().props['onConfirm'] as () => void)());
    expect(repo.removeMember).toHaveBeenCalledWith('u2');

    const guest = await mount(householdOfPeople(['Ada', 'Ben']));
    expect(guest.root.findAll((node) => node.props['accessibilityLabel'] === t().household.remove.replace('{name}', 'Ben'))).toHaveLength(0);
  });

  it('leaves only after a yes, spoken or tapped, and says so when it could not', async () => {
    const { repo, registry, sheet, text } = await mount(sharedWith('Ada'));
    await act(async () => void (await registry.run(AssistantAction.LeaveHousehold)));
    expect(sheet().props['title']).toBe(t().household.leaveQ);
    expect(repo.leave).not.toHaveBeenCalled();
    repo.leave.mockResolvedValueOnce(fail(offline));
    await act(async () => void (await registry.run(AssistantAction.Confirm)));
    expect(mockErrorToast).toHaveBeenCalledWith(offline);
    expect(text()).toContain(t().household.leave);
    await act(async () => void (await registry.run(AssistantAction.LeaveHousehold)));
    await act(async () => void (await registry.run(AssistantAction.Confirm)));
    expect(text()).toContain(t().household.startTitle);
    expect(await registry.run(AssistantAction.LeaveHousehold)).toMatchObject({ ok: false });
  });

  it('shares the code with its link, and makes a new one', async () => {
    const share = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction', activityType: undefined });
    const { repo, root, press } = await mount(sharedWith('Ada'));
    await press(t().household.share);
    expect(share.mock.calls[0]?.[0]).toMatchObject({ message: expect.stringMatching(/K7MP-4QXR[\s\S]*\/household\?code=K7MP4QXR/) });
    await press(t().household.renew);
    expect(repo.renewInvite).toHaveBeenCalledTimes(1);
    expect(resolvePressStyles(root, { pressed: true }).length).toBeGreaterThan(0);
  });

  it('says a household is full, and offers a code when the last one expired', async () => {
    const full = await mount(householdOfPeople(['A', 'B', 'C', 'D', 'E', 'F']));
    expect(full.text()).toContain(t().household.full.replace('{n}', '6'));
    const expired = await mount(householdOfPeople(['Cook'], null));
    await expired.press(t().household.renew);
    expect(expired.repo.renewInvite).toHaveBeenCalledTimes(1);
  });

  it('offers a retry when the household did not load', async () => {
    const repo = fakeHouseholdRepository(null);
    repo.get.mockResolvedValueOnce(fail(offline));
    const { root } = renderComponent(<HouseholdScreen />, { householdStore: householdStoreOf(repo), authStore: authStoreOf(userOf('Cook')) });
    await settle();
    pressByText(root, t().errors.retry);
    await settle();
    expect(textContent(root)).toContain(t().household.startTitle);
  });

  it('can be read out: the people, or whose invite it is', async () => {
    const home = await mount(sharedWith('Ada'));
    expect(home.registry.screenReading).toContain('Ada');
    expect(home.registry.screenContext).toContain('household=Cook, Ada');
    const asked = await mount(null, 'K7MP4QXR');
    expect(asked.registry.screenReading).toContain(t().household.joinBody);
    expect(asked.registry.screenContext).toContain('waiting for a yes');
  });
});
