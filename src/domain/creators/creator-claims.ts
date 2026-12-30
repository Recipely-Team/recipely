import { fail, Numbers, ok, type Result, ValueObject } from '@shared-kernel/core';
import { ValidationFailure } from '@core/failure';
import { DiagnosticMessage } from '@core/failure/diagnostic-message';
import type { CreatorPlatformType } from '@domain/creators/creator-platform';
import { comparePlatforms } from '@domain/creators/compare-platforms';
import type { CreatorClaim } from '@domain/creators/creator-claim';
import type { CreatorTag } from '@domain/creators/creator-tag';

const ordered = (claims: readonly CreatorClaim[]): readonly CreatorClaim[] =>
  [...claims].sort((a, b) => comparePlatforms(a.tag.platform, b.tag.platform));

/**
 * The signed-in user's creator claims — at most one per platform, each
 * reviewed on its own.
 *
 * @remarks
 * - **Absent is "none".** A platform with no claim simply has no entry; there
 *   is no `none` claim to hold.
 * - **One per platform, enforced here.** A second claim for a platform is
 *   refused by `create`, and `with` replaces the platform's claim rather than
 *   adding beside it.
 * - **A creator is a user with at least one approved claim**; a second
 *   approved platform changes nothing about that.
 * - **Immutable.** `with` / `without` return new collections.
 */
export class CreatorClaims extends ValueObject<readonly CreatorClaim[]> {
  private constructor(value: readonly CreatorClaim[]) {
    super(value);
  }

  static create(claims: readonly CreatorClaim[]): Result<CreatorClaims, ValidationFailure> {
    const seen = new Set<CreatorPlatformType>();
    for (const claim of claims) {
      if (seen.has(claim.tag.platform)) {
        return fail(new ValidationFailure(DiagnosticMessage.creator.duplicatePlatform(claim.tag.platform)));
      }
      seen.add(claim.tag.platform);
    }
    return ok(new CreatorClaims(ordered(claims)));
  }

  static empty(): CreatorClaims {
    return new CreatorClaims([]);
  }

  /** Every claim, Instagram first. */
  get all(): readonly CreatorClaim[] {
    return this.value;
  }

  get isEmpty(): boolean {
    return this.value.length === Numbers.zero;
  }

  /** At least one platform approved — the Profile badge's rule. */
  get isCreator(): boolean {
    return this.value.some((claim) => claim.isApproved);
  }

  /** The approved accounts, Instagram first. */
  approvedTags(): readonly CreatorTag[] {
    return this.value.filter((claim) => claim.isApproved).map((claim) => claim.tag);
  }

  /** The claim for `platform`, or `null` when there is none. */
  forPlatform(platform: CreatorPlatformType): CreatorClaim | null {
    return this.value.find((claim) => claim.tag.platform === platform) ?? null;
  }

  /** These claims with `claim` in place of its platform's previous one. */
  with(claim: CreatorClaim): CreatorClaims {
    return new CreatorClaims(ordered([...this.others(claim.tag.platform), claim]));
  }

  /** These claims with `platform`'s removed. */
  without(platform: CreatorPlatformType): CreatorClaims {
    return new CreatorClaims(this.others(platform));
  }

  override equals(other: ValueObject<readonly CreatorClaim[]>): boolean {
    const theirs = other.value;
    return theirs.length === this.value.length && this.value.every((claim, index) => {
      const their = theirs[index];
      return their !== undefined && claim.equals(their);
    });
  }

  private others(platform: CreatorPlatformType): readonly CreatorClaim[] {
    return this.value.filter((claim) => claim.tag.platform !== platform);
  }
}
