import { SourcePlatform } from '@domain/recipes/provenance/source-platform';
import { en } from '@presentation/i18n/locales/en';
import { NotifKind } from '@presentation/base/widgets/notifications/model/notif-kind';
import type { NotifItem } from '@presentation/base/widgets/notifications/model/notif-item';
import { importSourceLine } from '@presentation/base/widgets/notifications/model/import-source-line';
import { notifActionText } from '@presentation/base/widgets/notifications/model/notif-action-text';

const item = (kind: NotifKind, extra: Partial<NotifItem> = {}): NotifItem => ({ id: 'n1', kind, actor: 'Buse', daysAgo: 0, read: false, target: null, ...extra });

describe('notifActionText', () => {
  it.each([
    [NotifKind.Comment, en.notifications.commented],
    [NotifKind.CookedPhoto, en.notifications.cooked],
    [NotifKind.Like, en.notifications.liked],
    [NotifKind.Favorite, en.notifications.saved],
    [NotifKind.ModerationApproved, en.notifications.modOk],
    [NotifKind.ModerationPending, en.notifications.modPending],
  ])('says what happened to the recipe, then its name, for %s', (kind, label) => {
    expect(notifActionText(en, item(kind, { recipeName: 'Menemen' }))).toBe(`${label} Menemen`);
  });

  it('leaves the name off cleanly when the recipe is gone', () => {
    expect(notifActionText(en, item(NotifKind.Like))).toBe(`${en.notifications.liked} `);
  });

  it.each([
    [NotifKind.AiDone, en.notifications.aiDoneLabel],
    [NotifKind.ImportDone, en.notifications.importDoneLabel],
    [NotifKind.ImportFailed, en.notifications.importFailedLabel],
    [NotifKind.Follow, en.notifications.followed],
  ])('uses the fixed sentence for %s', (kind, text) => {
    expect(notifActionText(en, item(kind))).toBe(text);
  });

  it('names the creator for a new recipe from someone the user follows', () => {
    expect(notifActionText(en, item(NotifKind.CreatorRecipe, { actor: 'Ayşe Mutfakta' }))).toBe('New recipe from Ayşe Mutfakta');
  });

  it('names the platform of an approved or rejected creator claim', () => {
    const creator = { platform: 'instagram' as const, handle: 'ayse' };
    expect(notifActionText(en, item(NotifKind.CreatorApproved, { creator }))).toContain('Instagram');
    expect(notifActionText(en, item(NotifKind.CreatorRejected, { creator }))).toContain('Instagram');
  });

  it('never leaves a creator row blank when the platform is not known', () => {
    expect(notifActionText(en, item(NotifKind.CreatorApproved))).toBe(en.notifications.genericLabel);
    expect(notifActionText(en, item(NotifKind.CreatorRejected))).toBe(en.notifications.genericLabel);
  });

  it('shows the recipe name for a generic notification, or the generic label without one', () => {
    expect(notifActionText(en, item(NotifKind.Generic, { recipeName: 'Menemen' }))).toBe('Menemen');
    expect(notifActionText(en, item(NotifKind.Generic))).toBe(en.notifications.genericLabel);
  });
});

describe('importSourceLine', () => {
  it('puts an @ before an Instagram or TikTok account', () => {
    expect(importSourceLine(en, { platform: SourcePlatform.Instagram, handle: 'ayse' })).toBe('Imported from @ayse on Instagram');
    expect(importSourceLine(en, { platform: SourcePlatform.TikTok, handle: 'ayse' })).toContain('@ayse');
  });

  it.each([SourcePlatform.Facebook, SourcePlatform.YouTube, SourcePlatform.Pinterest, SourcePlatform.Web])('names the %s source without an @', (platform) => {
    const line = importSourceLine(en, { platform, handle: 'Ayşe Mutfakta' });
    expect(line).toContain('Ayşe Mutfakta');
    expect(line).not.toContain('@');
  });

  it('uses the plain sentence when the importer reported no account', () => {
    expect(importSourceLine(en, { platform: SourcePlatform.Web })).toBe(en.recipes.originWebA11y);
    expect(importSourceLine(en, { platform: SourcePlatform.Instagram })).toBe(en.recipes.originInstagramA11y);
  });
});
