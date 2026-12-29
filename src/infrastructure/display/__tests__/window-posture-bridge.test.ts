/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@/modules/recipely-window-posture', () => ({
  __esModule: true,
  getPosture: jest.fn(),
  addPostureListener: jest.fn(),
}));

import { FoldOrientation } from '@domain/display/fold-orientation';
import { FoldState } from '@domain/display/fold-state';
import { WindowPostureBridge } from '@infrastructure/display/window-posture-bridge';

const Posture = jest.requireMock('@/modules/recipely-window-posture') as { getPosture: jest.Mock; addPostureListener: jest.Mock };

const folded = { isSeparating: true, orientation: FoldOrientation.Vertical, state: FoldState.HalfOpened, x: 400, y: 0, width: 0, height: 900 };

describe('WindowPostureBridge', () => {
  beforeEach(() => jest.clearAllMocks());

  it('reads the current posture from the native module as a domain posture', () => {
    Posture.getPosture.mockReturnValue(folded);

    expect(new WindowPostureBridge().current()).toEqual({
      isSeparating: true, orientation: FoldOrientation.Vertical, state: FoldState.HalfOpened, hinge: { x: 400, y: 0, width: 0, height: 900 },
    });
  });

  it('reads a device with no fold as no posture', () => {
    Posture.getPosture.mockReturnValue(null);

    expect(new WindowPostureBridge().current()).toBeNull();
  });

  it('maps every native posture change for the listener, and returns the native unsubscribe', () => {
    const unsubscribe = jest.fn();
    Posture.addPostureListener.mockReturnValue(unsubscribe);
    const listener = jest.fn();

    const stop = new WindowPostureBridge().subscribe(listener);
    const emit = Posture.addPostureListener.mock.calls[0][0] as (raw: unknown) => void;
    emit(folded);
    emit({ ...folded, orientation: 'diagonal' });

    expect(listener.mock.calls.map(([p]) => p === null)).toEqual([false, true]);
    expect(stop).toBe(unsubscribe);
  });
});
