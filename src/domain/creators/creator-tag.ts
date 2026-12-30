import { Chars, fail, ok, type Result, ValueObject } from '@shared-kernel/core';
import { ValidationFailure } from '@core/failure';
import { DiagnosticMessage, FailureField } from '@core/failure/diagnostic-message';
import type { CreatorPlatformType } from '@domain/creators/creator-platform';
import { toCreatorPlatform } from '@domain/creators/to-creator-platform';
import { CreatorHandle } from '@domain/creators/creator-handle';

interface CreatorTagValue {
  readonly platform: CreatorPlatformType;
  readonly handle: CreatorHandle;
}


/**
 * One claimed account: a platform and a handle valid for it.
 *
 * @remarks
 * - **`create` takes the platform as a string** so a mapper can hand it a wire
 *   value: a platform this build has no word for fails here, and the mapper
 *   reads that as "no tag" rather than drawing a mark it cannot name.
 * - **Equality compares both halves** — the base class compares by `===`,
 *   which an object value never satisfies. `instagram/ada` and `tiktok/ada`
 *   are different accounts.
 */
export class CreatorTag extends ValueObject<CreatorTagValue> {
  private constructor(value: CreatorTagValue) {
    super(value);
  }

  static create(platform: string, handle: string): Result<CreatorTag, ValidationFailure> {
    const known = toCreatorPlatform(platform);
    if (known === null) {
      return fail(
        new ValidationFailure(DiagnosticMessage.creator.platformInvalid(platform), FailureField.creatorPlatform),
      );
    }
    const parsed = CreatorHandle.create(handle, known);
    if (!parsed.ok) return parsed;
    return ok(new CreatorTag({ platform: known, handle: parsed.value }));
  }

  get platform(): CreatorPlatformType {
    return this.value.platform;
  }

  /** The normalised handle, without `@`. */
  get handle(): string {
    return this.value.handle.value;
  }

  /** `@handle`, for the badge and the profile header. */
  get displayHandle(): string {
    return this.value.handle.display;
  }

  override equals(other: ValueObject<CreatorTagValue>): boolean {
    return (
      this.value.platform === other.value.platform &&
      this.value.handle.equals(other.value.handle)
    );
  }

  override toString(): string {
    return `${this.value.platform}${Chars.colon}${this.value.handle.value}`;
  }

}
