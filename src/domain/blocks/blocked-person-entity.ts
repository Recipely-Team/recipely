import { BaseEntity } from '@core/entity/base-entity';
import type { BlockedPersonEntityProps } from '@domain/blocks/blocked-person-entity-props';
import { DiagnosticMessage } from '@core/failure/diagnostic-message';
import { fail, ok } from '@core/result/result-helpers';
import type { Result } from '@core/result/result';
import { ValidationFailure } from '@core/failure';
import { isBlank } from '@core/guards/type-guards';

/** Someone the viewer blocked, as the "Blocked people" list shows them. Its id is the user's id. */
export class BlockedPersonEntity extends BaseEntity<BlockedPersonEntityProps> {
  private constructor(props: BlockedPersonEntityProps) {
    super(props);
  }

  static create(props: BlockedPersonEntityProps): Result<BlockedPersonEntity, ValidationFailure> {
    if (isBlank(props.id)) return fail(new ValidationFailure(DiagnosticMessage.entity.blockedPerson.idRequired, 'id'));
    return ok(new BlockedPersonEntity(props));
  }

  get displayName(): string {
    return this.props.displayName;
  }

  get photoUrl(): string | null {
    return this.props.photoUrl;
  }
}
