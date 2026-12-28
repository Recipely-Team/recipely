import type { DietProfile } from '@domain/diet/diet-profile';

export interface GenerateRecipeInput {
  prompt: string;
  /** What the cook leaves out; absent when they have no diet or took it out of this request. */
  diet?: DietProfile;
}
