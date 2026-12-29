import { useRouter } from 'expo-router';
import { isBlank } from '@core/guards/type-guards';
import { StoreStatus } from '@application/store/store-status';
import { householdOf } from '@application/households/household-of';
import { AssistantAction } from '@domain/assistant/actions/assistant-action-type';
import { AssistantActionError } from '@domain/assistant/actions/assistant-action-error';
import type { AssistantActionResultType } from '@domain/assistant/actions/assistant-action-result';
import { inviteCodeCharacters } from '@domain/households/invite-code-characters';
import { RoutePaths } from '@presentation/base/constants/route-paths';
import { useAssistantAction } from '@presentation/base/hooks/assistant/actions/use-assistant-action';
import { useIsSignedIn } from '@presentation/base/hooks/auth/use-is-signed-in';
import { useShareHouseholdInvite } from '@presentation/base/hooks/household/use-share-household-invite';
import { useStores } from '@presentation/bootstrap/use-stores';
import { ValueConstants } from '@core/constants';

/**
 * "Invite my partner to our shopping list" and "join with this code", from any screen.
 *
 * @remarks
 * - **Inviting starts a household when there is none**: that shares nothing until somebody joins.
 * - **Joining only opens the question** — the other person's list becomes theirs too, so it waits for a yes.
 * - Leaving is the household page's own action: its sheet is where the yes is heard.
 */
export const useAssistantHouseholdActions = (): void => {
  const router = useRouter();
  const isSignedIn = useIsSignedIn();
  const { householdStore } = useStores();
  const share = useShareHouseholdInvite();

  useAssistantAction(AssistantAction.InviteToHousehold, async (): Promise<AssistantActionResultType> => {
    if (!isSignedIn) return { ok: false, error: AssistantActionError.SignedOut };
    const store = householdStore.getState();
    await store.load();
    if (householdStore.getState().state.status !== StoreStatus.Loaded) return { ok: false, error: AssistantActionError.NotReady };
    router.navigate(RoutePaths.household);
    const before = householdOf(householdStore.getState().state);
    if (before?.isFull() === true) return { ok: false, error: AssistantActionError.HouseholdFull };
    if (before === null) await store.start();
    else if (before.invite === null) await store.renewInvite();
    const invite = householdOf(householdStore.getState().state)?.invite ?? null;
    if (invite === null) return { ok: false, error: AssistantActionError.NotReady };
    share(invite.code);
    return { ok: true };
  });

  useAssistantAction(AssistantAction.JoinHousehold, async (arg?: string): Promise<AssistantActionResultType> => {
    if (!isSignedIn) return { ok: false, error: AssistantActionError.SignedOut };
    if (arg === undefined || isBlank(arg)) return { ok: false, error: AssistantActionError.NotFound };
    const code = inviteCodeCharacters(arg);
    const preview = await householdStore.getState().previewInvite(code);
    if (!preview.ok) return { ok: false, error: AssistantActionError.NotFound };
    router.navigate({ pathname: RoutePaths.household, params: { code } });
    const starter = preview.value[ValueConstants.zero];
    return { ok: true, awaiting: true, ...(starter === undefined ? {} : { title: starter.displayName }) };
  });
};
