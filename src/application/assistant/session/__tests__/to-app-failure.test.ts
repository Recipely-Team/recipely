import { AssistantFailureCode } from '@live-assistant/core';
import { DiagnosticMessage } from '@core/failure/diagnostic-message';
import { FailureCodes } from '@shared-kernel/core';
import { toAppFailure } from '@application/assistant/session/to-app-failure';

/**
 * The library answers with codes; the session store, the notices and the
 * failure copy were written against the Failure kinds and diagnostics the app
 * produced before the library existed. Each code must land on that same pair.
 */
describe('toAppFailure', () => {
  it.each([
    [AssistantFailureCode.ConnectTimedOut, FailureCodes.network, DiagnosticMessage.assistant.connectTimedOut],
    [AssistantFailureCode.SocketFailed, FailureCodes.network, DiagnosticMessage.assistant.sessionSocketFailed],
    [AssistantFailureCode.ClosedBeforeReady, FailureCodes.network, DiagnosticMessage.assistant.sessionClosedBeforeReady],
    [AssistantFailureCode.MicrophoneDenied, FailureCodes.forbidden, DiagnosticMessage.assistant.microphoneDenied],
    [AssistantFailureCode.ConnectionLost, FailureCodes.network, DiagnosticMessage.assistant.connectionLost],
    [AssistantFailureCode.NoAnswer, FailureCodes.unexpected, DiagnosticMessage.assistant.noAnswer],
  ])('maps %s to the kind and diagnostic the app always reported', (code, kind, message) => {
    const failure = toAppFailure({ code });

    expect(failure.code).toBe(kind);
    expect(failure.message).toBe(message);
  });

  it('keeps the platform reason in an unavailable-device diagnostic', () => {
    expect(toAppFailure({ code: AssistantFailureCode.MicrophoneUnavailable, detail: 'busy' }).message).toBe(
      DiagnosticMessage.assistant.microphoneUnavailable('busy'),
    );
    expect(toAppFailure({ code: AssistantFailureCode.PlayerUnavailable }).message).toBe(
      DiagnosticMessage.assistant.playerUnavailable(DiagnosticMessage.crypto.unknownReason),
    );
  });
});

describe('toAppFailure for a refused credential', () => {
  it('is a network failure that quotes why the session credential was refused', () => {
    const failure = toAppFailure({ code: AssistantFailureCode.ConnectionRefused, detail: 'quota' });

    expect([failure.code, failure.message]).toEqual([FailureCodes.network, DiagnosticMessage.assistant.connectionRefused('quota')]);
  });
});
