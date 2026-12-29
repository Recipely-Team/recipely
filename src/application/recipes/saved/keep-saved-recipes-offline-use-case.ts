import { ValueConstants } from '@core/constants';
import type { RecipeRepositoryInterface } from '@domain/recipes/recipe-repository-interface';

/** The most recently saved recipes; older ones get a copy when they are opened. */
const MAX_AHEAD = 50;

/** Fetches the saved recipes this device has no copy of, so they open without a connection. */
export class KeepSavedRecipesOfflineUseCase {
  constructor(private readonly repo: RecipeRepositoryInterface) {}

  execute(savedIds: readonly string[]): Promise<void> {
    return this.repo.keepOffline(savedIds.slice(ValueConstants.zero, MAX_AHEAD));
  }
}
