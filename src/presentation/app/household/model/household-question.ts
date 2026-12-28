import type { HouseholdQuestionKind } from '@presentation/app/household/model/household-question-kind';
import type { HouseholdMember } from '@domain/households/household-member';

/** What the page asks before doing it: leave, or take somebody out. */
export type HouseholdQuestion = { kind: typeof HouseholdQuestionKind.Leave } | { kind: typeof HouseholdQuestionKind.Remove; person: HouseholdMember };
