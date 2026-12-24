import { ErrorMessageKey, NetworkFailure, ValidationFailure } from '@core/failure';
import { failureReason } from '@presentation/base/hooks/assistant/args/diary/failure-reason';

describe('failureReason', () => {
  it('names the catalogue key when the backend sent one', () => {
    expect(failureReason(new ValidationFailure('bad', undefined, ErrorMessageKey.invalidMediaType))).toBe(ErrorMessageKey.invalidMediaType);
  });

  it('falls back to the failure code when there is no key', () => {
    const failure = new NetworkFailure();
    expect(failureReason(failure)).toBe(failure.code);
  });
});
