import { ok } from '@core/result/result-helpers';
import type { HouseholdEntity } from '@domain/households/household-entity';
import type { HouseholdRepositoryInterface } from '@domain/households/household-repository-interface';

/** A household repository that answers `household` to everything but leaving, and an unmoving pulse. */
export const fakeHouseholdRepository = (household: HouseholdEntity | null = null): jest.Mocked<HouseholdRepositoryInterface> => ({
  get: jest.fn(async () => ok(household)),
  start: jest.fn(async () => ok(household)),
  renewInvite: jest.fn(async () => ok(household)),
  previewInvite: jest.fn(async (_code: string) => ok([...(household?.members ?? [])])),
  join: jest.fn(async (_code: string) => ok(household)),
  leave: jest.fn(async () => ok(null)),
  removeMember: jest.fn(async (_userId: string) => ok(household)),
  pulse: jest.fn(async () => ok({ shopping: 's1', plan: 'p1' })),
});
