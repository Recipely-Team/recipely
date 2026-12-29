import { ActivityIndicator } from 'react-native';
import { pressByLabel, renderComponent } from '@presentation/base/test-support/render-component';
import { EditProfileAvatar } from '@presentation/app/edit-profile/body/edit-profile-avatar';
import { t } from '@presentation/i18n';

const avatar = (isUploading: boolean) => {
  const onPick = jest.fn();
  const view = renderComponent(<EditProfileAvatar photoUri={undefined} displayName="Ada Lovelace" isUploading={isUploading} onPick={onPick} />);
  return { ...view, onPick };
};

const changeButtons = (root: ReturnType<typeof renderComponent>['root']) =>
  root.findAll((n) => n.props['accessibilityLabel'] === t().profile.changePhoto && typeof n.props['onPress'] === 'function', { deep: false });

describe('EditProfileAvatar', () => {
  it('lets the person pick a new photo from the camera badge or the link', () => {
    const { root, onPick } = avatar(false);

    pressByLabel(root, t().profile.changePhoto, 0);
    pressByLabel(root, t().profile.changePhoto, 1);

    expect(onPick).toHaveBeenCalledTimes(2);
  });

  it('shows no spinner and keeps both buttons enabled while idle', () => {
    const { root } = avatar(false);

    expect(root.findAllByType(ActivityIndicator)).toHaveLength(0);
    expect(changeButtons(root).map((b) => b.props['disabled'])).toEqual([false, false]);
  });

  it('covers the photo with a spinner and disables both buttons while an upload is running', () => {
    const { root } = avatar(true);

    expect(root.findAllByType(ActivityIndicator)).toHaveLength(1);
    expect(changeButtons(root).map((b) => b.props['disabled'])).toEqual([true, true]);
  });

  it('greys the buttons out while uploading, and only then', () => {
    const idle = changeButtons(avatar(false).root);
    const busy = changeButtons(avatar(true).root);

    expect(JSON.stringify(busy.map((b) => b.props['style']))).not.toBe(JSON.stringify(idle.map((b) => b.props['style'])));
  });
});
