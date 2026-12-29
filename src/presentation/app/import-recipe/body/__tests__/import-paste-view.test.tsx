/**
 * The paste-a-link screen: the recognised platform, the empty and manual
 * hints, a dismissible failure, and the submit that only fires with a link.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);
let mockVm: Record<string, unknown>;
jest.mock('@presentation/app/import-recipe/hooks/use-paste-import-link', () => ({ usePasteImportLink: () => mockVm }));

import { NetworkFailure } from '@core/failure';
import { ImportLink } from '@domain/recipes/import/import-link';
import { ImportPasteView } from '@presentation/app/import-recipe/body/import-paste-view';
import { pressByLabel, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const parsed = ImportLink.create('https://www.youtube.com/watch?v=abcdefghijk');
if (!parsed.ok) throw new Error('fixture link invalid');
const LINK = parsed.value;

const vmOf = (over: Record<string, unknown> = {}) => ({
  value: '',
  onChangeValue: jest.fn(),
  isEmpty: false,
  failure: null,
  showManualHint: false,
  onPaste: jest.fn(),
  recognised: null,
  onBlur: jest.fn(),
  onDismissFailure: jest.fn(),
  submit: jest.fn(() => null),
  ...over,
});

const show = (over: Record<string, unknown> = {}) => {
  mockVm = vmOf(over);
  const fns = { onSubmit: jest.fn(), onCancel: jest.fn() };
  return { vm: mockVm as ReturnType<typeof vmOf>, fns, ...renderComponent(<ImportPasteView {...fns} />) };
};

describe('ImportPasteView', () => {
  it('cancels from the close button', () => {
    const { root, fns } = show();

    pressByLabel(root, t().common.cancel);

    expect(fns.onCancel).toHaveBeenCalled();
  });

  it('submits the link the hook accepted', () => {
    const { root, fns } = show({ submit: jest.fn(() => 'https://youtu.be/abc') });

    pressByLabel(root, t().importRecipe.pasteSubmit);

    expect(fns.onSubmit).toHaveBeenCalledWith('https://youtu.be/abc');
  });

  it('does not submit when the hook rejects the link', () => {
    const { root, fns } = show({ submit: jest.fn(() => null) });

    pressByLabel(root, t().importRecipe.pasteSubmit);

    expect(fns.onSubmit).not.toHaveBeenCalled();
  });

  it('names the recognised platform', () => {
    const { root } = show({ recognised: LINK });

    expect(textContent(root)).toEqual(expect.arrayContaining([t().importRecipe.pasteRecognised, LINK.shortForm]));
  });

  it('hides the recognised link while there is a failure', () => {
    const { root } = show({ recognised: LINK, failure: new NetworkFailure('x') });

    expect(textContent(root)).not.toContain(LINK.shortForm);
  });

  it('says the field is empty when submitted empty', () => {
    const { root } = show({ isEmpty: true });

    expect(textContent(root)).toContain(t().importRecipe.pasteEmpty);
  });

  it('suggests manual entry only when there is no failure and the field is not empty', () => {
    expect(textContent(show({ showManualHint: true }).root)).toContain(t().importRecipe.pasteManual);
    expect(textContent(show({ showManualHint: true, isEmpty: true }).root)).not.toContain(t().importRecipe.pasteManual);
    expect(textContent(show({ showManualHint: true, failure: new NetworkFailure('x') }).root)).not.toContain(t().importRecipe.pasteManual);
  });

  it('shows a failure banner that can be dismissed', () => {
    const { root, vm } = show({ failure: new NetworkFailure('x') });
    const banner = root.find((n) => typeof n.props['onDismiss'] === 'function');

    (banner.props['onDismiss'] as () => void)();

    expect(vm['onDismissFailure']).toHaveBeenCalled();
  });
});
