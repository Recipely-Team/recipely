import { useCallback, useState } from 'react';
import { useStore } from 'zustand';
import { useFocusEffect } from 'expo-router';
import { useStores } from '@presentation/bootstrap/use-stores';
import { useUnblock } from '@presentation/base/hooks/community/use-unblock';

/** The viewer's blocked people, read again each time the page opens, and unblocking one of them. */
export const useBlockedPeople = () => {
  const { blocksStore } = useStores();
  const list = useStore(blocksStore, (s) => s.people);
  const load = useStore(blocksStore, (s) => s.load);
  const loadMore = useStore(blocksStore, (s) => s.loadMore);
  const { pendingId, unblock } = useUnblock();
  const [isPullRefreshing, setPullRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return {
    list,
    pendingId,
    unblock,
    isPullRefreshing,
    onRetry: () => void load(),
    onRefresh: (): void => {
      setPullRefreshing(true);
      void load().finally(() => setPullRefreshing(false));
    },
    onEndReached: () => void loadMore(),
  };
};
