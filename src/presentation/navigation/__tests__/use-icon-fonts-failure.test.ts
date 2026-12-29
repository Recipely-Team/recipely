/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
let mockFontError: Error | null = null;
jest.mock('expo-font', () => ({ useFonts: jest.fn(() => [true, mockFontError]) }));
jest.mock('@presentation/base/errors/failure-reporter', () => ({ FailureReporter: { trail: jest.fn(), report: jest.fn() } }));

import { FailureReporter } from '@presentation/base/errors/failure-reporter';
import { WEB_ICON_FONT_ASSETS } from '@infrastructure/constants/assets';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useIconFonts } from '@presentation/navigation/use-icon-fonts';

describe('useIconFonts when a font fails', () => {
  afterEach(() => jest.restoreAllMocks());
  beforeEach(() => {
    jest.clearAllMocks();
    mockFontError = null;
  });

  it('leaves a trace, since the icons stay blank without their font', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    mockFontError = new Error('font 404');

    renderHookIn(useIconFonts);

    expect(FailureReporter.trail).toHaveBeenCalledWith('icon fonts failed to load');
    expect(warn).toHaveBeenCalledWith('useIconFonts', mockFontError);
  });

  it('says nothing when the fonts load', () => {
    renderHookIn(useIconFonts);

    expect(FailureReporter.trail).not.toHaveBeenCalled();
  });

  it('registers the font files themselves on the web, where there is no native font table', () => {
    const react = jest.requireActual<typeof import('react')>('react');
    const expoFont = jest.requireMock<{ useFonts: jest.Mock }>('expo-font');
    let useIconFontsOnWeb: () => void = () => undefined;
    jest.isolateModules(() => {
      // The same React and font mock as this file renders with; only the platform constant is evaluated afresh.
      jest.doMock('react', () => react);
      jest.doMock('expo-font', () => expoFont);
      // eslint-disable-next-line @typescript-eslint/no-require-imports -- a fresh module registry is the only way to evaluate the platform constant again
      const { Platform } = require('react-native') as typeof import('react-native');
      Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
      // eslint-disable-next-line @typescript-eslint/no-require-imports -- same registry
      useIconFontsOnWeb = (require('@presentation/navigation/use-icon-fonts') as { useIconFonts: () => void }).useIconFonts;
    });

    renderHookIn(useIconFontsOnWeb);

    expect(expoFont.useFonts).toHaveBeenLastCalledWith(WEB_ICON_FONT_ASSETS);
  });
});
