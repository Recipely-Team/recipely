import type { ContentKindType } from '@domain/recipes/contents/content-kind';
import type { SwapKeyType } from '@domain/diet/swaps/swap-key';

/** One ingredient line holding something the person avoids. */
export interface DietFinding {
  /** 0-based position in the recipe's `ingredients`. */
  readonly line: number;
  /** Only the kinds this person avoids. */
  readonly kinds: readonly ContentKindType[];
  /** What to use instead; none of these holds anything the person avoids. */
  readonly swaps: readonly SwapKeyType[];
}
