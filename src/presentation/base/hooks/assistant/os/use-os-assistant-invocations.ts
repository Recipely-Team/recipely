import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { AppStateStatusValue } from '@infrastructure/constants/app-state-status';
import { AssistantView } from '@application/assistant/session/assistant-view';
import { CharConstants, ValueConstants } from '@core/constants';
import { OsIntentId } from '@domain/assistant/os/os-intent-id';
import { isStaleInvocation } from '@domain/assistant/os/is-stale-invocation';
import { InFlightInvocations } from '@domain/assistant/os/in-flight-invocations';
import type { OsIntentInvocation } from '@domain/assistant/os/os-intent-invocation';
import type { OsIntentLink } from '@presentation/navigation/os-intent-link-shape';
import { PendingOsIntent } from '@presentation/navigation/pending-os-intent';
import { useLocale } from '@presentation/i18n/use-locale';
import { useStores } from '@presentation/bootstrap/use-stores';
import { runOsRequest } from '@presentation/base/hooks/assistant/os/run-os-request';

/** What both roads carry, and all `perform` needs. */
type OsIntentRequest = OsIntentLink | OsIntentInvocation;

/**
 * Runs what Siri or a launcher shortcut asked for, once the app can answer.
 *
 * @remarks
 * - **Two roads, one destination.** An iOS App Intent runs code, so it leaves
 *   the request in the shared container and this drains a queue. An Android
 *   shortcut carries only an `Intent`, so its request arrives in the launch URL
 *   and waits in `PendingOsIntent`. Both end at the same registry, which is the
 *   one thing that knows how to run a word.
 * - **Mounted from the pill, after the global and reach hooks.** Effects inside
 *   a component run in order, so registering this last is what guarantees the
 *   fallback tier exists before the first invocation is dispatched. Called from
 *   somewhere else it would race the very handlers it needs.
 * - **Nothing runs while the app is in the background.** "Ask Recipely" does not
 *   open the app, so Siri launches it in the background and React Native mounts
 *   anyway. The intent queues its request and THEN asks "continue in Recipely?";
 *   draining on that mount ran the request before the user answered, and a "no"
 *   had nothing left to withdraw. A foreground launch starts `inactive` and then
 *   turns `active`, which the listener below drains on, so no launch is lost.
 * - **Draining is single-flight, and that is a correctness rule.** Reading the
 *   queue deliberately does not empty it, and an entry is only acknowledged
 *   once its action has finished — so a second drain entering while the first
 *   awaits a handler would find the same entry and run it twice. Returning to
 *   the app from the Siri overlay, Control Centre or a permission sheet raises
 *   `active` every time, so this is the ordinary case rather than the edge.
 * - **A stale request is acknowledged and never run.** A declined "continue in
 *   the app", or a process killed while that prompt was up, leaves its request
 *   behind; run on a later launch it is an action nobody asked for any more.
 *   `isStaleInvocation` draws the line.
 * - **A request is acknowledged whatever the outcome, and one failure does not
 *   strand the rest.** An unacknowledged entry is re-read and re-run on every
 *   launch, so a single bad request would otherwise become permanent; and an
 *   acknowledge that rejects at the native bridge must not abort the loop over
 *   the entries behind it.
 * - **`askRecipely` without an action does not go to the registry at all.** It
 *   carries a sentence rather than a word: the panel opens and the sentence
 *   becomes the first turn, which is exactly what would have happened had the
 *   user typed it. From a launcher shortcut there is no
 *   sentence — nothing asked for one — so the panel simply opens, which is the
 *   fastest way to the assistant a floury hand has. With a scoped token the
 *   native side answers the spoken form without opening anything, so this branch
 *   is the fallback — no token, no network — rather than the path.
 * - **An answered question can come back carrying an instruction.** When the
 *   native side asked the backend and was told to DRIVE the app, the
 *   `askRecipely` entry arrives with the action word it was given. So the action
 *   is read before the id: reading the id first sent that word to the assistant
 *   as if the user had typed it.
 * - **Both roads run the same three fields**, so there is one `perform` and not
 *   two. A link and a queue entry differ only in how they travelled.
 * - **The live subscription is groundwork.** Neither native module sends the
 *   event yet, so today every request arrives through the queue — on launch,
 *   or on the next foreground. The wiring is here so the running-app path costs
 *   nothing to switch on.
 */
export const useOsAssistantInvocations = (): void => {
  const { assistantActionRegistry: registry, osAssistant, assistantSessionStore } = useStores();
  const locale = useLocale();
  const isDraining = useRef(false);
  // One per mounted hook: the event and the drain both reach a request through this instance.
  const [inFlight] = useState(() => new InFlightInvocations());

  const perform = useCallback(
    async (request: OsIntentRequest): Promise<void> => {
      // The action decides, not the id — see "carrying an instruction" above.
      if (request.action !== null) {
        await runOsRequest(registry, { id: request.id, action: request.action, arg: request.arg });
        return;
      }
      if (request.id === OsIntentId.AskRecipely) {
        const { setView, sendText } = assistantSessionStore.getState();
        setView(AssistantView.Open);
        const question = request.arg ?? CharConstants.empty;
        if (question.length > ValueConstants.zero) sendText(question, locale);
      }
    },
    [assistantSessionStore, locale, registry],
  );

  const dispatch = useCallback(
    async (invocation: OsIntentInvocation): Promise<void> => {
      // Announced by the event while also queued: whichever road arrives second finds it claimed.
      if (!inFlight.claim(invocation.invocationId)) return;
      // Acknowledged whatever perform did; a failed acknowledge is swallowed so it cannot strand the queue.
      const acknowledge = (): Promise<void> => osAssistant.acknowledge(invocation.invocationId).catch(() => undefined);
      const work = isStaleInvocation(invocation, Date.now()) ? Promise.resolve() : perform(invocation);
      await work
        .then(acknowledge, async (failure: unknown) => {
          await acknowledge();
          throw failure;
        })
        .finally(() => inFlight.release(invocation.invocationId));
    },
    [inFlight, osAssistant, perform],
  );

  const drain = useCallback(async (): Promise<void> => {
    if (isDraining.current) return;
    isDraining.current = true;
    const drainQueue = async (): Promise<void> => {
      const link = PendingOsIntent.take();
      if (link !== null) {
        await perform(link);
      }

      for (const invocation of await osAssistant.pendingInvocations()) {
        await dispatch(invocation);
      }
    };
    // Unreadable queue: swallowed, the next foreground retries.
    await drainQueue()
      .catch(() => undefined)
      .finally(() => {
        isDraining.current = false;
      });
  }, [osAssistant, dispatch, perform]);

  useEffect(() => {
    if (AppState.currentState === AppStateStatusValue.active) void drain();

    const unsubscribe = osAssistant.subscribe((invocation) => {
      void dispatch(invocation);
    });

    const onAppState = (next: AppStateStatus): void => {
      if (next === AppStateStatusValue.active) void drain();
    };
    const appStateSubscription = AppState.addEventListener('change', onAppState);

    return () => {
      unsubscribe();
      appStateSubscription.remove();
    };
  }, [drain, dispatch, osAssistant]);
};
