import { ValueConstants } from '@core/constants';
import type { AssistantActionRegistry } from '@application/assistant/actions/assistant-action-registry';
import { AssistantAction, type AssistantActionType } from '@domain/assistant/actions/assistant-action-type';
import { AssistantActionError } from '@domain/assistant/actions/assistant-action-error';
import type { AssistantActionResultType } from '@domain/assistant/actions/assistant-action-result';
import { OsIntentId, type OsIntentIdType } from '@domain/assistant/os/os-intent-id';

/** Longer than a hop inside the app: a cold start still has the recipe to download. */
const RECIPE_ARRIVAL_TIMEOUT_MS = 15_000;
const NOT_READY_ATTEMPTS = 8;
const NOT_READY_PAUSE_MS = 750;

/** Requests about one recipe, which the phone names by id and only the recipe's own screen can answer. */
const ABOUT_ONE_RECIPE: readonly OsIntentIdType[] = [
  OsIntentId.SaveRecipe,
  OsIntentId.LikeRecipe,
  OsIntentId.ReadIngredients,
];

interface OsActionRequest {
  readonly id: OsIntentIdType;
  readonly action: AssistantActionType;
  readonly arg: string | null;
}

/**
 * Runs an action the phone's assistant asked for, with nobody there to retry it.
 *
 * @remarks
 * - **A recipe arrives as an id, and lists answer to names.** "Save a recipe"
 *   reached the feed's handler, which looked the id up among the names on
 *   screen, declined, and the request died in silence. The recipe is opened
 *   first, and its own screen — which needs no argument — does the rest.
 * - **`not_ready` is waited out.** In a conversation the model hears it and asks
 *   again; Siri and Gemini have already left. It means nothing happened yet, so
 *   running it again cannot do the thing twice.
 */
export async function runOsRequest(
  registry: AssistantActionRegistry,
  { id, action, arg }: OsActionRequest,
): Promise<AssistantActionResultType> {
  if (arg === null || !ABOUT_ONE_RECIPE.includes(id)) return runWhenReady(registry, action, arg ?? undefined);

  // Reading the ingredients is the one word only a recipe's own screen answers.
  const arrival = registry.waitForNextScreenHandler(AssistantAction.ReadIngredients, RECIPE_ARRIVAL_TIMEOUT_MS);
  const opened = await registry.run(AssistantAction.OpenRecipe, arg);
  if (!opened.ok) return opened;
  if (!(await arrival)) return { ok: false, error: AssistantActionError.ScreenDidNotOpen };
  return runWhenReady(registry, action);
}

async function runWhenReady(
  registry: AssistantActionRegistry,
  action: AssistantActionType,
  arg?: string,
): Promise<AssistantActionResultType> {
  let result = await registry.run(action, arg);
  for (let left = NOT_READY_ATTEMPTS; left > ValueConstants.zero && result.error === AssistantActionError.NotReady; left -= ValueConstants.one) {
    await new Promise((resolve) => setTimeout(resolve, NOT_READY_PAUSE_MS));
    result = await registry.run(action, arg);
  }
  return result;
}
