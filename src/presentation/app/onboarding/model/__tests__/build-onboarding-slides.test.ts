import { en } from '@presentation/i18n/locales/en';
import { buildOnboardingSlides } from '@presentation/app/onboarding/model/build-onboarding-slides';
import { OnboardingSlideKind } from '@presentation/app/onboarding/model/onboarding-slide-kind';

describe('buildOnboardingSlides', () => {
  it('tells import, cook, plan and fridge in that order', () => {
    expect(buildOnboardingSlides(en).map((slide) => slide.kind)).toEqual([OnboardingSlideKind.Import, OnboardingSlideKind.Cook, OnboardingSlideKind.Plan, OnboardingSlideKind.Fridge]);
  });

  it('gives every slide its own eyebrow, title and body from the catalogue', () => {
    const slides = buildOnboardingSlides(en);
    expect(slides[0]).toMatchObject({ eyebrow: en.onboarding.slides.importEyebrow, title: en.onboarding.slides.importTitle, body: en.onboarding.slides.importBody });
    expect(slides[3]).toMatchObject({ title: en.onboarding.slides.fridgeTitle });
    for (const slide of slides) expect([slide.eyebrow, slide.title, slide.body].every((text) => text.length > 0)).toBe(true);
  });
});
