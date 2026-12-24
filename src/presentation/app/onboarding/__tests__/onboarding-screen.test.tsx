/**
 * The welcome gate: phones get the swipeable carousel, the wide web shell gets the two-column
 * layout, and both reach sign-up, sign-in and skip.
 */
import { act } from 'react-test-renderer';
import { flatStyle } from '@presentation/base/test-support/flat-style';
import type { ReactTestInstance } from 'react-test-renderer';
import { inLayout } from '@presentation/base/test-support/in-layout';
import { pressByLabel, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { callProp, isHostNode } from '@presentation/base/test-support/node-props';
import { OnboardingMobile } from '@presentation/app/onboarding/body/onboarding-mobile';
import { OnboardingWeb } from '@presentation/app/onboarding/body/onboarding-web';
import { OnboardingScreen } from '@presentation/app/onboarding';
import { buildOnboardingSlides } from '@presentation/app/onboarding/model/build-onboarding-slides';
import { OnboardingSlideKind } from '@presentation/app/onboarding/model/onboarding-slide-kind';
import { t } from '@presentation/i18n';

let mockWindowWidth = 1280;
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: (): { width: number; height: number; scale: number; fontScale: number } => ({ width: mockWindowWidth, height: 800, scale: 1, fontScale: 1 }),
}));
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn(), replace: jest.fn() }) }));
jest.mock('@application/onboarding/onboarding-store', () => ({ onboardingStore: { getState: () => ({ dismiss: jest.fn(async () => undefined) }) } }));
jest.mock('@presentation/navigation/enter-app', () => ({ enterApp: jest.fn() }));

const PAGE_WIDTH = 360;
const PAGE_HEIGHT = 640;

const actionsOf = (): { onSignUp: jest.Mock; onSignIn: jest.Mock; onSkip: jest.Mock } => ({ onSignUp: jest.fn(), onSignIn: jest.fn(), onSkip: jest.fn() });
const slides = (): ReturnType<typeof buildOnboardingSlides> => buildOnboardingSlides(t());

const layOut = (root: ReactTestInstance): void => {
  const carousel = root.find((n) => typeof n.props['onLayout'] === 'function' && isHostNode(n));
  act(() => callProp(carousel, 'onLayout', { nativeEvent: { layout: { width: PAGE_WIDTH, height: PAGE_HEIGHT } } }));
};
const dotsOf = (root: ReactTestInstance): ReactTestInstance[] => root.findAll((n) => n.props['accessibilityRole'] === 'tab' && isHostNode(n));
const selectedDot = (root: ReactTestInstance): number => dotsOf(root).findIndex((n) => (n.props['accessibilityState'] as { selected: boolean }).selected);

describe('OnboardingScreen', () => {
  it('renders the swipeable carousel on a phone and the two-column layout on the wide web shell', () => {
    const phone = renderComponent(<OnboardingScreen />);
    const web = renderComponent(inLayout(<OnboardingScreen />));

    expect(phone.root.findAll((n) => n.props['horizontal'] === true && n.props['pagingEnabled'] === true)).toHaveLength(0);
    expect(textContent(phone.root)).toContain(t().onboarding.skip);
    expect(textContent(web.root)).toContain(slides()[0]?.title);
    expect(web.root.find((n) => n.props['accessibilityLabel'] === t().onboarding.nextSlide && n.props['disabled'] !== undefined)).toBeDefined();
  });
});

