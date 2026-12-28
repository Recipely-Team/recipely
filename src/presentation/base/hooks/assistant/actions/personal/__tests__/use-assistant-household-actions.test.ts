/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockNavigate = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ navigate: mockNavigate }) }));
const mockShare = jest.fn();
jest.mock('@presentation/base/hooks/household/use-share-household-invite', () => ({ useShareHouseholdInvite: () => mockShare }));

import { fakeHouseholdRepository } from '@application/__fixtures__/fake-household-repository';
import { householdStoreOf } from '@application/__fixtures__/household-store-of';
import { NetworkFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import { AssistantActionError } from '@domain/assistant/actions/assistant-action-error';
import { AssistantAction, type AssistantActionType } from '@domain/assistant/actions/assistant-action-type';
import { householdOfPeople } from '@domain/households/__fixtures__/household-of-people';
import type { HouseholdEntity } from '@domain/households/household-entity';
import { useAssistantHouseholdActions } from '@presentation/base/hooks/assistant/actions/personal/use-assistant-household-actions';
import { authStoreOf } from '@presentation/base/test-support/auth-store-of';
import { renderAssistantHook } from '@presentation/base/test-support/render-assistant-hook';
import { userOf } from '@presentation/base/test-support/user-of';

const setup = (household: HouseholdEntity | null, isSignedIn = true) => {
  const repo = fakeHouseholdRepository(household);
  const { registry } = renderAssistantHook(useAssistantHouseholdActions, { householdStore: householdStoreOf(repo), authStore: authStoreOf(isSignedIn ? userOf() : null) });
  return { repo, run: (action: AssistantActionType, arg?: string) => registry.run(action, arg) };
};

describe('useAssistantHouseholdActions', () => {
  beforeEach(() => jest.clearAllMocks());

  it('shares the invite there is', async () => {
    const { repo, run } = setup(householdOfPeople(['Cook']));
    expect(await run(AssistantAction.InviteToHousehold)).toMatchObject({ ok: true });
    expect(mockShare).toHaveBeenCalledWith('K7MP4QXR');
    expect(repo.start).not.toHaveBeenCalled();
  });

  it('starts a household for somebody in none, and makes a code when the last one expired', async () => {
    const none = setup(null);
    none.repo.start.mockResolvedValueOnce(ok(householdOfPeople(['Cook'])));
    expect(await none.run(AssistantAction.InviteToHousehold)).toMatchObject({ ok: true });
    const expired = setup(householdOfPeople(['Cook'], null));
    expired.repo.renewInvite.mockResolvedValueOnce(ok(householdOfPeople(['Cook'])));
    expect(await expired.run(AssistantAction.InviteToHousehold)).toMatchObject({ ok: true });
    expect(mockShare).toHaveBeenCalledTimes(2);
  });

  it('does not claim an invite was shared when there is none to share', async () => {
    const offline = fail(new NetworkFailure('offline'));
    const unread = setup(null);
    unread.repo.get.mockResolvedValueOnce(offline);
    expect(await unread.run(AssistantAction.InviteToHousehold)).toMatchObject({ ok: false, error: AssistantActionError.NotReady });
    const refused = setup(null);
    refused.repo.start.mockResolvedValueOnce(offline);
    expect(await refused.run(AssistantAction.InviteToHousehold)).toMatchObject({ ok: false, error: AssistantActionError.NotReady });
    expect(await setup(householdOfPeople(['A', 'B', 'C', 'D', 'E', 'F'])).run(AssistantAction.InviteToHousehold)).toMatchObject({ ok: false, error: AssistantActionError.HouseholdFull });
    expect(mockShare).not.toHaveBeenCalled();
  });

  it('opens an invite by its spoken code and waits for a yes', async () => {
    const { repo, run } = setup(householdOfPeople(['Ada']));
    expect(await run(AssistantAction.JoinHousehold, 'k7mp 4qxr')).toMatchObject({ ok: true, awaiting: true, title: 'Ada' });
    expect(mockNavigate).toHaveBeenCalledWith({ pathname: '/household', params: { code: 'K7MP4QXR' } });
    expect(repo.join).not.toHaveBeenCalled();
  });

  it('answers a code that leads nowhere, and a guest', async () => {
    const { repo, run } = setup(null);
    repo.previewInvite.mockResolvedValueOnce(fail(new NetworkFailure('offline')));
    expect(await run(AssistantAction.JoinHousehold, 'AAAA2222')).toMatchObject({ ok: false, error: AssistantActionError.NotFound });
    expect(await run(AssistantAction.JoinHousehold, ' ')).toMatchObject({ ok: false, error: AssistantActionError.NotFound });
    const guest = setup(null, false);
    expect(await guest.run(AssistantAction.JoinHousehold, 'AAAA2222')).toMatchObject({ error: AssistantActionError.SignedOut });
    expect(await guest.run(AssistantAction.InviteToHousehold)).toMatchObject({ error: AssistantActionError.SignedOut });
  });
});
