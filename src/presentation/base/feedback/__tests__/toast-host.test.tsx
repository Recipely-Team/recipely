/** The toast stack: nothing when empty, every queued toast otherwise, newest last, and a burst never floods the screen. */
import { act } from 'react-test-renderer';
import { MAX_VISIBLE_TOASTS } from '@presentation/base/feedback/toast-model';
import { ToastHost } from '@presentation/base/feedback/toast-host';
import { toastStore } from '@presentation/base/feedback/toast-store';
import { renderComponent, textContent } from '@presentation/base/test-support/render-component';

afterEach(() => {
  act(() => toastStore.getState().clear());
});

describe('ToastHost', () => {
  it('draws nothing while no toast is queued', () => {
    const { root } = renderComponent(<ToastHost />);

    expect(textContent(root)).toEqual([]);
  });

  it('shows a toast as it is queued and removes it once dismissed', () => {
    const { root } = renderComponent(<ToastHost />);

    let id = '';
    act(() => {
      id = toastStore.getState().show({ message: 'Saved to favourites', severity: 'success' });
    });
    expect(textContent(root)).toContain('Saved to favourites');

    act(() => toastStore.getState().dismiss(id));
    expect(textContent(root)).not.toContain('Saved to favourites');
  });

  it('keeps only the most recent toasts when a burst arrives', () => {
    const { root } = renderComponent(<ToastHost />);

    act(() => {
      for (let n = 0; n <= MAX_VISIBLE_TOASTS; n += 1) toastStore.getState().show({ message: `toast ${String(n)}`, severity: 'success' });
    });

    const shown = textContent(root).filter((text) => text.startsWith('toast '));
    expect(shown).toHaveLength(MAX_VISIBLE_TOASTS);
    expect(shown).not.toContain('toast 0');
    expect(shown).toContain(`toast ${String(MAX_VISIBLE_TOASTS)}`);
  });
});
