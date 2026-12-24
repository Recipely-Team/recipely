/**
 * The activity of one automation: each DM attempt reads as sent, waiting or
 * failed-with-a-reason, and the summary filters and pauses the rule.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);

import { act } from 'react-test-renderer';
import type { DmSend } from '@domain/instagram/activity/dm-send';
import { DmSendReason } from '@domain/instagram/activity/dm-send-reason';
import { DmSendStatus } from '@domain/instagram/activity/dm-send-status';
import { dmRuleOf } from '@application/instagram/__fixtures__/instagram-fixtures';
import { ActivitySummary } from '@presentation/app/automations/activity/body/activity-summary';
import { SendRow } from '@presentation/app/automations/activity/items/send-row';
import { SendFilter } from '@presentation/app/automations/activity/model/send-filter';
import { pressByText, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';
import { pinDate } from '@presentation/base/test-support/clock/pin-date';

pinDate();

const sendOf = (over: Partial<DmSend> = {}): DmSend => ({
  id: 's1',
  commenterUsername: 'ayse_k',
  commentText: 'tarif lütfen',
  status: DmSendStatus.Sent,
  reason: null,
  publicReplied: false,
  createdAt: new Date(Date.now() - 60_000),
  ...over,
});

describe('SendRow', () => {
  it('shows the commenter, their comment and a sent status', () => {
    const { root } = renderComponent(<SendRow send={sendOf()} />);

    expect(textContent(root)).toEqual(expect.arrayContaining(['A', '@ayse_k', t().instagram.statusSent]));
    expect(textContent(root).join(' ')).toContain('tarif lütfen');
  });

  it('calls an unknown commenter "someone" and omits a missing comment', () => {
    const { root } = renderComponent(<SendRow send={sendOf({ commenterUsername: null, commentText: null })} />);

    expect(textContent(root)).toContain(t().instagram.someone);
    expect(textContent(root).join(' ')).not.toContain('“');
  });

  it('shows a pending send as waiting', () => {
    const { root } = renderComponent(<SendRow send={sendOf({ status: DmSendStatus.Pending })} />);

    expect(textContent(root)).toContain(t().instagram.statusPending);
  });

  it.each([
    [DmSendReason.TooOld, 'tooOld'],
    [DmSendReason.RateLimited, 'rateLimited'],
    [DmSendReason.PermissionMissing, 'permissionMissing'],
    [DmSendReason.RecipeUnavailable, 'recipeUnavailable'],
  ] as const)('explains a failed send by its reason %s', (reason, key) => {
    const { root } = renderComponent(<SendRow send={sendOf({ status: DmSendStatus.Failed, reason })} />);

    expect(textContent(root)).toContain(t().instagram.reasons[key]);
  });

  it('treats a failure with no reason as an upstream error', () => {
    const { root } = renderComponent(<SendRow send={sendOf({ status: DmSendStatus.Failed, reason: null })} />);

    expect(textContent(root)).toContain(t().instagram.reasons.upstreamError);
  });

  it('notes when the public reply was posted too', () => {
    const { root } = renderComponent(<SendRow send={sendOf({ publicReplied: true })} />);

    expect(textContent(root).join(' ')).toContain(t().instagram.publicReplied);
  });
});

describe('ActivitySummary', () => {
  it('shows the rule, its sent count and filters the list when a tab is pressed', () => {
    const onFilter = jest.fn();
    const { root } = renderComponent(
      <ActivitySummary rule={dmRuleOf({ sentCount: 1234 })} isPaused={false} filter={SendFilter.All} onFilter={onFilter} onToggle={jest.fn()} />,
    );

    expect(textContent(root).join(' ')).toContain('Menemen');
    pressByText(root, t().instagram.filterFailed);

    expect(onFilter).toHaveBeenCalledWith(SendFilter.Failed);
  });

  it('pauses the rule from the switch, which is locked while the connection is paused', () => {
    const onToggle = jest.fn();
    const live = renderComponent(<ActivitySummary rule={dmRuleOf()} isPaused={false} filter={SendFilter.All} onFilter={jest.fn()} onToggle={onToggle} />);
    const toggle = live.root.find((n) => n.props['accessibilityRole'] === 'switch' && typeof n.props['onValueChange'] === 'function');
    act(() => (toggle.props['onValueChange'] as (v: boolean) => void)(false));
    expect(onToggle).toHaveBeenCalledWith(false);

    const paused = renderComponent(<ActivitySummary rule={dmRuleOf()} isPaused filter={SendFilter.All} onFilter={jest.fn()} onToggle={onToggle} />);
    expect(paused.root.find((n) => n.props['accessibilityRole'] === 'switch' && typeof n.props['onValueChange'] === 'function').props['disabled']).toBe(true);
  });

  it('falls back to the recipe id when the recipe was deleted', () => {
    const { root } = renderComponent(
      <ActivitySummary rule={dmRuleOf({ recipe: null, recipeId: 'gone-1' })} isPaused={false} filter={SendFilter.All} onFilter={jest.fn()} onToggle={jest.fn()} />,
    );

    expect(textContent(root)).toContain('gone-1');
  });
});
