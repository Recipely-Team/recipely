import { NotificationEntity } from '@domain/notifications/notification-entity';
import type { NotificationEntityProps } from '@domain/notifications/notification-entity-props';

const makeProps = (overrides: Partial<NotificationEntityProps> = {}): NotificationEntityProps => ({
  id: 'n1',
  type: 'like',
  senderId: 'sender-1',
  senderDisplayName: 'Buse',
  senderPhotoUrl: null,
  recipeId: 'recipe-1',
  recipeTitle: 'Panna Cotta',
  commentId: null,
  draftId: null,
  message: null,
  sourcePlatform: null,
  sourceHandle: null,
  read: false,
  createdAt: new Date('2026-06-01T12:00:00.000Z'),
  ...overrides,
});

const build = (overrides: Partial<NotificationEntityProps> = {}): NotificationEntity => {
  const result = NotificationEntity.create(makeProps(overrides));
  if (!result.ok) {
    throw new Error('Test setup expected a valid Notification');
  }
  return result.value;
};

describe('NotificationEntity.target', () => {
  it('targets the exact comment when commentId and recipeId are both present', () => {
    const notification = build({
      type: 'comment',
      recipeId: 'recipe-1',
      commentId: 'comment-9',
    });

    expect(notification.target()).toEqual({
      kind: 'comment',
      recipeId: 'recipe-1',
      commentId: 'comment-9',
    });
  });

  it('targets the recipe when only recipeId is present', () => {
    const notification = build({ type: 'like', recipeId: 'recipe-1', commentId: null });

    expect(notification.target()).toEqual({ kind: 'recipe', recipeId: 'recipe-1' });
  });

  it('has no destination for a follow notification with no recipeId', () => {
    const notification = build({
      type: 'follow',
      recipeId: null,
      recipeTitle: null,
      commentId: null,
    });

    expect(notification.target()).toBeNull();
  });
});

describe('NotificationEntity — asRead', () => {
  it('returns a read copy and leaves the original unchanged', () => {
    const unread = build({ read: false });

    const read = unread.asRead();

    expect(read.read).toBe(true);
    expect(read.id).toBe(unread.id);
    expect(unread.read).toBe(false);
  });

  it('returns the same instance when already read', () => {
    const notification = build({ read: true });

    expect(notification.asRead()).toBe(notification);
  });
});

describe('NotificationEntity.target — a draft that became a recipe', () => {
  // An Instagram import announces the draft it produced. Publishing that draft
  // deletes it, and the server sets `recipeId` on the same notification — so a
  // notification can carry both. Reading the draft first sent the user to a row
  // publishing had removed, and they got an error instead of the recipe that
  // now exists.
  it('opens the recipe, not the draft, once both are present', () => {
    const notification = build({ recipeId: 'recipe-9', draftId: 'draft-9' });

    expect(notification.target()).toEqual({ kind: 'recipe', recipeId: 'recipe-9' });
  });

  it('still opens the draft while the import is unpublished', () => {
    const notification = build({ recipeId: null, draftId: 'draft-9' });

    expect(notification.target()).toEqual({ kind: 'draft', draftId: 'draft-9' });
  });

  // A comment always accompanies a recipe, so it must keep outranking both.
  it('still opens the comment when one is attached', () => {
    const notification = build({ recipeId: 'recipe-9', commentId: 'comment-9', draftId: 'draft-9' });

    expect(notification.target()).toEqual({
      kind: 'comment', recipeId: 'recipe-9', commentId: 'comment-9',
    });
  });
});

describe('NotificationEntity.target — a creator decision', () => {
  it.each(['creator_approved', 'creator_rejected'])('%s opens the creator account settings for its platform', (type) => {
    expect(build({ type, creatorPlatform: 'tiktok', sourceHandle: 'mert.mutfakta' }).target()).toEqual({
      kind: 'creator_account',
      platform: 'tiktok',
    });
  });
});

describe('NotificationEntity.isFailedImport', () => {
  it('is a failed import when an import_done carries neither a draft nor a recipe', () => {
    expect(build({ type: 'import_done', recipeId: null }).isFailedImport).toBe(true);
  });

  it('is a finished import while a draft is behind it', () => {
    expect(build({ type: 'import_done', recipeId: null, draftId: 'd1' }).isFailedImport).toBe(false);
  });

  it('never applies to another type with no destination', () => {
    expect(build({ type: 'follow', recipeId: null }).isFailedImport).toBe(false);
  });
});

describe('NotificationEntity.create', () => {
  it.each(['', '   '])('returns ValidationFailure when the id is %j', (id) => {
    const result = NotificationEntity.create(makeProps({ id }));

    expect(result.ok).toBe(false);
  });

  it('exposes what it was built from', () => {
    const entity = build({
      message: 'Ayşe tarifini beğendi', sourcePlatform: null, sourceHandle: '@ayse', senderPhotoUrl: 'https://img/p.png', commentId: 'c1',
    });

    expect(entity).toMatchObject({
      type: 'like', senderId: 'sender-1', senderDisplayName: 'Buse', senderPhotoUrl: 'https://img/p.png',
      recipeId: 'recipe-1', recipeTitle: 'Panna Cotta', commentId: 'c1', message: 'Ayşe tarifini beğendi',
      sourcePlatform: null, sourceHandle: '@ayse', read: false,
    });
    expect(entity.createdAt).toEqual(new Date('2026-06-01T12:00:00.000Z'));
  });

  it('has no creator platform unless one was given', () => {
    expect(build().creatorPlatform).toBeNull();
    expect(build({ creatorPlatform: 'instagram' }).creatorPlatform).toBe('instagram');
  });
});
