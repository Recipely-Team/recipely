import type { ContentKindType } from '@domain/recipes/contents/content-kind';
import type { DietCheckStatus } from '@domain/diet/diet-check-status';
import type { DietFinding } from '@domain/diet/diet-finding';

/** A recipe read against a diet: `DietProfile.check`'s answer. */
export type DietCheck =
  | { readonly status: typeof DietCheckStatus.NotAsked | typeof DietCheckStatus.Unread | typeof DietCheckStatus.NothingFound }
  | {
      readonly status: typeof DietCheckStatus.Found;
      /** Every avoided kind found, once each. */
      readonly kinds: readonly ContentKindType[];
      readonly findings: readonly DietFinding[];
    };
