/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
let mockReducedMotion = false;
jest.mock('react-native-reanimated', () => {
  const actual = jest.requireActual('react-native-reanimated');
  return { ...actual, __esModule: true, default: actual.default, useReducedMotion: () => mockReducedMotion };
});

import { act } from 'react-test-renderer';
import { renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { HeroCook } from '@presentation/app/onboarding/items/hero-cook';
import { t } from '@presentation/i18n';

const START = '24:58';

describe('HeroCook', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => {
    mockReducedMotion = false;
    jest.useRealTimers();
  });

  it('shows the spoken command, the reply and the step', () => {
    const { root } = renderComponent(<HeroCook />);

    expect(textContent(root)).toEqual(expect.arrayContaining([t().onboarding.art.said, t().onboarding.art.reply, t().onboarding.art.step]));
  });

  it('counts the demo timer down one second at a time while its slide is on screen', () => {
    const { root } = renderComponent(<HeroCook active />);
    expect(textContent(root)).toContain(START);

    act(() => jest.advanceTimersByTime(3000));

    expect(textContent(root)).toContain('24:55');
  });

  it('holds the timer still while another slide is showing', () => {
    const { root } = renderComponent(<HeroCook active={false} />);

    act(() => jest.advanceTimersByTime(5000));

    expect(textContent(root)).toContain(START);
  });

  it('holds the timer still for someone who asked for reduced motion', () => {
    mockReducedMotion = true;
    const { root } = renderComponent(<HeroCook active />);

    act(() => jest.advanceTimersByTime(5000));

    expect(textContent(root)).toContain(START);
  });

  it('stops at zero instead of going negative', () => {
    const { root } = renderComponent(<HeroCook active />);

    act(() => jest.advanceTimersByTime(1600 * 1000));

    expect(textContent(root)).toContain('00:00');
  });
});
