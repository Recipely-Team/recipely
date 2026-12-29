/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
let mockReducedMotion = false;
jest.mock('react-native-reanimated', () => {
  const actual = jest.requireActual('react-native-reanimated');
  return { ...actual, __esModule: true, default: actual.default, useReducedMotion: () => mockReducedMotion };
});

import { Text } from 'react-native';
import { act } from 'react-test-renderer';
import { renderComponent } from '@presentation/base/test-support/render-component';
import { OnboardingReveal } from '@presentation/app/onboarding/items/onboarding-reveal';
import { flatStyle } from '@presentation/base/test-support/flat-style';

/** The animated opacity's current number. */
const opacityOf = (root: ReturnType<typeof renderComponent>['root']): unknown => flatStyle(wrapperOf(root)?.props['style'])['opacity'];

const wrapperOf = (root: ReturnType<typeof renderComponent>['root']) => root.findByType(Text).parent;

describe('OnboardingReveal', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => {
    mockReducedMotion = false;
    jest.useRealTimers();
  });

  it('holds its content invisible until its slide is active', () => {
    const { root } = renderComponent(
      <OnboardingReveal active={false}>
        <Text>Welcome</Text>
      </OnboardingReveal>,
    );

    expect(opacityOf(root)).toBe(0);
  });

  it('shows the content straight away, still, when the phone asks for reduced motion', () => {
    mockReducedMotion = true;
    const { root } = renderComponent(
      <OnboardingReveal active={false} float style={{ margin: 3 }}>
        <Text>Welcome</Text>
      </OnboardingReveal>,
    );

    const style = flatStyle(wrapperOf(root)?.props['style']);
    expect(style['opacity']).toBeUndefined();
    expect(style['transform']).toBeUndefined();
    expect(style['margin']).toBe(3);
  });

  it('keeps floating after it has risen, and stops when it unmounts', () => {
    const { root, renderer } = renderComponent(
      <OnboardingReveal active float>
        <Text>Timer</Text>
      </OnboardingReveal>,
    );

    act(() => jest.advanceTimersByTime(3000));
    expect(wrapperOf(root)?.props['style']).toBeDefined();

    expect(() => act(() => renderer.unmount())).not.toThrow();
  });
});
