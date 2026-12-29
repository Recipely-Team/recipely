import { AssistantStatus } from '@application/assistant/session/assistant-status';
import { assistantIsSounding } from '@presentation/base/widgets/assistant/assistant-is-sounding';

describe('assistantIsSounding', () => {
  it('is silent while the session is idle, muted or not', () => {
    expect(assistantIsSounding(AssistantStatus.Idle, false)).toBe(false);
    expect(assistantIsSounding(AssistantStatus.Idle, true)).toBe(false);
  });

  it('keeps drawing the assistant voice while it speaks even though the microphone is muted', () => {
    expect(assistantIsSounding(AssistantStatus.Speaking, true)).toBe(true);
  });

  it('flattens the bars when the user mutes while the assistant is only listening', () => {
    expect(assistantIsSounding(AssistantStatus.Listening, true)).toBe(false);
    expect(assistantIsSounding(AssistantStatus.Listening, false)).toBe(true);
  });
});
