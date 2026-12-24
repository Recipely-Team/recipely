import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useFileDrop } from '@presentation/app/import-recipe/hooks/file/use-file-drop';

describe('useFileDrop (phone)', () => {
  it('is never dragging, since a phone has nothing to drag from', () => {
    const hook = renderHookIn(() => useFileDrop(jest.fn()));
    expect(hook.current).toBe(false);
  });
});
