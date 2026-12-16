import type { RecipeSummaryEntity } from '@domain/recipes/recipe-summary-entity';
import type { CreatorProfileState } from '@application/creators/profile/creator-profile-state';
import type { PagedList } from '@application/store/paging/paged-list';
import type { useCreatorBlock } from '@presentation/app/creators/[userId]/hooks/use-creator-block';

/** View model returned by {@link useCreatorProfile} for /creators/[userId]. */
export interface UseCreatorProfileResult {
  profileState: CreatorProfileState;
  recipes: readonly RecipeSummaryEntity[];
  recipesState: PagedList<RecipeSummaryEntity>;
  /** The signed-in user looking at their own page: no follow button. */
  isOwnProfile: boolean;
  isFollowPending: boolean;
  /** Blocking this creator, and taking it back. */
  block: ReturnType<typeof useCreatorBlock>;
  isPullRefreshing: boolean;
  gridColumns: number;
  /** Saves / unsaves a recipe; a guest gets the sign-in prompt instead. */
  onToggleSave: (id: string) => void;
  /** Counts in the locale's compact notation ("12,4 B"). */
  formatCount: (value: number) => string;
  onRefresh: () => void;
  onEndReached: () => void;
  /** Follows / unfollows; a guest gets the sign-in prompt instead. */
  onToggleFollow: () => void;
  onShare: () => void;
  onOpenRecipe: (id: string) => void;
  onBack: () => void;
  promptVisible: boolean;
  promptMessage: string | undefined;
  onClosePrompt: () => void;
  onGoToSignIn: () => void;
}
