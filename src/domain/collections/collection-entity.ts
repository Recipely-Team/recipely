import { ValueConstants } from '@core/constants';
import { BaseEntity } from '@core/entity/base-entity';
import { ValidationFailure } from '@core/failure';
import { DiagnosticMessage } from '@core/failure/diagnostic-message';
import { isBlank } from '@core/guards/type-guards';
import type { Result } from '@core/result/result';
import { fail, ok } from '@core/result/result-helpers';
import type { CollectionEntityProps } from '@domain/collections/collection-entity-props';
import type { CollectionName } from '@domain/collections/collection-name';

/**
 * A folder of the viewer's saved recipes.
 *
 * @remarks
 * - **It holds saved recipes only.** Filing a recipe saves it; unsaving takes it out of every collection.
 * - **A name matches ignoring case** (`isNamed`), the way the server keeps names unique.
 */
export class CollectionEntity extends BaseEntity<CollectionEntityProps> {
  private constructor(props: CollectionEntityProps) {
    super(props);
  }

  static create(props: CollectionEntityProps): Result<CollectionEntity, ValidationFailure> {
    if (isBlank(props.id)) return fail(new ValidationFailure(DiagnosticMessage.entity.collection.idRequired, 'id'));
    if (isBlank(props.name)) return fail(new ValidationFailure(DiagnosticMessage.entity.collection.nameRequired, 'name'));
    return ok(new CollectionEntity(props));
  }

  get name(): string {
    return this.props.name;
  }

  get recipeCount(): number {
    return this.props.recipeCount;
  }

  get covers(): readonly string[] {
    return this.props.covers;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  /** The same collection with `delta` recipes more (or fewer); a count never goes below zero. */
  withCountChangedBy(delta: number): CollectionEntity {
    return new CollectionEntity({ ...this.props, recipeCount: Math.max(ValueConstants.zero, this.props.recipeCount + delta) });
  }

  /** Whether this is the collection called `name`, ignoring case — "desserts" finds "Desserts". */
  isNamed(name: CollectionName): boolean {
    return this.props.name.toLowerCase() === name.value.toLowerCase();
  }
}
