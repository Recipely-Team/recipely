import type { AlarmAudioServiceInterface } from '@domain/audio/alarm-audio-service-interface';
import { Numbers } from '@shared-kernel/core';

/**
 * Recording test double for `AlarmAudioServiceInterface`. It plays no audio but tracks
 * how many times the alarm was started/stopped and whether it is currently
 * "playing", so tests can assert overlay start/stop wiring without the platform
 * audio subsystem.
 */
export class FakeAlarmAudioService implements AlarmAudioServiceInterface {
  startCount = Numbers.zero;
  stopCount = Numbers.zero;
  isPlaying = false;

  start(): Promise<void> {
    this.startCount++;
    this.isPlaying = true;
    return Promise.resolve();
  }

  stop(): Promise<void> {
    this.stopCount++;
    this.isPlaying = false;
    return Promise.resolve();
  }
}
