/**
 * On iOS the source chooser is an action sheet; it must resolve on every button, including the
 * cancel row and a dismissal, or the caller's one-flight guard would stay shut.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@infrastructure/constants/platform', () => ({ isWeb: () => false, isIos: () => true }));

import { ActionSheetIOS } from 'react-native';
import { askPickSource } from '@presentation/base/utils/ask-pick-source';
import { PickSource } from '@presentation/base/utils/pick-source';
import { t } from '@presentation/i18n';

const choose = (index: number) =>
  jest.spyOn(ActionSheetIOS, 'showActionSheetWithOptions').mockImplementation((_options, callback) => callback(index));

describe('askPickSource on iOS', () => {
  afterEach(() => jest.restoreAllMocks());

  it.each([
    ['the first row', 0, PickSource.Camera],
    ['the second row', 1, PickSource.Library],
    ['the cancel row', 2, null],
    ['a dismissal by tapping away', -1, null],
  ])('resolves for %s', async (_name, index, expected) => {
    choose(index);

    await expect(askPickSource('Photo')).resolves.toBe(expected);
  });

  it('titles the sheet and offers camera, library and cancel in that order', async () => {
    const sheet = choose(2);

    await askPickSource('Photo');

    expect(sheet.mock.calls[0]?.[0]).toMatchObject({
      title: 'Photo',
      options: [t().profile.takePhoto, t().profile.chooseFromLibrary, t().common.cancel],
      cancelButtonIndex: 2,
    });
  });
});
