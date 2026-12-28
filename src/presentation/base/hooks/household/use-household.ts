import { useStore } from 'zustand';
import { householdOf } from '@application/households/household-of';
import type { HouseholdEntity } from '@domain/households/household-entity';
import { useStores } from '@presentation/bootstrap/use-stores';

/** The viewer's household, once one is loaded. */
export const useHousehold = (): HouseholdEntity | null => useStore(useStores().householdStore, (s) => householdOf(s.state));
