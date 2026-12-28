import { CharConstants } from '@core/constants';
import { dietProfileOf } from '@application/diet/diet-profile-of';
import { dietStore } from '@application/diet/diet-store';
import { AssistantModelNote } from '@application/assistant/actions/assistant-model-note';
import { AssistantAction } from '@domain/assistant/actions/assistant-action-type';
import { AssistantActionError } from '@domain/assistant/actions/assistant-action-error';
import type { AssistantActionResultType } from '@domain/assistant/actions/assistant-action-result';
import { AVOIDABLE_KINDS } from '@domain/diet/avoidable-kinds';
import { Diet } from '@domain/diet/diet';
import type { DietProfile } from '@domain/diet/diet-profile';
import { useAssistantAction } from '@presentation/base/hooks/assistant/actions/use-assistant-action';
import { resolveTargetName } from '@presentation/base/hooks/assistant/args/resolving/resolve-target-name';
import { useSignedInUserId } from '@presentation/base/hooks/auth/use-signed-in-user-id';

const DIETS = Object.values(Diet);

/**
 * "I'm vegetarian", "I'm allergic to peanuts", "I can have milk again": from any screen, signed in or not.
 *
 * @remarks
 * - **Read when asked, not subscribed**: this is mounted for the whole app.
 * - **Allowing a food the diet itself leaves out says so**, or the assistant would promise milk to a vegan.
 */
export const useAssistantDietActions = (): void => {
  const userId = useSignedInUserId();

  const change = async (next: (profile: DietProfile) => DietProfile): Promise<DietProfile> => {
    await dietStore.getState().hydrate();
    const changed = next(dietProfileOf(dietStore.getState().byPerson, userId));
    await dietStore.getState().save(userId, changed);
    return changed;
  };

  useAssistantAction(AssistantAction.SetDiet, async (arg?: string): Promise<AssistantActionResultType> => {
    const diet = resolveTargetName(arg ?? CharConstants.empty, DIETS);
    if (diet === null) return { ok: false, error: AssistantActionError.UnknownDiet };
    await change((profile) => profile.withDiet(diet));
    return { ok: true, title: diet };
  });

  useAssistantAction(AssistantAction.AvoidFood, async (arg?: string): Promise<AssistantActionResultType> => {
    const kind = resolveTargetName(arg ?? CharConstants.empty, AVOIDABLE_KINDS);
    if (kind === null) return { ok: false, error: AssistantActionError.UnknownFood };
    await change((profile) => profile.withAvoided(kind, true));
    return { ok: true, title: kind };
  });

  useAssistantAction(AssistantAction.AllowFood, async (arg?: string): Promise<AssistantActionResultType> => {
    const kind = resolveTargetName(arg ?? CharConstants.empty, AVOIDABLE_KINDS);
    if (kind === null) return { ok: false, error: AssistantActionError.UnknownFood };
    const profile = await change((before) => before.withAvoided(kind, false));
    return profile.leftOut().has(kind)
      ? { ok: true, title: kind, summary: AssistantModelNote.dietStillLeavesOut(kind, profile.diet) }
      : { ok: true, title: kind };
  });
};
