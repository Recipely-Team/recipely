/** The onboarding building blocks: action buttons, page dots, a carousel page and the slide stage. */
import { Animated } from 'react-native';
import { pressByLabel, renderComponent, resolvePressStyles, textContent } from '@presentation/base/test-support/render-component';
import { isHostNode } from '@presentation/base/test-support/node-props';
import { flatStyle } from '@presentation/base/test-support/flat-style';
import { OnboardingActions } from '@presentation/app/onboarding/items/onboarding-actions';
import { OnboardingDots } from '@presentation/app/onboarding/items/onboarding-dots';
import { OnboardingSlide } from '@presentation/app/onboarding/items/onboarding-slide';
import { OnboardingHero } from '@presentation/app/onboarding/items/onboarding-hero';
import { OnboardingSlideKind } from '@presentation/app/onboarding/model/onboarding-slide-kind';
import { opacities } from '@presentation/base/theme';
import { t } from '@presentation/i18n';

const PAGE = { width: 300, height: 500 };

describe('OnboardingActions', () => {
  it('signs in and signs up through their own buttons', () => {
    const onSignIn = jest.fn();
    const onSignUp = jest.fn();
    const { root } = renderComponent(<OnboardingActions onSignIn={onSignIn} onSignUp={onSignUp} />);

    pressByLabel(root, t().onboarding.signUp);
    expect(onSignUp).toHaveBeenCalledTimes(1);
    expect(onSignIn).not.toHaveBeenCalled();
    pressByLabel(root, t().onboarding.signIn);
    expect(onSignIn).toHaveBeenCalledTimes(1);
  });

  it('dims a pressed button and lets the web variant wrap onto a second line', () => {
    const phone = renderComponent(<OnboardingActions onSignIn={jest.fn()} onSignUp={jest.fn()} />);
    const web = renderComponent(<OnboardingActions web onSignIn={jest.fn()} onSignUp={jest.fn()} />);

    const pressed = resolvePressStyles(phone.root, { pressed: true }).map((style) => flatStyle(style).opacity);
    const idle = resolvePressStyles(phone.root, {}).map((style) => flatStyle(style).opacity);
    const wrapping = (r: typeof web): number => r.root.findAll((n) => isHostNode(n) && flatStyle(n.props['style']).flexWrap === 'wrap').length;

    expect(pressed.every((opacity) => opacity === opacities.pressed)).toBe(true);
    expect(idle.every((opacity) => opacity === opacities.full)).toBe(true);
    expect(wrapping(web)).toBe(1);
    expect(wrapping(phone)).toBe(0);
  });
});

describe('OnboardingDots', () => {
  it('draws one tab per slide, marks the current one and reports taps by index', () => {
    const onSelect = jest.fn();
    const { root } = renderComponent(<OnboardingDots count={3} index={1} onSelect={onSelect} />);
    const tabs = root.findAll((n) => n.props['accessibilityRole'] === 'tab' && isHostNode(n));

    expect(tabs.map((n) => (n.props['accessibilityState'] as { selected: boolean }).selected)).toEqual([false, true, false]);
    pressByLabel(root, `${t().onboarding.slideLabel} 3 / 3`);
    expect(onSelect).toHaveBeenCalledWith(2);
  });

  it('scales the active dot with the autoplay progress and fills it fully without one', () => {
    const progress = new Animated.Value(0);
    const withProgress = renderComponent(<OnboardingDots count={2} index={0} onSelect={jest.fn()} progress={progress} />);
    const without = renderComponent(<OnboardingDots count={2} index={0} onSelect={jest.fn()} />);
    const transforms = (r: typeof without): unknown[] => r.root.findAll((n) => n.props['style'] !== undefined && Array.isArray(n.props['style']) && n.props['style'].some((s: unknown) => (s as { transform?: unknown } | null)?.transform !== undefined));

    expect(transforms(withProgress)).not.toHaveLength(0);
    expect(transforms(without)).toHaveLength(0);
  });
});

describe('OnboardingSlide', () => {
  it('shows the eyebrow in capitals above the title and body', () => {
    const { root } = renderComponent(
      <OnboardingSlide slide={{ kind: OnboardingSlideKind.Plan, eyebrow: 'haftalık plan', title: 'Plan', body: 'Body copy' }} active {...PAGE} />,
    );

    expect(textContent(root)).toEqual(expect.arrayContaining(['HAFTALIK PLAN'.toLocaleUpperCase('tr'), 'Plan', 'Body copy']));
  });
});

describe('OnboardingHero', () => {
  it.each(Object.values(OnboardingSlideKind))('hides the %s illustration from a screen reader', (kind) => {
    const { root } = renderComponent(<OnboardingHero kind={kind} />);

    const panel = root.find((n) => n.props['accessibilityElementsHidden'] === true && isHostNode(n));

    expect(panel.props['importantForAccessibility']).toBe('no-hide-descendants');
  });

  it('grows the art on the web stage', () => {
    const phone = renderComponent(<OnboardingHero kind={OnboardingSlideKind.Import} active={false} />);
    const web = renderComponent(<OnboardingHero kind={OnboardingSlideKind.Import} web />);
    const scaled = (r: typeof web): number =>
      r.root.findAll((n) => isHostNode(n) && JSON.stringify(flatStyle(n.props['style']).transform ?? []).includes('"scale":1.25')).length;

    expect(scaled(web)).toBe(1);
    expect(scaled(phone)).toBe(0);
  });
});
