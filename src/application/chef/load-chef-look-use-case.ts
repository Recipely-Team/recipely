import type { Result } from '@core/result/result';
import type { Failure } from '@core/failure';
import type { ChefLookRepositoryInterface } from '@domain/chef/chef-look-repository-interface';
import type { ChefWardrobeState } from '@domain/chef/chef-wardrobe-state';

/** The signed-in user's chef, as it should be drawn. */
export class LoadChefLookUseCase {
  constructor(private readonly repository: ChefLookRepositoryInterface) {}

  execute(): Promise<Result<ChefWardrobeState, Failure>> {
    return this.repository.load();
  }
}
