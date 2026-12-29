/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
// The library's Jest mock makes the scroll handler a no-op; hand the worklet back so the test can scroll.
jest.mock('react-native-reanimated', () => ({
  ...jest.requireActual('react-native-reanimated/mock'),
  useAnimatedScrollHandler: (handlers: unknown) => handlers,
}));

import { act } from 'react-test-renderer';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useFeedHeaderScroll } from '@presentation/app/recipes/hooks/use-feed-header-scroll';
import { hiddenHeaderOffset } from '@presentation/app/recipes/model/hidden-header-offset';
import { layoutSizes } from '@presentation/base/theme';

type Handlers = { onScroll: (e: { contentOffset: { y: number } }) => void; onMomentumEnd: () => void; onEndDrag: () => void };

const mount = (shouldReduceMotion = false) => {
  const hook = renderHookIn(() => useFeedHeaderScroll(shouldReduceMotion));
  const handlers = hook.current.scrollHandler as unknown as Handlers;
  const scrollTo = (y: number) => act(() => handlers.onScroll({ contentOffset: { y } }));
  return { hook, handlers, scrollTo };
};

const FAR = layoutSizes.homeHeaderMax + 200;

describe('useFeedHeaderScroll', () => {
  it('tracks the scroll position', () => {
    const { hook, scrollTo } = mount();
    scrollTo(40);
    expect(hook.current.scrollY.get()).toBe(40);
  });

  it('stays still near the top of the feed', () => {
    const { hook, scrollTo } = mount();
    scrollTo(10);
    scrollTo(layoutSizes.homeHeaderMax);
    expect(hook.current.headerTranslateY.get()).toBe(0);
  });

  it('hides the header when scrolling down past the band', () => {
    const { hook, scrollTo } = mount();
    scrollTo(FAR);
    scrollTo(FAR + 50);
    expect(hook.current.headerTranslateY.get()).not.toBe(0);
  });

  it('does not hide again while it is already hidden', () => {
    const { hook, scrollTo } = mount();
    scrollTo(FAR);
    scrollTo(FAR + 50);
    const hidden = hook.current.headerTranslateY.get();
    scrollTo(FAR + 90);
    expect(hook.current.headerTranslateY.get()).toBe(hidden);
  });

  it('brings the header back on a clear scroll up, but not on a tiny wobble', () => {
    const { hook, scrollTo } = mount();
    scrollTo(FAR);
    scrollTo(FAR + 100);
    const hidden = hook.current.headerTranslateY.get();
    scrollTo(FAR + 99);
    expect(hook.current.headerTranslateY.get()).toBe(hidden);
    scrollTo(FAR + 40);
    expect(hook.current.headerTranslateY.get()).toBe(0);
  });

  it('shows the header again on returning to the top after it was hidden', () => {
    const { hook, scrollTo } = mount();
    scrollTo(FAR);
    scrollTo(FAR + 100);
    scrollTo(0);
    expect(hook.current.headerTranslateY.get()).toBe(0);
  });

  it('settles to the hidden edge when a drag or fling ends past halfway', () => {
    const { hook, handlers, scrollTo } = mount();
    const hiddenY = hiddenHeaderOffset(0);
    scrollTo(FAR);
    scrollTo(FAR + 100);
    hook.current.headerTranslateY.set(hiddenY);
    act(() => handlers.onEndDrag());
    expect(hook.current.headerTranslateY.get()).toBe(hiddenY);
    act(() => handlers.onMomentumEnd());
    expect(hook.current.headerTranslateY.get()).toBe(hiddenY);
  });

  it('settles to the shown edge when a drag or fling ends before halfway', () => {
    const { hook, handlers } = mount();
    hook.current.headerTranslateY.set(0);
    act(() => handlers.onEndDrag());
    expect(hook.current.headerTranslateY.get()).toBe(0);
    act(() => handlers.onMomentumEnd());
    expect(hook.current.headerTranslateY.get()).toBe(0);
  });

  it('keeps the header put with reduced motion but still tracks the scroll position', () => {
    const { hook, handlers, scrollTo } = mount(true);
    scrollTo(FAR);
    scrollTo(FAR + 100);
    act(() => handlers.onEndDrag());
    act(() => handlers.onMomentumEnd());
    expect(hook.current.scrollY.get()).toBe(FAR + 100);
    expect(hook.current.headerTranslateY.get()).toBe(0);
  });
});
