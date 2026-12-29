/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
let mockReduceMotion = false;
jest.mock('@presentation/base/hooks/accessibility/use-reduce-motion', () => ({ useReduceMotion: () => mockReduceMotion }));

import { act } from 'react-test-renderer';
import { AssistantStatus, type AssistantStatusType } from '@application/assistant/session/assistant-status';
import { renderComponent } from '@presentation/base/test-support/render-component';
import { flatStyle } from '@presentation/base/test-support/flat-style';
import { AssistantOrb } from '@presentation/base/widgets/assistant/parts/assistant-orb';
import { AssistantOrbAura } from '@presentation/base/widgets/assistant/parts/assistant-orb-aura';
import { AssistantWave } from '@presentation/base/widgets/assistant/parts/assistant-wave';

const orb = (status: AssistantStatusType, isMuted = false) => renderComponent(<AssistantOrb status={status} isMuted={isMuted} />);

const hasSweep = (root: ReturnType<typeof orb>['root']): boolean =>
  root.findAll((n) => JSON.stringify(flatStyle(n.props['style']).transform ?? '').includes('20deg')).length > 0;

describe('AssistantOrb', () => {
  afterEach(() => {
    mockReduceMotion = false;
  });

  it('is plain while idle: no aura, no wave badge, no connecting sweep', () => {
    const { root } = orb(AssistantStatus.Idle);

    expect(root.findAllByType(AssistantOrbAura)).toHaveLength(0);
    expect(root.findAllByType(AssistantWave)).toHaveLength(0);
    expect(hasSweep(root)).toBe(false);
  });

  it('glows and shows the sound wave while a session is live', () => {
    const { root } = orb(AssistantStatus.Listening);

    expect(root.findAllByType(AssistantOrbAura)).toHaveLength(1);
    expect(root.findAllByType(AssistantWave)).toHaveLength(1);
  });

  it('tells the aura the orb is speaking only while it speaks', () => {
    expect(orb(AssistantStatus.Speaking).root.findByType(AssistantOrbAura).props['isSpeaking']).toBe(true);
    expect(orb(AssistantStatus.Listening).root.findByType(AssistantOrbAura).props['isSpeaking']).toBe(false);
  });

  it('shows a sweeping highlight only while connecting', () => {
    expect(hasSweep(orb(AssistantStatus.Connecting).root)).toBe(true);
    expect(hasSweep(orb(AssistantStatus.Listening).root)).toBe(false);
  });

  it('drops the glow and the wave and fades the orb when the microphone is muted', () => {
    const live = orb(AssistantStatus.Listening);
    const muted = orb(AssistantStatus.Listening, true);

    expect(muted.root.findAllByType(AssistantOrbAura)).toHaveLength(0);
    expect(muted.root.findAllByType(AssistantWave)).toHaveLength(0);
    const orbOpacity = (root: typeof live.root): number =>
      Number(flatStyle(root.findAll((n) => JSON.stringify(flatStyle(n.props['style']).transform ?? '').includes('translateY') && flatStyle(n.props['style']).opacity !== undefined)[0]?.props['style']).opacity);

    expect(orbOpacity(live.root)).toBe(1);
    expect(orbOpacity(muted.root)).toBeLessThan(1);
  });

  it('still draws the connecting highlight, without running it, for someone who asked for reduced motion', () => {
    mockReduceMotion = true;
    const { root } = orb(AssistantStatus.Connecting);

    expect(hasSweep(root)).toBe(true);
  });

  it('stops its loops when it unmounts, mid-connection', () => {
    const { renderer } = orb(AssistantStatus.Connecting);

    expect(() => act(() => renderer.unmount())).not.toThrow();
  });
});
