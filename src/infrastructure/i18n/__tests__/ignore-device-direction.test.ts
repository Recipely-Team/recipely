/** On a phone set to Arabic, tapping the last photo opened the first: lists counted by the phone's language. */
import { I18nManager } from 'react-native';
import { ignoreDeviceDirection } from '@infrastructure/i18n/ignore-device-direction';
import { ignoreDeviceDirection as ignoreInBrowser } from '@infrastructure/i18n/ignore-device-direction.web';

it('stops an Arabic phone from mirroring, now and from the next launch', () => {
  const allow = jest.spyOn(I18nManager, 'allowRTL');
  const swap = jest.spyOn(I18nManager, 'swapLeftAndRightInRTL');
  I18nManager.isRTL = true;
  I18nManager.getConstants().isRTL = true;

  ignoreDeviceDirection();

  expect(allow).toHaveBeenCalledWith(false);
  expect(swap).toHaveBeenCalledWith(false);
  expect([I18nManager.isRTL, I18nManager.getConstants().isRTL]).toEqual([false, false]);
});

// react-native-web has no `swapLeftAndRightInRTL`: calling it left every page of the site on its loading blocks.
it('asks nothing of I18nManager in the browser', () => {
  const allow = jest.spyOn(I18nManager, 'allowRTL').mockClear();
  ignoreInBrowser();
  expect(allow).not.toHaveBeenCalled();
});
