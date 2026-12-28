import type { HouseholdMember } from '@domain/households/household-member';

/** What the page asks before doing it: leave, or take somebody out. */
export type HouseholdQuestion = { kind: 'leave' } | { kind: 'remove'; person: HouseholdMember };
