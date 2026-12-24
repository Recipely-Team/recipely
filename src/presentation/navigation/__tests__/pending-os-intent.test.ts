import { OsIntentId } from '@domain/assistant/os/os-intent-id';
import { PendingOsIntent } from '@presentation/navigation/pending-os-intent';

const link = { id: OsIntentId.SearchRecipes, action: null, arg: 'mercimek' } as const;

describe('PendingOsIntent', () => {
  afterEach(() => {
    PendingOsIntent.take();
  });

  it('hands a shortcut that opened the app to whoever asks, once', () => {
    PendingOsIntent.put(link);

    expect(PendingOsIntent.take()).toBe(link);
    expect(PendingOsIntent.take()).toBeNull();
  });

  it('keeps only the latest shortcut when two arrive before the app is ready', () => {
    PendingOsIntent.put(link);
    const later = { ...link, arg: 'karnıyarık' };
    PendingOsIntent.put(later);

    expect(PendingOsIntent.take()).toBe(later);
  });

  it('has nothing pending on a normal launch', () => {
    expect(PendingOsIntent.take()).toBeNull();
  });
});
