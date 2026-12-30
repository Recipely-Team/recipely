import { Entity, fail, isBlank, ok, type Result } from '@shared-kernel/core';
import type { CookedPhotoEntityProps } from '@domain/cooked-photos/cooked-photo-entity-props';
import { DiagnosticMessage } from '@core/failure/diagnostic-message';
import { ValidationFailure } from '@core/failure';

/** A photo someone took of the dish they cooked from a recipe. It carries no text: comments hold that. */
export class CookedPhotoEntity extends Entity<CookedPhotoEntityProps> {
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
