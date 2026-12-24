import { NetworkFailure, ServerFailure } from '@core/failure';
import { en } from '@presentation/i18n/locales/en';
import { fridgeFailureMessage } from '@presentation/app/fridge/model/flow/fridge-failure-message';
import { FridgeProgress } from '@presentation/app/fridge/model/flow/fridge-progress';
import { FridgeStep } from '@presentation/app/fridge/model/flow/fridge-step';

describe('fridgeFailureMessage', () => {
  it('says the user is offline and that the photos are kept', () => {
    expect(fridgeFailureMessage(en, new NetworkFailure())).toBe(en.fridge.offline);
  });

  it('gives any other failure the app\'s standard message', () => {
    const message = fridgeFailureMessage(en, new ServerFailure('boom'));
    expect(message.length).toBeGreaterThan(0);
    expect(message).not.toBe(en.fridge.offline);
  });
});

describe('FridgeProgress', () => {
  it('numbers the steps of three, keeping every capture-side state on step one', () => {
    expect(FridgeProgress.total).toBe(3);
    expect([FridgeStep.Capture, FridgeStep.Analysing, FridgeStep.NothingFound, FridgeStep.Limit].map(FridgeProgress.numberOf)).toEqual([1, 1, 1, 1]);
    expect(FridgeProgress.numberOf(FridgeStep.Ingredients)).toBe(2);
    expect(FridgeProgress.numberOf(FridgeStep.Ideas)).toBe(3);
  });
});
