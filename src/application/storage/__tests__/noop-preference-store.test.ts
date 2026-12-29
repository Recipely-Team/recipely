import { noopPreferenceStore } from '@application/storage/noop-preference-store';

describe('noopPreferenceStore', () => {
  it('reads nothing, even right after a write', async () => {
    await noopPreferenceStore.set('language', 'tr');

    const read = await noopPreferenceStore.get('language');

    expect(read.ok && read.value).toBeNull();
  });

  it('accepts every write', async () => {
    expect((await noopPreferenceStore.set('language', 'tr')).ok).toBe(true);
  });
});
