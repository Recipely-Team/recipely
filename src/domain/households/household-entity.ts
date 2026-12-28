import { ValueConstants } from '@core/constants';
import { BaseEntity } from '@core/entity/base-entity';
import { ValidationFailure } from '@core/failure';
import { DiagnosticMessage } from '@core/failure/diagnostic-message';
import { isBlank } from '@core/guards/type-guards';
import type { Result } from '@core/result/result';
import { fail, ok } from '@core/result/result-helpers';
import { inviteCodeCharacters } from '@domain/households/invite-code-characters';
import type { HouseholdEntityProps } from '@domain/households/household-entity-props';
import type { HouseholdInvite } from '@domain/households/household-invite';
import type { HouseholdMember } from '@domain/households/household-member';

/**
 * The people who share the viewer's shopping list and meal plan.
 *
 * @remarks
 * - **Lines and meals are not part of it**: each stays its writer's own, and is
 *   seen by everyone here. Leaving takes yours along.
 * - **The person who joined first can remove others**; when they leave, the next one can.
 */
export class HouseholdEntity extends BaseEntity<HouseholdEntityProps> {
  private constructor(props: HouseholdEntityProps) {
    super(props);
  }

  static create(props: HouseholdEntityProps): Result<HouseholdEntity, ValidationFailure> {
    if (isBlank(props.id)) return fail(new ValidationFailure(DiagnosticMessage.household.idRequired, 'id'));
    if (props.members.length === ValueConstants.zero) return fail(new ValidationFailure(DiagnosticMessage.household.membersRequired, 'members'));
    return ok(new HouseholdEntity(props));
  }

  get members(): readonly HouseholdMember[] {
    return this.props.members;
  }

  get invite(): HouseholdInvite | null {
    return this.props.invite;
  }

  get maxMembers(): number {
    return this.props.maxMembers;
  }

  isFull(): boolean {
    return this.props.members.length >= this.props.maxMembers;
  }

  /** More than one person: only then is anything actually shared. */
  isShared(): boolean {
    return this.props.members.length > ValueConstants.one;
  }

  isStarter(userId: string): boolean {
    return this.props.members[ValueConstants.zero]?.userId === userId;
  }

  others(userId: string | null): HouseholdMember[] {
    return this.props.members.filter((member) => member.userId !== userId);
  }

  /** Whether a code, typed however, is this household's own invite. */
  isInvitedBy(code: string): boolean {
    return this.props.invite !== null && inviteCodeCharacters(this.props.invite.code) === inviteCodeCharacters(code);
  }

  /** Who added a line or a meal, when that was not the viewer; null for their own and for somebody unknown. */
  addedBy(writerId: string | null, viewerId: string | null): string | null {
    return this.others(viewerId).find((member) => member.userId === writerId)?.displayName ?? null;
  }
}
