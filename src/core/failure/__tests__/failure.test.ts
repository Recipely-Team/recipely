import { type Failure, FailureCodes } from '@shared-kernel/core';
import { NetworkFailure, NotFoundFailure, UnauthorizedFailure, UnknownFailure, ValidationFailure } from '@core/failure';

describe('Failure subclasses', () => {
  it('each carries its own discriminator code', () => {
    expect(new NetworkFailure().code).toBe(FailureCodes.network);
    expect(new UnauthorizedFailure().code).toBe(FailureCodes.unauthorized);
    expect(new NotFoundFailure().code).toBe(FailureCodes.notFound);
    expect(new ValidationFailure('m').code).toBe(FailureCodes.validation);
    expect(new UnknownFailure().code).toBe(FailureCodes.unexpected);
  });

  it('ValidationFailure preserves optional field', () => {
    const f = new ValidationFailure('bad email', 'email');

    expect(f.field).toBe('email');
    expect(f.message).toBe('bad email');
  });

  it('UnknownFailure preserves wrapped cause', () => {
    const cause = new Error('root');
    const f = new UnknownFailure('wrap', cause);

    expect(f.cause).toBe(cause);
  });

  it('discriminated union narrows on code', () => {
    const describeFailure = (f: Failure): string => {
      switch (f.code) {
        case FailureCodes.network:
          return 'net';
        case FailureCodes.unauthorized:
          return 'auth';
        case FailureCodes.notFound:
          return '404';
        case FailureCodes.validation:
          return 'val';
        case FailureCodes.unexpected:
          return 'unk';
        default:
          return 'other';
      }
    };

    expect(describeFailure(new NetworkFailure())).toBe('net');
    expect(describeFailure(new ValidationFailure('x'))).toBe('val');
  });
});
