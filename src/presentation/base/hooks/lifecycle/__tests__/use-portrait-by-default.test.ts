/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockPlatform = { isWeb: false };
jest.mock('@infrastructure/constants/platform', () => ({ isWeb: () => mockPlatform.isWeb }));
const mockRestore = jest.fn();
jest.mock('@presentation/base/hooks/lifecycle/restore-default-orientation', () => ({ restoreDefaultOrientation: () => mockRestore() }));

import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { usePortraitByDefault } from '@presentation/base/hooks/lifecycle/use-portrait-by-default';

describe('usePortraitByDefault', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockPlatform.isWeb = false;
    mockRestore.mockResolvedValue(undefined);
  });

  it('puts the screen back to its default orientation when the page opens on a device', () => {
    renderHookIn(usePortraitByDefault);

    expect(mockRestore).toHaveBeenCalledTimes(1);
  });

  it('leaves the orientation alone on the web, where the browser owns it', () => {
    mockPlatform.isWeb = true;

    renderHookIn(usePortraitByDefault);

    expect(mockRestore).not.toHaveBeenCalled();
  });

  it('does not crash the page when the device refuses to change orientation', async () => {
    mockRestore.mockRejectedValue(new Error('not supported'));

    const render = (): void => void renderHookIn(usePortraitByDefault);

    expect(render).not.toThrow();
    await Promise.resolve();
  });
});
