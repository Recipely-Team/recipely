import { AssistantAction } from '@domain/assistant/actions/assistant-action-type';
import { StoreStatus } from '@application/store/store-status';
import { renderAssistantHook } from '@presentation/base/test-support/render-assistant-hook';
import type { ProfileStatsState } from '@presentation/app/profile/model/profile-stats-state';
import { useAssistantProfileScreenActions } from '@presentation/app/profile/hooks/use-assistant-profile-screen-actions';

const LOADED = { status: StoreStatus.Loaded, recipeCount: 12, totalLikes: 340, totalViews: 5600, savedCount: 7 } as unknown as ProfileStatsState;
const LOADING = { status: StoreStatus.Loading } as unknown as ProfileStatsState;

const mount = (stats: ProfileStatsState) => {
  const onPickAvatar = jest.fn();
  const onEditProfile = jest.fn();
  const { registry } = renderAssistantHook(() =>
    useAssistantProfileScreenActions({ displayName: 'Ayşe', handle: 'ayseusta', bio: 'Home cook', stats, onPickAvatar, onEditProfile }),
  );
  return { registry, onPickAvatar, onEditProfile };
};

describe('useAssistantProfileScreenActions', () => {
  it('puts the name and the counts on the screen line once the counts are loaded', () => {
    const { registry } = mount(LOADED);

    expect(registry.screenContext).toContain('name=Ayşe');
    expect(registry.screenContext).toContain('recipes=12');
    expect(registry.screenContext).toContain('likes=340');
    expect(registry.screenContext).toContain('views=5600');
    expect(registry.screenContext).toContain('saved=7');
  });

  it('puts only the name on the screen line while the counts are not loaded, rather than zeros', () => {
    const { registry } = mount(LOADING);

    expect(registry.screenContext).toContain('name=Ayşe');
    expect(registry.screenContext).not.toContain('recipes=');
  });

  it('reads the handle, the bio and the page rows aloud on request', () => {
    const { registry } = mount(LOADED);

    expect(registry.screenReading).toContain('handle=ayseusta');
    expect(registry.screenReading).toContain('bio=Home cook');
    expect(registry.screenReading).toContain('editProfile');
    expect(registry.screenReading).toContain('settings');
  });

  it('opens the photo picker and says it is waiting for the user to choose', async () => {
    const { registry, onPickAvatar } = mount(LOADED);

    expect(await registry.run(AssistantAction.AttachPhoto)).toMatchObject({ ok: true, awaiting: true });
    expect(onPickAvatar).toHaveBeenCalledTimes(1);
  });

  it('opens the profile editor', async () => {
    const { registry, onEditProfile } = mount(LOADED);

    expect(await registry.run(AssistantAction.UpdateProfile)).toMatchObject({ ok: true });
    expect(onEditProfile).toHaveBeenCalledTimes(1);
  });
});
