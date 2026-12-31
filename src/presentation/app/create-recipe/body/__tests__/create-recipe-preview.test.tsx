/**
 * The preview phase wires the header, the editor and the refine dock to the
 * screen's view model. Each is a stand-in recording its props — they have their
 * own suites; this pins what the preview hands each of them.
 */
import { pressByLabel, renderComponent } from '@presentation/base/test-support/render-component';
import { CreateRecipePreview } from '@presentation/app/create-recipe/body/create-recipe-preview';
import type { UseCreateRecipeResult } from '@presentation/app/create-recipe/model/use-create-recipe-result';
import { t } from '@presentation/i18n';

const seen: { header: Record<string, unknown>; editor: Record<string, unknown>; dock: Record<string, unknown> } = { header: {}, editor: {}, dock: {} };

jest.mock('@presentation/app/create-recipe/body/create-recipe-header', () => ({
  CreateRecipeHeader: (props: Record<string, unknown>): null => {
    seen.header = props;
    return null;
  },
}));
jest.mock('@presentation/app/create-recipe/body/recipe-preview-editor', () => ({
  RecipePreviewEditor: (props: Record<string, unknown>): null => {
    seen.editor = props;
    return null;
  },
}));
jest.mock('@presentation/app/create-recipe/body/refine-dock', () => ({
  RefineDock: (props: Record<string, unknown>): null => {
    seen.dock = props;
    return null;
  },
}));

const vmOf = (overrides: Partial<UseCreateRecipeResult> = {}): UseCreateRecipeResult =>
  ({
    headerTitle: 'New recipe',
    saveLabel: 'Save',
    isSaving: false,
    isEditingSaved: false,
    hasTopNavigation: false,
    insets: { top: 20, bottom: 30, left: 0, right: 0 },
    refining: false,
    chatExpanded: false,
    chatHistory: [],
    chatInput: '',
    canRegenerate: true,
    proposal: null,
    recipe: { name: 'Menemen' },
    fieldErrors: {},
    importReview: null,
    onClose: jest.fn(),
    onSave: jest.fn(),
    onUpdateField: jest.fn(),
    onOpenPhotos: jest.fn(),
    onCollapseChat: jest.fn(),
    ...overrides,
  }) as unknown as UseCreateRecipeResult;

const mount = (overrides: Partial<UseCreateRecipeResult> = {}) => {
  const vm = vmOf(overrides);
  return { ...renderComponent(<CreateRecipePreview vm={vm} />), vm };
};

describe('CreateRecipePreview', () => {
  it('badges a generated recipe as AI and a saved one being edited as plain', () => {
    mount();
    expect(seen.header['showAiBadge']).toBe(true);

    mount({ isEditingSaved: true });
    expect(seen.header['showAiBadge']).toBe(false);
  });

  it('does not call a recipe the cook typed by hand an AI draft', () => {
    mount({ canRegenerate: false });
    expect(seen.header['showAiBadge']).toBe(false);

    mount({ canRegenerate: false, chatHistory: [{ role: 'user', content: 'make it vegan' }] as never });
    expect(seen.header['showAiBadge']).toBe(true);
  });

  it('passes the safe-area top to the header and the bottom to the dock on a phone, none on the wide shell', () => {
    mount();
    expect(seen.header['topInset']).toBe(0);
    expect(seen.dock['bottomInset']).toBe(30);

    mount({ hasTopNavigation: true });
    expect(seen.dock['bottomInset']).toBe(0);
  });

  it('writes each edited field back under its own key', () => {
    const { vm } = mount();

    (seen.editor['onChangeName'] as (value: string) => void)('Mantı');
    (seen.editor['onChangeServings'] as (value: number) => void)(4);
    (seen.editor['onChangePrep'] as (value: number) => void)(10);

    expect(vm.onUpdateField).toHaveBeenCalledWith('name', 'Mantı');
    expect(vm.onUpdateField).toHaveBeenCalledWith('servings', 4);
    expect(vm.onUpdateField).toHaveBeenCalledWith('prepTimeMinutes', 10);
  });

  it('offers the photos sheet for a new recipe and hides it for a saved one', () => {
    const { vm } = mount();
    expect(seen.editor['onOpenPhotos']).toBe(vm.onOpenPhotos);

    mount({ isEditingSaved: true });
    expect(seen.editor['onOpenPhotos']).toBeNull();
  });

  it('shows the progress bar only while the assistant is refining', () => {
    const idle = mount();
    const busy = mount({ refining: true });

    const bars = (root: typeof idle.root): number => root.findAll((node) => node.props['colors'] !== undefined).length;
    expect(bars(busy.root)).toBeGreaterThan(bars(idle.root));
  });

  it('dims the editor behind an open transcript and collapses it on tap', () => {
    const closed = mount();
    expect(closed.root.findAll((node) => node.props['accessibilityLabel'] === t().common.close)).toHaveLength(0);

    const open = mount({ chatExpanded: true });
    pressByLabel(open.root, t().common.close);
    expect(open.vm.onCollapseChat).toHaveBeenCalledTimes(1);
  });
});
