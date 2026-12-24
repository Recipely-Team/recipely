import { DmSendReason } from '@domain/instagram/activity/dm-send-reason';
import { DmSendStatus } from '@domain/instagram/activity/dm-send-status';
import { InstagramMediaType } from '@domain/instagram/instagram-media-type';
import type { DmRuleDto } from '@infrastructure/instagram/dtos/dm-rule-dto';
import type { DmSendDto } from '@infrastructure/instagram/dtos/dm-send-dto';
import type { InstagramConnectionDto } from '@infrastructure/instagram/dtos/instagram-connection-dto';
import { readDate } from '@infrastructure/instagram/read/read-date';
import { toDmRule } from '@infrastructure/instagram/read/to-dm-rule';
import { toDmSend } from '@infrastructure/instagram/read/to-dm-send';
import { toInstagramConnection } from '@infrastructure/instagram/read/to-instagram-connection';
import { toInstagramLinkResult } from '@infrastructure/instagram/read/to-instagram-link-result';
import { toInstagramMedia } from '@infrastructure/instagram/read/to-instagram-media';
import { toDmRuleChangesRequest } from '@infrastructure/instagram/write/to-dm-rule-changes-request';

const connectionDto = (overrides: Partial<InstagramConnectionDto> = {}): InstagramConnectionDto => ({
  connected: true, available: true, username: 'mertmutfakta', igUserId: '1', status: 'active',
  tokenExpiresAt: '2027-01-01T00:00:00.000Z', connectedAt: '2026-10-01T00:00:00.000Z', ...overrides,
});

const sendDto = (overrides: Partial<DmSendDto> = {}): DmSendDto => ({
  id: 's1', commentId: 'c1', commenterUsername: 'ayse', commentText: 'tarif', status: 'sent', reason: null,
  publicReplied: false, createdAt: '2026-10-02T10:00:00.000Z', sentAt: null, ...overrides,
});

const ruleDto = (overrides: Partial<DmRuleDto> = {}): DmRuleDto => ({
  id: 'r1', mediaId: 'm1', media: { permalink: null, thumbnailUrl: null, caption: 'Menemen' }, keywords: ['tarif'], recipeId: 'rec1',
  recipe: { id: 'rec1', name: 'Menemen', image: null }, dmText: 'Merhaba {link}', publicReplyText: null, enabled: true, sentCount: 2,
  createdAt: '2026-10-01T10:00:00.000Z', updatedAt: '2026-10-01T10:00:00.000Z', ...overrides,
});

describe('readDate', () => {
  it.each([
    ['null', null],
    ['text that is not a date', 'yesterday-ish'],
    ['an empty string', ''],
  ])('reads %s as no date', (_name, raw) => {
    expect(readDate(raw)).toBeNull();
  });

  it('reads an ISO timestamp', () => {
    expect(readDate('2026-10-01T10:00:00.000Z')?.toISOString()).toBe('2026-10-01T10:00:00.000Z');
  });
});

describe('toInstagramConnection', () => {
  it('reads an active connection with its dates', () => {
    const result = toInstagramConnection(connectionDto());
    expect(result.ok && [result.value.isConnected, result.value.isActive, result.value.displayHandle]).toEqual([true, true, '@mertmutfakta']);
  });

  it('reads a never-connected account (null status, null dates) without failing', () => {
    const result = toInstagramConnection(connectionDto({ connected: false, username: null, status: null, tokenExpiresAt: null, connectedAt: null }));
    expect(result.ok && result.value.isConnected).toBe(false);
  });

  it('fails on a status this build does not know, so a newer server never reads as connected', () => {
    expect(toInstagramConnection(connectionDto({ status: 'banned' })).ok).toBe(false);
  });

  it('keeps an unreadable token date as unknown rather than failing the whole connection', () => {
    expect(toInstagramConnection(connectionDto({ tokenExpiresAt: 'soon' })).ok).toBe(true);
  });
});

