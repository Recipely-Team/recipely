import type { Failure, Result } from '@shared-kernel/core';
import type { ChefLook } from '@domain/chef/chef-look';
import type { ChefLookRepositoryInterface } from '@domain/chef/chef-look-repository-interface';
import type { ChefWardrobeState } from '@domain/chef/chef-wardrobe-state';

/** Saves a new look; the backend refuses premium items without premium. */
export class SaveChefLookUseCase {
  constructor(private readonly repository: ChefLookRepositoryInterface) {}

  execute(look: ChefLook): Promise<Result<ChefWardrobeState, Failure>> {
    return this.repository.save(look);
  }
}
