import { en } from '@presentation/i18n/locales/en';
import { DmSendStatus } from '@domain/instagram/activity/dm-send-status';
import { DmSendReason, type DmSendReasonType } from '@domain/instagram/activity/dm-send-reason';
import type { DmSend } from '@domain/instagram/activity/dm-send';
import { SeverityType } from '@presentation/base/theme/colors/surfaces/severity-type';
import { sendLookFor } from '@presentation/app/automations/activity/model/send-look-for';

const send = (status: DmSend['status'], reason: DmSendReasonType | null = null): DmSend => ({
  id: 's1',
  commenterUsername: 'ayşe',
  commentText: 'tarif?',
  status,
  reason,
  publicReplied: false,
  createdAt: new Date('2026-12-24T10:00:00Z'),
});

describe('sendLookFor', () => {
  it('shows a sent reply as a success check', () => {
    expect(sendLookFor(en, send(DmSendStatus.Sent))).toEqual({ label: en.instagram.statusSent, severity: SeverityType.Success, icon: 'checkmark' });
  });

  it('shows a pending reply as neutral', () => {
    const look = sendLookFor(en, send(DmSendStatus.Pending));
    expect(look.severity).toBe(SeverityType.Neutral);
    expect(look.label).toBe(en.instagram.statusPending);
  });

  it('shows a too-old failure as a warning with a clock, not as a fault', () => {
    const look = sendLookFor(en, send(DmSendStatus.Failed, DmSendReason.TooOld));
    expect(look).toEqual({ label: en.instagram.reasons.tooOld, severity: SeverityType.Warning, icon: 'time-outline' });
  });

  it.each(Object.values(DmSendReason).filter((r) => r !== DmSendReason.TooOld))('gives the %s failure its own copy and an alert icon', (reason) => {
    const look = sendLookFor(en, send(DmSendStatus.Failed, reason));
    expect(look.icon).toBe('alert');
    expect(look.label.length).toBeGreaterThan(0);
  });

  it('marks a missing permission as danger and a rate limit as a warning', () => {
    expect(sendLookFor(en, send(DmSendStatus.Failed, DmSendReason.PermissionMissing)).severity).toBe(SeverityType.Danger);
    expect(sendLookFor(en, send(DmSendStatus.Failed, DmSendReason.RateLimited)).severity).toBe(SeverityType.Warning);
  });

  it('treats a failed send with no reason as an upstream error', () => {
    const look = sendLookFor(en, send(DmSendStatus.Failed, null));
    expect(look.label).toBe(en.instagram.reasons.upstreamError);
    expect(look.severity).toBe(SeverityType.Danger);
  });
});
