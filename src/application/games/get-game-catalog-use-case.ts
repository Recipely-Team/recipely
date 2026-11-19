import type { Result } from '@core/result/result';
import type { Failure } from '@core/failure';
import type { GameCatalogItem } from '@domain/games/game-catalog-item';
import type { GameCatalogRepositoryInterface } from '@domain/games/game-catalog-repository-interface';

/** The games the hub lists, from the server's catalogue: a new game needs no app release. */
export class GetGameCatalogUseCase {
  constructor(private readonly catalog: GameCatalogRepositoryInterface) {}

  execute(): Promise<Result<readonly GameCatalogItem[], Failure>> {
    return this.catalog.list();
  }
}
