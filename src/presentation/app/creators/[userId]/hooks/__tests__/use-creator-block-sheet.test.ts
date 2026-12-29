/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockSheet = { isBusy: false, error: undefined as string | undefined, clearError: jest.fn(), run: jest.fn(async () => undefined) };
jest.mock('@presentation/base/hooks/interaction/use-sheet-request', () => ({ useSheetRequest: () => mockSheet }));
const mockUnblock = { pendingId: null as string | null, unblock: jest.fn() };
jest.mock('@presentation/base/hooks/community/use-unblock', () => ({ useUnblock: () => mockUnblock }));

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import type { ApplicationStores } from '@application/di/application-stores';
import type { UserProfileEntity } from '@domain/user-profile/user-profile-entity';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useCreatorBlock } from '@presentation/app/creators/[userId]/hooks/use-creator-block';

const PROFILE = { id: 'u9', displayName: 'Ayşe Usta' } as UserProfileEntity;

const mount = (profile: UserProfileEntity | null = PROFILE, requestGate: (run: () => void) => void = (run) => run()) => {
  const block = jest.fn(async () => null);
  const blocksStore = createStore(() => ({ block }));
  const hook = renderHookIn(() => useCreatorBlock(profile, requestGate as never), { blocksStore } as unknown as Partial<ApplicationStores>);
  return { hook, block };
};

describe('useCreatorBlock', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSheet.isBusy = false;
    mockUnblock.pendingId = null;
  });

  it('opens the question through the guest gate, clearing an old error first', () => {
    const { hook } = mount();

    act(() => hook.current.ask());

    expect(mockSheet.clearError).toHaveBeenCalled();
    expect(hook.current.isAsking).toBe(true);
  });

  it('does not open the question while the gate holds a guest', () => {
    const { hook } = mount(PROFILE, () => undefined);

    act(() => hook.current.ask());

    expect(hook.current.isAsking).toBe(false);
  });

  it('closes the question', () => {
    const { hook } = mount();
    act(() => hook.current.ask());

    act(() => hook.current.close());

    expect(hook.current.isAsking).toBe(false);
  });

  it('keeps the question open while the block is being sent', () => {
    const { hook } = mount();
    act(() => hook.current.ask());
    mockSheet.isBusy = true;
    hook.rerender();

    act(() => hook.current.close());

    expect(hook.current.isAsking).toBe(true);
  });

  it('blocks this creator and names them in the confirmation', () => {
    const { hook, block } = mount();

    hook.current.confirm();
    const [request, message] = mockSheet.run.mock.calls[0] as unknown as [() => Promise<unknown>, string];
    void request();

    expect(block).toHaveBeenCalledWith('u9');
    expect(message).toContain('Ayşe Usta');
  });

  it('blocks and unblocks nobody before the profile has loaded', () => {
    const { hook, block } = mount(null);

    hook.current.confirm();
    hook.current.unblock();

    expect(mockSheet.run).not.toHaveBeenCalled();
    expect(mockUnblock.unblock).not.toHaveBeenCalled();
    expect(block).not.toHaveBeenCalled();
  });

  it('unblocks the creator by id and name, and reports it while that is pending', () => {
    mockUnblock.pendingId = 'u9';
    const { hook } = mount();

    hook.current.unblock();

    expect(mockUnblock.unblock).toHaveBeenCalledWith('u9', 'Ayşe Usta');
    expect(hook.current.isUnblocking).toBe(true);
  });
});
