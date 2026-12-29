import type { Container } from '@core/di/container';
import type { ApplicationStores } from '@application/di/application-stores';
import { TOKENS } from '@application/di/tokens';
import { configureHouseholdStore } from '@application/households/household-store';
import { SharedThing } from '@application/households/shared-thing';
import { JoinHouseholdUseCase } from '@application/households/use-cases/join-household-use-case';
import { LeaveHouseholdUseCase } from '@application/households/use-cases/leave-household-use-case';
import { LoadHouseholdUseCase } from '@application/households/use-cases/load-household-use-case';
import { PreviewHouseholdInviteUseCase } from '@application/households/use-cases/preview-household-invite-use-case';
import { ReadHouseholdPulseUseCase } from '@application/households/use-cases/read-household-pulse-use-case';
import { RemoveHouseholdMemberUseCase } from '@application/households/use-cases/remove-household-member-use-case';
import { RenewHouseholdInviteUseCase } from '@application/households/use-cases/renew-household-invite-use-case';
import { StartHouseholdUseCase } from '@application/households/use-cases/start-household-use-case';
import type { HouseholdRepositoryInterface } from '@domain/households/household-repository-interface';

/** **Household composition** — wired to the two stores whose rows a household shares. */
export const registerHousehold = (
  container: Container,
  shared: Pick<ApplicationStores, 'shoppingListStore' | 'mealPlanStore'>,
): Pick<ApplicationStores, 'householdStore'> => {
  const repo = container.resolve<HouseholdRepositoryInterface>(TOKENS.HouseholdRepository);
  return {
    householdStore: configureHouseholdStore({
      load: new LoadHouseholdUseCase(repo),
      start: new StartHouseholdUseCase(repo),
      renewInvite: new RenewHouseholdInviteUseCase(repo),
      previewInvite: new PreviewHouseholdInviteUseCase(repo),
      join: new JoinHouseholdUseCase(repo),
      leave: new LeaveHouseholdUseCase(repo),
      removeMember: new RemoveHouseholdMemberUseCase(repo),
      pulse: new ReadHouseholdPulseUseCase(repo),
      reread: {
        [SharedThing.Shopping]: () => shared.shoppingListStore.getState().follow(),
        [SharedThing.Plan]: () => shared.mealPlanStore.getState().follow(),
      },
    }),
  };
};
