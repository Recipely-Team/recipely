import { useEffect } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { isString, Numbers, Patterns } from '@shared-kernel/core';
import { useStores } from '@presentation/bootstrap/use-stores';

/**
 * A recipe opened from a creator's Instagram DM (`/recipes/<id>?dm=<sendId>`):
 * reports the open once and remembers the arrival, so a save that follows —
 * even after signing in — counts for the creator's stats. Anything that is
 * not a UUID is ignored.
 */
export const useDmArrival = (recipeId: string): void => {
  const { dm } = useLocalSearchParams<{ dm?: string }>();
  const { dmArrivalStore } = useStores();
  const sendId = isString(dm) && Patterns.uuid.test(dm) ? dm : null;

  useEffect(() => {
    if (sendId !== null && recipeId.length > Numbers.zero) dmArrivalStore.getState().arrive(recipeId, sendId);
  }, [dmArrivalStore, recipeId, sendId]);
};