describe('toInstagramLinkResult', () => {
  it('reads the connection and the creator-tag outcome', () => {
    const result = toInstagramLinkResult({ connection: connectionDto(), creatorTag: 'approved' });
    expect(result.ok && result.value.creatorTag).toBe('approved');
  });

  it('fails when the connection inside is unreadable', () => {
    expect(toInstagramLinkResult({ connection: connectionDto({ status: 'banned' }), creatorTag: 'approved' }).ok).toBe(false);
  });

  it('fails on a creator-tag outcome this build does not know', () => {
    expect(toInstagramLinkResult({ connection: connectionDto(), creatorTag: 'maybe' }).ok).toBe(false);
  });
});

describe('toDmSend', () => {
  it('reads a sent DM', () => {
    const result = toDmSend(sendDto());
    expect(result.ok && [result.value.status, result.value.reason, result.value.commenterUsername]).toEqual([DmSendStatus.Sent, null, 'ayse']);
  });

  it('fails a row whose status is unknown, so the list skips it', () => {
    expect(toDmSend(sendDto({ status: 'teleported' })).ok).toBe(false);
  });

  it('reads an unknown failure reason as an upstream error instead of hiding the failure from the user', () => {
    const result = toDmSend(sendDto({ status: 'failed', reason: 'solar_flare' }));
    expect(result.ok && result.value.reason).toBe(DmSendReason.UpstreamError);
  });

  it('reads a known failure reason as itself', () => {
    const result = toDmSend(sendDto({ status: 'failed', reason: DmSendReason.TooOld }));
    expect(result.ok && result.value.reason).toBe(DmSendReason.TooOld);
  });

  it('falls back to the epoch for a send date that does not parse', () => {
    const result = toDmSend(sendDto({ createdAt: 'whenever' }));
    expect(result.ok && result.value.createdAt.getTime()).toBe(0);
  });
});

describe('toDmRule', () => {
  it('reads a rule with its recipe', () => {
    const result = toDmRule(ruleDto());
    expect(result.ok && [result.value.recipe?.name, result.value.sentCount]).toEqual(['Menemen', 2]);
  });

  it('reads a rule whose recipe was deleted (null recipe), even with a creation date that does not parse', () => {
    const result = toDmRule(ruleDto({ recipe: null, createdAt: 'whenever' }));
    expect(result.ok && [result.value.recipe, result.value.recipeId]).toEqual([null, 'rec1']);
  });

  it('fails a rule with no id, so the list skips it', () => {
    expect(toDmRule(ruleDto({ id: ' ' })).ok).toBe(false);
  });
});

describe('toInstagramMedia', () => {
  const media = { id: 'm1', mediaType: 'VIDEO', thumbnailUrl: 'https://cdn.test/1.jpg', caption: 'x', permalink: 'https://instagram.com/reel/1', timestamp: null };

  it('reads a post', () => {
    const result = toInstagramMedia(media);
    expect(result.ok && [result.value.id, result.value.mediaType]).toEqual(['m1', InstagramMediaType.Video]);
  });

  it.each([[''], ['   ']])('refuses a post with the id %p, since no rule could point at it', (id) => {
    expect(toInstagramMedia({ ...media, id }).ok).toBe(false);
  });

  it('reads a blank thumbnail as no thumbnail, and an unknown media type as an image', () => {
    const result = toInstagramMedia({ ...media, thumbnailUrl: '  ', mediaType: 'HOLOGRAM' });
    expect(result.ok && [result.value.thumbnailUrl, result.value.mediaType]).toEqual([null, InstagramMediaType.Image]);
  });
});

describe('toDmRuleChangesRequest', () => {
  it('sends an empty body when nothing changed', () => {
    expect(toDmRuleChangesRequest({})).toEqual({});
  });

  it('sends exactly the fields that changed, a cleared public reply as null and a switched-off rule as false', () => {
    expect(toDmRuleChangesRequest({ keywords: ['a', 'b'], recipeId: 'rec2', dmText: 'Hi {link}', publicReplyText: null, enabled: false })).toEqual({
      keywords: ['a', 'b'], recipeId: 'rec2', dmText: 'Hi {link}', publicReplyText: null, enabled: false,
    });
  });
});
