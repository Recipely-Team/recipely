import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useStore } from 'zustand';
import type { Failure } from '@shared-kernel/core';
import { StoreStatus } from '@application/store/store-status';
import { householdOf } from '@application/households/household-of';
import { useHouseholdInvite } from '@presentation/app/household/hooks/use-household-invite';
import type { HouseholdQuestion } from '@presentation/app/household/model/household-question';
import { HouseholdQuestionKind } from '@presentation/app/household/model/household-question-kind';
import { ListState } from '@presentation/base/hooks/assistant/args/describing/list-state';
import { startBeat } from '@presentation/base/hooks/household/start-beat';
import { showErrorToast } from '@presentation/base/feedback/show-toast';
import { useStores } from '@presentation/bootstrap/use-stores';

/**
 * The household page's state: the household read again on each visit, the invite in the address, and
 * the question open before leaving or taking somebody out.
 */
export const useHouseholdPage = () => {
  const { householdStore } = useStores();
  const state = useStore(householdStore, (s) => s.state);
  const load = useStore(householdStore, (s) => s.load);
  const [question, setQuestion] = useState<HouseholdQuestion | null>(null);
  const [isPending, setPending] = useState(false);
  const household = householdOf(state);
  const invite = useHouseholdInvite(household, state.status === StoreStatus.Loaded);

  useFocusEffect(
    useCallback(() => {
      void load();
      // Whoever takes the invite shows up while this page is open.
      return startBeat(() => {
        if (householdOf(householdStore.getState().state) !== null) void load();
      });
    }, [householdStore, load]),
  );

  const run = async (change: Promise<Failure | null>, onRefused: (failure: Failure) => boolean = () => false): Promise<boolean> => {
    setPending(true);
    const failure = await change;
    setPending(false);
    if (failure !== null && !onRefused(failure)) showErrorToast(failure);
    return failure === null;
  };

  return {
    state,
    household,
    /** For the assistant: whether the names it reads are all there. */
    listState: state.status === StoreStatus.Loaded ? ListState.Ready : state.status === StoreStatus.Error ? ListState.Failed : ListState.Loading,
    invite,
    question,
    isPending,
    retry: () => void load(),
    start: () => void run(householdStore.getState().start()),
    renew: () => void run(householdStore.getState().renewInvite()),
    join: async (): Promise<void> => {
      if (await run(householdStore.getState().join(invite.code), invite.refuse)) invite.close();
      // Refused because they are in one already, on another device: show it.
      else void load();
    },
    ask: setQuestion,
    closeQuestion: () => setQuestion(null),
    answerQuestion: async (): Promise<void> => {
      if (question === null) return;
      const store = householdStore.getState();
      await run(question.kind === HouseholdQuestionKind.Leave ? store.leave() : store.removeMember(question.person.userId));
      setQuestion(null);
    },
  };
};
