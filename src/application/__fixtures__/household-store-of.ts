import type { StoreApi } from 'zustand/vanilla';
import { fakeHouseholdRepository } from '@application/__fixtures__/fake-household-repository';
import { configureHouseholdStore } from '@application/households/household-store';
import type { HouseholdStore } from '@application/households/household-store-contract';
import type { SharedThingType } from '@application/households/shared-thing';
import { JoinHouseholdUseCase } from '@application/households/use-cases/join-household-use-case';
import { LeaveHouseholdUseCase } from '@application/households/use-cases/leave-household-use-case';
import { LoadHouseholdUseCase } from '@application/households/use-cases/load-household-use-case';
import { PreviewHouseholdInviteUseCase } from '@application/households/use-cases/preview-household-invite-use-case';
import { ReadHouseholdPulseUseCase } from '@application/households/use-cases/read-household-pulse-use-case';
import { RemoveHouseholdMemberUseCase } from '@application/households/use-cases/remove-household-member-use-case';
import { RenewHouseholdInviteUseCase } from '@application/households/use-cases/renew-household-invite-use-case';
import { StartHouseholdUseCase } from '@application/households/use-cases/start-household-use-case';
import type { HouseholdRepositoryInterface } from '@domain/households/household-repository-interface';

/** The real household store over a repository double; somebody in no household unless told otherwise. */
export const householdStoreOf = (
  repo: HouseholdRepositoryInterface = fakeHouseholdRepository(),
  reread: Record<SharedThingType, () => Promise<boolean>> = { shopping: async () => true, plan: async () => true },
): StoreApi<HouseholdStore> =>
  configureHouseholdStore({
    load: new LoadHouseholdUseCase(repo),
    start: new StartHouseholdUseCase(repo),
    renewInvite: new RenewHouseholdInviteUseCase(repo),
    previewInvite: new PreviewHouseholdInviteUseCase(repo),
    join: new JoinHouseholdUseCase(repo),
    leave: new LeaveHouseholdUseCase(repo),
    removeMember: new RemoveHouseholdMemberUseCase(repo),
    pulse: new ReadHouseholdPulseUseCase(repo),
    reread,
  });
