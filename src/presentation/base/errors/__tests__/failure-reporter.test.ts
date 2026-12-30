/**
 * Two sinks, two questions.
 *
 * Crashlytics answers "what broke that nobody foresaw" — so it must NOT fill
 * with the failures the product handles by design, or the ones worth reading
 * are buried. Analytics answers "how often, and to whom", which is exactly
 * where a handled-but-frequent failure belongs. Every failure shown to a user
 * reaches Firebase; only the unforeseen ones reach it as a crash.
 */

import { FailureReporter } from '@presentation/base/errors/failure-reporter';
import { NetworkFailure, ServerFailure, UnknownFailure, ValidationFailure } from '@core/failure';
import { readFailed, writeFailed } from '@shared-kernel/core';

describe('FailureReporter', () => {
  let crashes: { error: unknown; context: string }[] = [];
  let events: { code: string; context: string }[] = [];

  beforeEach(() => {
    crashes = [];
    events = [];
    FailureReporter.setSink((error, context) => crashes.push({ error, context }));
    FailureReporter.setEventSink((code, context) => events.push({ code, context }));
  });

  afterEach(() => {
    FailureReporter.setSink(null);
    FailureReporter.setEventSink(null);
  });

  it('counts every failure it is given, whatever the code', () => {
    FailureReporter.report(new NetworkFailure('offline'), 'FeedScreen');
    FailureReporter.report(new ValidationFailure('bad email'), 'RegisterScreen');
    FailureReporter.report(new UnknownFailure('boom'), 'FeedScreen');

    expect(events.map((e) => e.code)).toEqual(['network', 'validation', 'unexpected']);
    expect(events[0]!.context).toBe('FeedScreen');
  });

  // "You're offline" on sign-in with the phone online: network failures are
  // never crash-reported, so the one being chased must be sent on purpose.
  it('sends a diagnostic network failure to crash reporting, redacted', () => {
    FailureReporter.reportDiagnostic(new NetworkFailure('ERR_NETWORK: Network Error at https://api.recipely.net/x'), 'Login.signIn');

    expect(crashes).toHaveLength(1);
    expect(crashes[0]?.context).toBe('Login.signIn');
    expect(String((crashes[0]?.error as Error).message)).toBe('network: ERR_NETWORK: Network Error at [redacted]');
  });

  it('reports a phone that cannot read or write its storage as a crash', () => {
    FailureReporter.report(readFailed(new Error('disk')), 'Settings');
    FailureReporter.report(writeFailed(new Error('disk')), 'Settings');

    expect(events.map((e) => e.code)).toEqual(['storage_read', 'storage_write']);
    expect(crashes).toHaveLength(2);
  });

  it('reports only the unforeseen ones as crashes', () => {
    FailureReporter.report(new UnknownFailure('boom'), 'FeedScreen');
    FailureReporter.report(new ServerFailure('500'), 'FeedScreen');
    FailureReporter.report(new NetworkFailure('offline'), 'FeedScreen');
    FailureReporter.report(new ValidationFailure('bad email'), 'RegisterScreen');

    // A user on a train produces network failures by the dozen and there is
    // nothing to fix; a validation message is the product working.
    expect(crashes).toHaveLength(2);
  });

  it('strips URLs and emails out of the developer message before it leaves the device', () => {
    FailureReporter.report(
      new UnknownFailure('import failed for https://instagram.com/reel/abc by a@b.com'),
      'ImportRecipeScreen',
    );

    const message = String((crashes[0]!.error as Error).message);
    expect(message).not.toContain('instagram.com');
    expect(message).not.toContain('a@b.com');
    expect(message).toContain('[redacted]');
  });

  it('still counts a failure when no crash sink is set', () => {
    // Before bootstrap, and in tests. Counting must not depend on the other sink.
    FailureReporter.setSink(null);

    FailureReporter.report(new UnknownFailure('boom'), 'AppBootstrap');

    expect(events).toHaveLength(1);
  });

  it('never lets a broken sink surface as a failure of its own', () => {
    FailureReporter.setEventSink(() => {
      throw new Error('analytics is down');
    });

    expect(() => FailureReporter.report(new UnknownFailure('boom'), 'FeedScreen')).not.toThrow();
    // The crash still went out: one broken sink must not silence the other.
    expect(crashes).toHaveLength(1);
  });

  describe('trail', () => {
    afterEach(() => {
      FailureReporter.setTrailSink(null);
    });

    it('hands a breadcrumb to the trail sink', () => {
      const crumbs: string[] = [];
      FailureReporter.setTrailSink((message) => crumbs.push(message));

      FailureReporter.trail('import: draft fetched');

      expect(crumbs).toEqual(['import: draft fetched']);
    });

    it('is silent without a sink, as in tests and before bootstrap', () => {
      expect(() => FailureReporter.trail('import: started')).not.toThrow();
    });

    it('never lets a throwing sink break the flow it marks', () => {
      FailureReporter.setTrailSink(() => {
        throw new Error('crashlytics down');
      });

      expect(() => FailureReporter.trail('import: started')).not.toThrow();
    });
  });
});
