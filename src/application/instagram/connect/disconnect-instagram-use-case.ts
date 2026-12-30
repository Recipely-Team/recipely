import type { Failure, Result } from '@shared-kernel/core';
import type { InstagramRepositoryInterface } from '@domain/instagram/instagram-repository-interface';

/** Unlinks the account; rules and history are kept, and stop. */
export class DisconnectInstagramUseCase {
  constructor(private readonly repo: InstagramRepositoryInterface) {}

  execute(): Promise<Result<void, Failure>> {
    return this.repo.disconnect();
  }
}
