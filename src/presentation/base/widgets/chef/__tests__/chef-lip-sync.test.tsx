/**
 * The symptom (owner, 2026-12-02): "the assistant should have a speaking
 * animation — there should be lip movements." The speaking chef's mouth ran a
 * fixed loop, unrelated to the voice.
 *
 * Now, while the assistant speaks, the mouth follows the live voice level:
 * nearly shut in silence, wide open on the loudest syllables.
 */
import { voiceMouth } from '@presentation/base/widgets/chef/motion/voice-mouth-animation';
import { ChefVoiceMouth } from '@presentation/base/widgets/chef/render/chef-voice-mouth';
import { AssistantMascot } from '@presentation/base/widgets/assistant/parts/assistant-mascot';
import { AssistantStatus } from '@application/assistant/session/assistant-status';
import { renderComponent } from '@presentation/base/test-support/render-component';
import { createStore } from 'zustand/vanilla';
import type { ApplicationStores } from '@application/di/application-stores';

const withSession = (level: number): Partial<ApplicationStores> =>
  ({ assistantSessionStore: createStore(() => ({ level })) }) as unknown as Partial<ApplicationStores>;

describe('the speaking chef moves its lips with the voice', () => {
  it('opens the mouth with the voice and nearly closes it in silence', () => {
    expect(voiceMouth(0).sy).toBeLessThan(0.3);
    expect(voiceMouth(1).sy).toBe(1);
    expect(voiceMouth(0.5).sy).toBeGreaterThan(voiceMouth(0.2).sy);
  });

  it('never opens past fully open, whatever the meter reports', () => {
    expect(voiceMouth(4)).toEqual(voiceMouth(1));
    expect(voiceMouth(-1)).toEqual(voiceMouth(0));
  });

  it('drives the mouth from the voice while the assistant speaks', () => {
    const { root } = renderComponent(<AssistantMascot size={48} status={AssistantStatus.Speaking} />, withSession(0.6));
    expect(root.findAllByType(ChefVoiceMouth)).toHaveLength(1);
  });

  it('leaves the mouth alone while the assistant listens or thinks', () => {
    const { root } = renderComponent(<AssistantMascot size={48} status={AssistantStatus.Listening} />, withSession(0.6));
    expect(root.findAllByType(ChefVoiceMouth)).toHaveLength(0);
  });
});