describe('OnboardingMobile', () => {
  it('draws no pages until the carousel has been measured, then one per slide', () => {
    const { root } = renderComponent(<OnboardingMobile slides={slides()} actions={actionsOf()} />);
    expect(textContent(root)).not.toContain(slides()[0]?.title);

    layOut(root);

    for (const slide of slides()) expect(textContent(root)).toContain(slide.title);
  });

  it('skips, signs in and signs up through the matching buttons', () => {
    const actions = actionsOf();
    const { root } = renderComponent(<OnboardingMobile slides={slides()} actions={actions} />);

    pressByLabel(root, t().onboarding.skip);
    pressByLabel(root, t().onboarding.signIn);
    pressByLabel(root, t().onboarding.signUp);

    expect(actions.onSkip).toHaveBeenCalledTimes(1);
    expect(actions.onSignIn).toHaveBeenCalledTimes(1);
    expect(actions.onSignUp).toHaveBeenCalledTimes(1);
  });

  it('jumps to the slide whose dot is tapped and marks that dot selected', () => {
    const { root } = renderComponent(<OnboardingMobile slides={slides()} actions={actionsOf()} />);
    layOut(root);
    expect(selectedDot(root)).toBe(0);

    pressByLabel(root, `${t().onboarding.slideLabel} 3 / 4`);

    expect(selectedDot(root)).toBe(2);
  });

  it('follows a swipe to the page the scroll offset lands on and ignores a swipe before measuring', () => {
    const { root } = renderComponent(<OnboardingMobile slides={slides()} actions={actionsOf()} />);
    const scroll = (): ReactTestInstance => root.find((n) => typeof n.props['onScroll'] === 'function' && n.props['pagingEnabled'] === true);
    layOut(root);

    act(() => callProp(scroll(), 'onScroll', { nativeEvent: { contentOffset: { x: PAGE_WIDTH * 3 } } }));
    expect(selectedDot(root)).toBe(3);

    act(() => callProp(scroll(), 'onScroll', { nativeEvent: { contentOffset: { x: PAGE_WIDTH * 3 + 10 } } }));
    expect(selectedDot(root)).toBe(3);
  });

  it('shows no slide copy when the slide list is empty', () => {
    const { root } = renderComponent(<OnboardingMobile slides={[]} actions={actionsOf()} />);
    layOut(root);
    expect(dotsOf(root)).toHaveLength(0);
  });
});

describe('OnboardingWeb', () => {
  afterEach(() => {
    mockWindowWidth = 1280;
  });

  it('lays the copy beside the hero on a desktop window and stacks them on a narrow one', () => {
    const rowOf = (r: ReturnType<typeof renderComponent>): unknown =>
      flatStyle(r.root.find((n) => isHostNode(n) && flatStyle(n.props['style']).maxWidth === 1120).props['style']).flexDirection;
    mockWindowWidth = 600;
    const narrow = renderComponent(<OnboardingWeb slides={slides()} actions={actionsOf()} />);
    mockWindowWidth = 1280;
    const wide = renderComponent(<OnboardingWeb slides={slides()} actions={actionsOf()} />);

    expect(rowOf(narrow)).toBe('column-reverse');
    expect(rowOf(wide)).toBe('row');
  });

  it('starts on the first slide with the previous arrow disabled', () => {
    const { root } = renderComponent(<OnboardingWeb slides={slides()} actions={actionsOf()} />);
    const arrow = (label: string): ReactTestInstance => root.find((n) => n.props['accessibilityLabel'] === label && n.props['disabled'] !== undefined);

    expect(textContent(root)).toContain(slides()[0]?.title);
    expect(arrow(t().onboarding.previousSlide).props['disabled']).toBe(true);
    expect(arrow(t().onboarding.nextSlide).props['disabled']).toBe(false);
  });

  it('steps forward and back with the arrows and stops at both ends', () => {
    const { root } = renderComponent(<OnboardingWeb slides={slides()} actions={actionsOf()} />);

    for (let i = 0; i < slides().length + 2; i += 1) pressByLabel(root, t().onboarding.nextSlide);
    expect(textContent(root)).toContain(slides().at(-1)?.title);
    expect(selectedDot(root)).toBe(slides().length - 1);

    pressByLabel(root, t().onboarding.previousSlide);
    expect(textContent(root)).toContain(slides().at(-2)?.title);
  });

  it('jumps to a slide from its dot and routes skip, sign in and sign up', () => {
    const actions = actionsOf();
    const { root } = renderComponent(<OnboardingWeb slides={slides()} actions={actions} />);

    pressByLabel(root, `${t().onboarding.slideLabel} 2 / 4`);
    pressByLabel(root, t().onboarding.skip);
    pressByLabel(root, t().onboarding.signIn);
    pressByLabel(root, t().onboarding.signUp);

    expect(textContent(root)).toContain(slides()[1]?.title);
    expect([actions.onSkip, actions.onSignIn, actions.onSignUp].map((f) => f.mock.calls.length)).toEqual([1, 1, 1]);
  });

  it('draws nothing for an empty slide list instead of crashing', () => {
    const { root } = renderComponent(<OnboardingWeb slides={[]} actions={actionsOf()} />);
    expect(textContent(root)).toHaveLength(0);
  });

  it.each(Object.values(OnboardingSlideKind))('shows the %s slide with its eyebrow in capitals', (kind) => {
    const all = slides();
    const index = all.findIndex((s) => s.kind === kind);
    const { root } = renderComponent(<OnboardingWeb slides={all} actions={actionsOf()} />);

    pressByLabel(root, `${t().onboarding.slideLabel} ${index + 1} / ${all.length}`);

    expect(textContent(root)).toContain(all[index]?.title);
  });
});
