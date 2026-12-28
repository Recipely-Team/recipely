import { createStore, type StoreApi } from 'zustand/vanilla';
import type { Failure } from '@core/failure';
import type { Result } from '@core/result/result';
import { householdOf } from '@application/households/household-of';
import type { HouseholdStore } from '@application/households/household-store-contract';
import { SharedThing, type SharedThingType } from '@application/households/shared-thing';
import type { JoinHouseholdUseCase } from '@application/households/use-cases/join-household-use-case';
import type { LeaveHouseholdUseCase } from '@application/households/use-cases/leave-household-use-case';
import type { LoadHouseholdUseCase } from '@application/households/use-cases/load-household-use-case';
import type { PreviewHouseholdInviteUseCase } from '@application/households/use-cases/preview-household-invite-use-case';
import type { ReadHouseholdPulseUseCase } from '@application/households/use-cases/read-household-pulse-use-case';
import type { RemoveHouseholdMemberUseCase } from '@application/households/use-cases/remove-household-member-use-case';
import type { RenewHouseholdInviteUseCase } from '@application/households/use-cases/renew-household-invite-use-case';
import type { StartHouseholdUseCase } from '@application/households/use-cases/start-household-use-case';
import { RequestEpoch } from '@application/store/request-epoch';
import { StoreStatus } from '@application/store/store-status';
import type { HouseholdEntity } from '@domain/households/household-entity';

interface HouseholdStoreDeps {
  load: LoadHouseholdUseCase;
  start: StartHouseholdUseCase;
  renewInvite: RenewHouseholdInviteUseCase;
  previewInvite: PreviewHouseholdInviteUseCase;
  join: JoinHouseholdUseCase;
  leave: LeaveHouseholdUseCase;
  removeMember: RemoveHouseholdMemberUseCase;
  pulse: ReadHouseholdPulseUseCase;
  /** Reads what is on screen again, in silence; false when it could not just now (a change of the viewer's own is on its way). */
  reread: Readonly<Record<SharedThingType, () => Promise<boolean>>>;
}

/**
 * The viewer's household, and the beat that keeps what it shares fresh.
 *
 * @remarks
 * - **Nothing is optimistic.** Who can see a person's list is said once the server agreed.
 * - **The pulse is compared, not read.** A text that differs from the last one means the list or
 *   the plan moved; it is remembered only after the new rows landed, so a beat that could not read
 *   them is tried again. The first beat always reads: a change may have come before it.
 * - **Joining, leaving or removing changes whose rows there are**, so both are read again at once.
 * - **User-scoped**: cleared on sign-out; an answer that lands after that is dropped.
 */
export const configureHouseholdStore = (deps: HouseholdStoreDeps): StoreApi<HouseholdStore> => {
  const session = new RequestEpoch();
  const reads = new RequestEpoch();
  const seen = new Map<SharedThingType, string>();
  const beating = new Set<SharedThingType>();

  return createStore<HouseholdStore>((set, get) => {
    const load = async (): Promise<void> => {
      const isCurrent = reads.start();
      const wasLoaded = get().state.status === StoreStatus.Loaded;
      if (!wasLoaded) set({ state: { status: StoreStatus.Loading } });
      const result = await deps.load.execute();
      if (!isCurrent()) return;
      if (result.ok) set({ state: { status: StoreStatus.Loaded, household: result.value } });
      else if (!wasLoaded) set({ state: { status: StoreStatus.Error, failure: result.failure } });
    };

    const change = async (request: Promise<Result<HouseholdEntity | null, Failure>>, shouldReread: boolean): Promise<Failure | null> => {
      const isSession = session.current();
      const result = await request;
      if (!isSession()) return null;
      if (!result.ok) return result.failure;
      reads.invalidate();
      set({ state: { status: StoreStatus.Loaded, household: result.value } });
      if (shouldReread) for (const thing of Object.values(SharedThing)) void deps.reread[thing]();
      return null;
    };

    const beat = async (thing: SharedThingType): Promise<void> => {
      const isSession = session.current();
      const pulse = await deps.pulse.execute();
      if (!pulse.ok || !isSession() || pulse.value[thing] === seen.get(thing)) return;
      const wasRead = await deps.reread[thing]();
      if (!isSession()) return;
      // Not before the rows: once the household reads as gone no beat follows, and its lines would stay on screen.
      if (!wasRead) return;
      seen.set(thing, pulse.value[thing]);
      // Somebody may have joined or left, and a line may carry a name not known yet.
      await load();
    };

    return {
      state: { status: StoreStatus.Idle },
      load,
      start: () => change(deps.start.execute(), false),
      renewInvite: () => change(deps.renewInvite.execute(), false),
      previewInvite: (code) => deps.previewInvite.execute(code),
      join: (code) => change(deps.join.execute(code), true),
      leave: () => change(deps.leave.execute(), true),
      removeMember: (userId) => change(deps.removeMember.execute(userId), true),
      follow: async (thing) => {
        if (beating.has(thing) || householdOf(get().state)?.isShared() !== true) return;
        beating.add(thing);
        await beat(thing);
        beating.delete(thing);
      },
      clear: () => {
        session.invalidate();
        reads.invalidate();
        seen.clear();
        set({ state: { status: StoreStatus.Idle } });
      },
    };
  });
};
