/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));

import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useOpenGame } from '@presentation/app/games/shared/use-open-game';

describe('useOpenGame', () => {
  beforeEach(() => mockPush.mockClear());

  it('opens the game on the full-screen play route with its id in the query', () => {
    const hook = renderHookIn(() => useOpenGame());

    hook.current('tiny-diner');

    expect(mockPush).toHaveBeenCalledWith('/games/play?game=tiny-diner');
  });
});
