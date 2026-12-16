import { BaseEntity } from '@core/entity/base-entity';
import type { CookedPhotoEntityProps } from '@domain/cooked-photos/cooked-photo-entity-props';
import { DiagnosticMessage } from '@core/failure/diagnostic-message';
import { fail, ok } from '@core/result/result-helpers';
import type { Result } from '@core/result/result';
import { ValidationFailure } from '@core/failure';
import { isBlank } from '@core/guards/type-guards';

/** A photo someone took of the dish they cooked from a recipe. It carries no text: comments hold that. */
export class CookedPhotoEntity extends BaseEntity<CookedPhotoEntityProps> {
  private constructor(props: CookedPhotoEntityProps) {
    super(props);
  }

  static create(props: CookedPhotoEntityProps): Result<CookedPhotoEntity, ValidationFailure> {
    if (isBlank(props.id)) return fail(new ValidationFailure(DiagnosticMessage.entity.cookedPhoto.idRequired, 'id'));
    if (isBlank(props.url)) return fail(new ValidationFailure(DiagnosticMessage.entity.cookedPhoto.urlRequired, 'url'));
    if (isBlank(props.cookId)) return fail(new ValidationFailure(DiagnosticMessage.entity.cookedPhoto.cookIdRequired, 'cookId'));
    return ok(new CookedPhotoEntity(props));
  }

  get url(): string {
    return this.props.url;
  }

  get cookId(): string {
    return this.props.cookId;
  }

  get cookDisplayName(): string {
    return this.props.cookDisplayName;
  }

  get cookPhotoUrl(): string | null {
    return this.props.cookPhotoUrl;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  /** Whether `userId` added this photo — a guest (`null`) never did. */
  isCookedBy(userId: string | null): boolean {
    return userId !== null && this.props.cookId === userId;
  }
}
