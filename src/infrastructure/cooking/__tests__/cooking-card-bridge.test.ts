/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockNative = { show: jest.fn(), hide: jest.fn(), emit: (_: { recipeId: string; stepIndex: number }) => undefined as void };
const mockRemove = jest.fn();
jest.mock('@/modules/recipely-cooking-card', () => ({
  show: (card: string) => mockNative.show(card),
  hide: () => mockNative.hide(),
  addStepListener: (listener: typeof mockNative.emit) => {
    mockNative.emit = listener;
    return mockRemove;
  },
}));

import { CookingCardBridge } from '@infrastructure/cooking/cooking-card-bridge';
import { CookingCardBridge as WebBridge } from '@infrastructure/cooking/cooking-card-bridge.web';
import type { CookingCard } from '@domain/cooking/cooking-card';

const CARD: CookingCard = {
  recipeId: 'pilaf',
  recipeName: 'Pilaf',
  steps: ['Wash', 'Cook', 'Rest'],
  stepIndex: 0,
  timer: null,
  timerEnds: [],
  link: 'recipely:///cooking/pilaf',
  words: { step: 'Step {n} of {total}', next: 'Next', previous: 'Previous', paused: 'Paused', timeUp: 'Up', channel: 'Steps' },
  accent: { light: '#000000', onLight: '#FFFFFF', dark: '#FFFFFF', onDark: '#000000' },
};

describe('CookingCardBridge', () => {
  beforeEach(() => jest.clearAllMocks());

  it('sends the whole card once, and again only when it changed', () => {
    const bridge = new CookingCardBridge();

    bridge.show(CARD);
    bridge.show({ ...CARD });
    bridge.show({ ...CARD, stepIndex: 1 });

    expect(mockNative.show.mock.calls.map(([json]) => (JSON.parse(json) as CookingCard).stepIndex)).toEqual([0, 1]);
  });

  it('does not echo a step taken on the lock screen, which would undo a second quick tap', () => {
    const bridge = new CookingCardBridge();
    const steps: number[] = [];
    const stop = bridge.onStep((step) => steps.push(step.stepIndex));
    bridge.show(CARD);

    mockNative.emit({ recipeId: 'pilaf', stepIndex: 1 });
    bridge.show({ ...CARD, stepIndex: 1 });

    expect(steps).toEqual([1]);
    expect(mockNative.show).toHaveBeenCalledTimes(1);
    stop();
    expect(mockRemove).toHaveBeenCalledTimes(1);
  });

  it('passes on a step when a button on the card started the app, and still sends its first card', () => {
    const bridge = new CookingCardBridge();
    const steps: number[] = [];
    bridge.onStep((step) => steps.push(step.stepIndex));

    mockNative.emit({ recipeId: 'pilaf', stepIndex: 1 });
    bridge.show({ ...CARD, stepIndex: 1 });

    expect(steps).toEqual([1]);
    expect(mockNative.show).toHaveBeenCalledTimes(1);
  });

  it('shows the same card again after it was taken down', () => {
    const bridge = new CookingCardBridge();

    bridge.show(CARD);
    bridge.hide();
    bridge.show(CARD);

    expect(mockNative.hide).toHaveBeenCalledTimes(1);
    expect(mockNative.show).toHaveBeenCalledTimes(2);
  });

  it('does nothing on the web', () => {
    const web = new WebBridge();

    web.show();
    web.hide();
    web.onStep()();

    expect(mockNative.show).not.toHaveBeenCalled();
  });
});
