import { useStore } from 'zustand';
import { StoreStatus } from '@application/store/store-status';
import { useStores } from '@presentation/bootstrap/use-stores';

/** The viewer's private note on a recipe, or `null`: what this session last did to it, unless the server has answered since. */
export const useRecipeNote = (recipeId: string): string | null => {
  const { recipeDetailStore, recipeNoteStore } = useStores();
  const loaded = useStore(recipeDetailStore, (s) => {
    const detail = s.byId[recipeId];
    return detail?.status === StoreStatus.Loaded ? detail : null;
  });
  const edit = useStore(recipeNoteStore, (s) => s.edits[recipeId]);
  if (edit !== undefined && (loaded === null || edit.at >= loaded.fetchedAt)) return edit.text;
  return loaded?.myNote ?? null;
};
