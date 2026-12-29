import { en } from '@presentation/i18n/locales/en';
import { SourcePlatform } from '@domain/recipes/provenance/source-platform';
import { bannerCopy } from '@presentation/base/widgets/notifications/model/banner-copy';
import type { NotifItem } from '@presentation/base/widgets/notifications/model/notif-item';
import { NotifKind } from '@presentation/base/widgets/notifications/model/notif-kind';
import { notifActionText } from '@presentation/base/widgets/notifications/model/notif-action-text';

const item = (kind: NotifKind, extra: Partial<NotifItem> = {}): NotifItem => ({ id: 'n1', kind, actor: 'Buse', daysAgo: 0, read: false, target: null, ...extra });

describe('bannerCopy', () => {
  it.each([NotifKind.CreatorRecipe, NotifKind.AiDone, NotifKind.ImportDone])('leads %s with what happened and shows the recipe name beneath', (kind) => {
    const note = item(kind, { recipeName: 'Menemen' });

    expect(bannerCopy(en, note)).toEqual({ title: notifActionText(en, note), body: 'Menemen', commentText: undefined });
  });

  it('shows an empty body when a finished recipe has no name yet', () => {
    expect(bannerCopy(en, item(NotifKind.AiDone)).body).toBe('');
  });

  it('shows where a failed import came from beneath it, or nothing when that is unknown', () => {
    const named = item(NotifKind.ImportFailed, { source: { platform: SourcePlatform.Instagram, handle: 'mert' } });

    expect(bannerCopy(en, named).body).toContain('mert');
    expect(bannerCopy(en, item(NotifKind.ImportFailed)).body).toBe('');
  });

  it('shows who commented, what they did, and their own words muted', () => {
    const note = item(NotifKind.Comment, { recipeName: 'Menemen', body: 'Çok güzel olmuş!' });

    expect(bannerCopy(en, note)).toEqual({ title: 'Buse', body: notifActionText(en, note), commentText: 'Çok güzel olmuş!' });
  });

  it('shows who did it and what, for every other kind', () => {
    const note = item(NotifKind.Like, { recipeName: 'Menemen' });

    expect(bannerCopy(en, note)).toEqual({ title: 'Buse', body: notifActionText(en, note), commentText: undefined });
  });
});
