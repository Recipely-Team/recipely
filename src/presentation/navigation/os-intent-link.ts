import { CharConstants } from '@core/constants';
import { isOsReachableAction } from '@domain/assistant/os/is-os-reachable-action';
import { OsIntentId } from '@domain/assistant/os/os-intent-id';
import type { OsIntentIdType } from '@domain/assistant/os/os-intent-id';
import type { OsIntentLink } from '@presentation/navigation/os-intent-link-shape';

const LINK_PATH = 'assistant/run';
/** `recipely:`, `recipely-dev:` — whichever variant this build answers to. */
const SCHEME = /^[a-z][a-z0-9+.-]*:(?=\/)/i;
const ID_PARAM = 'id';
const ACTION_PARAM = 'action';
const ARG_PARAM = 'arg';

const OS_INTENT_IDS = new Set<string>(Object.values(OsIntentId));

const isOsIntentId = (value: string): value is OsIntentIdType => OS_INTENT_IDS.has(value);

/**
 * The query string of a path whose route is exactly the intent link.
 *
 * expo-router hands `redirectSystemPath` the URL as the system delivered it,
 * scheme included (`recipely://assistant/run?…`), and `assistant` is then the
 * host rather than a folder. The scheme and the outer slashes come off before
 * comparing. The path is MATCHED, not
 * searched: `includes('assistant/run')` would have accepted a recipe whose id
 * happened to contain the phrase.
 */
const queryOf = (path: string): string | null => {
  const [route, ...rest] = path.split(CharConstants.questionMark);
  const normalised = (route ?? CharConstants.empty).replace(SCHEME, CharConstants.empty).replace(/^\/+|\/+$/g, CharConstants.empty);
  if (normalised !== LINK_PATH) return null;
  return rest.join(CharConstants.questionMark);
};

/**
 * Reads the deep link an Android shortcut opens the app with.
 *
 * @remarks
 * - **Android and iOS arrive by different roads, on purpose.** An iOS App Intent
 *   runs code, so it writes the request into the shared container and the app
 *   drains a queue. An Android shortcut only carries an `Intent`, and nothing of
 *   ours runs before the launcher fires it — so the request travels in the URL.
 *   Both roads end at the same registry.
 * - **The id is required and the action is not.** The open-ended entry has no
 *   action at all: it carries a sentence for the assistant to interpret, and a
 *   link that spelled its absent action as the text `null` would be asking the
 *   registry to run a word called "null".
 * - **A word this build does not know is refused here.** A shortcut pinned to
 *   the launcher outlives the version that created it: a user who pinned one
 *   last year can tap it after an update that renamed the action. That has to
 *   land the app on a screen, not dispatch a word nothing answers. So is a word
 *   the OS may not send at all — `confirm`, `cancel` — because any app on the
 *   phone can fire this link (see `isOsReachableAction`).
 */
export function parseOsIntentLink(path: string): OsIntentLink | null {
  const query = queryOf(path);
  if (query === null) return null;

  const params = new URLSearchParams(query);
  const id = params.get(ID_PARAM);
  if (id === null || !isOsIntentId(id)) return null;

  const action = params.get(ACTION_PARAM);
  if (action !== null && !isOsReachableAction(action)) return null;

  const arg = params.get(ARG_PARAM);
  return {
    id,
    action,
    arg: arg === null || arg === CharConstants.empty ? null : arg,
  };
}
