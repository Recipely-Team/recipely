import type { AssistantPlayer, AssistantSession } from '@live-assistant/core';
import type { LiveSessionCredentials } from '@domain/assistant/session/live-session-credentials';
import { meteredAssistantIo } from '@application/assistant/session/runtime/metered-assistant-io';

const setup = (isCapturing = true) => {
  const sent: Float32Array[] = [];
  const queued: Float32Array[] = [];
  const events: string[] = [];
  const session = { audioFormat: { sampleRate: 16000 }, sendAudio: (s: Float32Array) => sent.push(s), close: () => events.push('close') } as unknown as AssistantSession<LiveSessionCredentials>;
  const player = {
    level: () => 0.7,
    remainingSeconds: () => 2.5,
    enqueue: (s: Float32Array) => queued.push(s),
    flush: () => events.push('player flushed'),
    stop: async () => undefined,
  } as unknown as AssistantPlayer;
  const published: Float32Array[] = [];
  const io = meteredAssistantIo(session, player, {
    isCapturing: () => isCapturing,
    publish: (s) => published.push(s),
    onFlush: () => events.push('waveform dropped'),
  });
  return { io, sent, queued, published, events };
};

describe('meteredAssistantIo', () => {
  it('sends the microphone frame and shows it on the waveform while capturing', () => {
    const { io, sent, published } = setup();
    const frame = new Float32Array([0.1]);

    io.session.sendAudio(frame as Float32Array<ArrayBuffer>);

    expect([sent, published]).toEqual([[frame], [frame]]);
  });

  it('sends the frame but keeps it off the waveform during teardown', () => {
    const { io, sent, published } = setup(false);

    io.session.sendAudio(new Float32Array([0.1]) as Float32Array<ArrayBuffer>);

    expect([sent.length, published.length]).toEqual([1, 0]);
  });

  it('shows queued playback on the waveform, and drops it to silence when playback is cut', () => {
    const { io, queued, published, events } = setup();
    const chunk = new Float32Array([0.2]);

    io.player.enqueue(chunk as Float32Array<ArrayBuffer>);
    io.player.flush();

    expect([queued, published, events]).toEqual([[chunk], [chunk], ['player flushed', 'waveform dropped']]);
  });

  it('reads what the user hears and how much is left from the real player', () => {
    const { io } = setup();

    expect([io.player.level(), io.player.remainingSeconds()]).toEqual([0.7, 2.5]);
  });
});
