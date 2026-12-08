/**
 * The symptom: on a slow phone the app kept the CPU and GPU busy on every
 * screen, even while the user only read. The idle assistant button looped its
 * ring for ever and animated its chef (~16 parts) for ever — on every screen,
 * for as long as the app was open.
 *
 * The button now pulses `ringPulses` times with the chef moving, then both
 * rest: no animation runs while nothing changes. The same holds for a status
 * that lasts — the "sorry" chef after a refused microphone looped for ever too.
 */

import { useState } from 'react';
import { act } from 'react-test-renderer';
import { AssistantFab } from '@presentation/base/widgets/assistant/views/assistant-fab';
import { AssistantStatus, type AssistantStatusType } from '@application/assistant/session/assistant-status';
import { assistantMetrics } from '@presentation/base/widgets/assistant/assistant-metrics';
import { ChefMoving } from '@presentation/base/widgets/chef/render/chef-moving';
import { ChefStill } from '@presentation/base/widgets/chef/render/chef-still';
import { renderComponent } from '@presentation/base/test-support/render-component';

describe('the idle assistant button rests after a few pulses', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('moves the chef while it pulses, then holds it still', () => {
    const { root } = renderComponent(<AssistantFab status={AssistantStatus.Idle} onOpen={jest.fn()} />);
    expect(root.findAllByType(ChefMoving)).toHaveLength(1);

    act(() => {
      jest.advanceTimersByTime(assistantMetrics.ringDurationMs * (assistantMetrics.ringPulses + 1));
    });

    expect(root.findAllByType(ChefMoving)).toHaveLength(0);
    expect(root.findAllByType(ChefStill)).toHaveLength(1);
  });

  it('keeps pulsing until the last pulse is done', () => {
    const { root } = renderComponent(<AssistantFab status={AssistantStatus.Idle} onOpen={jest.fn()} />);

    act(() => {
      jest.advanceTimersByTime(assistantMetrics.ringDurationMs * (assistantMetrics.ringPulses - 1));
    });

    expect(root.findAllByType(ChefMoving)).toHaveLength(1);
  });

  it('also rests in a lasting non-idle state, such as "sorry" after a refused microphone', () => {
    const control: { setStatus?: (status: AssistantStatusType) => void } = {};
    const Harness = (): React.JSX.Element => {
      const [status, setStatus] = useState<AssistantStatusType>(AssistantStatus.Idle);
      control.setStatus = setStatus;
      return <AssistantFab status={status} onOpen={jest.fn()} />;
    };
    const rendered = renderComponent(<Harness />);
    act(() => {
      jest.advanceTimersByTime(assistantMetrics.ringDurationMs * (assistantMetrics.ringPulses + 1));
    });
    act(() => control.setStatus?.(AssistantStatus.Unavailable));
    expect(rendered.root.findAllByType(ChefMoving)).toHaveLength(1);

    act(() => {
      jest.advanceTimersByTime(assistantMetrics.ringDurationMs * (assistantMetrics.ringPulses + 1));
    });

    expect(rendered.root.findAllByType(ChefMoving)).toHaveLength(0);
  });
});
