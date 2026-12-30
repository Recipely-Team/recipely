import type { Failure } from '@shared-kernel/core';
import type { PickPhase } from '@presentation/base/widgets/diary/add-food/list/pick-phase';

/** Which face the pick step's list area shows. */
export type ListPhaseType =
  | { phase: typeof PickPhase.Loading }
  | { phase: typeof PickPhase.Error; failure: Failure }
  | { phase: typeof PickPhase.Empty }
  | { phase: typeof PickPhase.Ready };
