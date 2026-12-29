/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockSetParams = jest.fn();
let mockParams: { mode?: string } = {};
jest.mock('expo-router', () => ({ useRouter: () => ({ setParams: mockSetParams }), useLocalSearchParams: () => mockParams }));

import { createStore } from 'zustand/vanilla';
import type { ApplicationStores } from '@application/di/application-stores';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { DiaryMode } from '@presentation/app/diary/model/plan/diary-mode';
import { useDiaryMode } from '@presentation/app/diary/hooks/plan/use-diary-mode';

const setup = (enabled: boolean | null, params: { mode?: string }) => {
  mockParams = params;
  const checkEnabled = jest.fn(async () => undefined);
  const mealPlanStore = createStore(() => ({ enabled, checkEnabled }));
  const hook = renderHookIn(() => useDiaryMode(), { mealPlanStore } as unknown as Partial<ApplicationStores>);
  return { hook, checkEnabled };
};

describe('useDiaryMode', () => {
  beforeEach(() => jest.clearAllMocks());

  it('asks once whether the planner is on for this user', () => {
    const { checkEnabled } = setup(true, {});
    expect(checkEnabled).toHaveBeenCalledTimes(1);
  });

  it('opens the plan when the planner is on and the link asks for it', () => {
    const { hook } = setup(true, { mode: 'plan' });
    expect(hook.current.canPlan).toBe(true);
    expect(hook.current.mode).toBe(DiaryMode.Plan);
  });

  it('shows the log when the planner is on and the link names nothing', () => {
    expect(setup(true, {}).hook.current.mode).toBe(DiaryMode.Log);
  });

  it('shows the log for a link to the plan when the planner is off or not yet known', () => {
    expect(setup(false, { mode: 'plan' }).hook.current.mode).toBe(DiaryMode.Log);
    const unknown = setup(null, { mode: 'plan' });
    expect(unknown.hook.current.canPlan).toBe(false);
    expect(unknown.hook.current.mode).toBe(DiaryMode.Log);
  });

  it('shows the log for an unknown mode value', () => {
    expect(setup(true, { mode: 'sideways' }).hook.current.mode).toBe(DiaryMode.Log);
  });

  it('writes the chosen mode into the route params', () => {
    const { hook } = setup(true, {});
    hook.current.setMode(DiaryMode.Plan);
    expect(mockSetParams).toHaveBeenCalledWith({ mode: DiaryMode.Plan });
  });
});
