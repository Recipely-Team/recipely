import { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { CharConstants, ValueConstants } from '@core/constants';
import type { Failure } from '@core/failure';
import { ErrorMessageKey } from '@core/failure/error-message-key';
import type { Result } from '@core/result/result';
import type { HouseholdEntity } from '@domain/households/household-entity';
import type { HouseholdMember } from '@domain/households/household-member';
import { type RoutePaths } from '@presentation/base/constants/route-paths';
import { useStores } from '@presentation/bootstrap/use-stores';

interface InviteAnswer {
  code: string;
  attempt: number;
  result: Result<HouseholdMember[], Failure>;
}

/** What an invite says once the server answered that it cannot be used, whatever the reason. */
const isDead = (failure: Failure): boolean => failure.messageKey === ErrorMessageKey.householdInviteDead || failure.messageKey === ErrorMessageKey.householdFull;

/**
 * The invite somebody opened the page with (`?code=`) or typed, and who it leads to.
 *
 * @remarks
 * - **Asked only by somebody in no household**: anybody else has to leave theirs first.
 * - **An answer counts only for the code and the try it was asked for**; anything else reads as loading.
 * - **It lives in the address**, so a reload keeps the question and "Not now" really ends it.
 */
export const useHouseholdInvite = (household: HouseholdEntity | null, isKnown: boolean) => {
  const router = useRouter();
  const { householdStore } = useStores();
  const { code = CharConstants.empty } = useLocalSearchParams<{ code?: string }>();
  const [answer, setAnswer] = useState<InviteAnswer | null>(null);
  const [attempt, setAttempt] = useState<number>(ValueConstants.zero);
  const isOpen = isKnown && code.length > ValueConstants.zero && household?.isInvitedBy(code) !== true;
  const isAsked = isOpen && household === null;

  useEffect(() => {
    if (!isAsked) return;
    let isLive = true;
    void householdStore.getState().previewInvite(code).then((result) => {
      if (isLive) setAnswer({ code, attempt, result });
    });
    return () => {
      isLive = false;
    };
  }, [attempt, code, householdStore, isAsked]);

  const result = isAsked && answer !== null && answer.code === code && answer.attempt === attempt ? answer.result : null;
  return {
    code,
    /** An invite is on the page, answered or not. */
    isOpen,
    people: result?.ok === true ? result.value : null,
    failure: result?.ok === false ? result.failure : null,
    isDead: result?.ok === false && isDead(result.failure),
    open: (typed: string): void => {
      setAttempt((n) => n + ValueConstants.one);
      router.setParams<typeof RoutePaths.household>({ code: typed.trim() });
    },
    retry: (): void => setAttempt((n) => n + ValueConstants.one),
    /** The server refused the join; an invite that died meanwhile says so in place of the question. */
    refuse: (failure: Failure): boolean => {
      if (!isDead(failure)) return false;
      setAnswer({ code, attempt, result: { ok: false, failure } });
      return true;
    },
    close: (): void => router.setParams<typeof RoutePaths.household>({ code: undefined }),
  };
};
