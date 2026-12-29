import { UnknownFailure } from '@core/failure';
import { toStorageResult } from '@infrastructure/storage/to-storage-result';

describe('toStorageResult', () => {
  it('wraps what the storage call returned', async () => {
    const result = await toStorageResult(async () => 'saved');

    expect(result).toEqual({ ok: true, value: 'saved' });
  });

  it('folds an Error thrown by the platform (a locked keychain) into a failure carrying its message', async () => {
    const result = await toStorageResult(async () => {
      throw new Error('keychain locked');
    });

    expect(!result.ok && result.failure).toBeInstanceOf(UnknownFailure);
    expect(!result.ok && result.failure.message).toBe('keychain locked');
  });

  it('folds a thrown non-Error (a string, as some browsers throw in private mode) into a failure too', async () => {
    const result = await toStorageResult(async () => {
      throw 'QuotaExceededError';
    });

    expect(!result.ok && result.failure.message).toBe('QuotaExceededError');
  });
});
