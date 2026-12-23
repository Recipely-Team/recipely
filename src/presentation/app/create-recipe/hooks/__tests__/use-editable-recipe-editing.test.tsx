import { act } from 'react-test-renderer';
import type { MediaItem } from '@domain/recipes/media/media-item';
import { IngredientLine } from '@domain/recipes/ingredients/ingredient-line';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useEditableRecipe } from '@presentation/app/create-recipe/hooks/use-editable-recipe';

const photo = (n: number): MediaItem => ({ type: 'image', url: `https://cdn.example.com/${n}.webp` }) as unknown as MediaItem;

const mount = () => renderHookIn(() => useEditableRecipe());
type Hook = ReturnType<typeof mount>;

/** Seeds ingredients through the public handlers: the hook starts with one blank row. */
const withIngredients = (hook: Hook, ...rows: string[]) => {
  act(() => hook.current.onChangeIngredient(0, rows[0] ?? ''));
  for (const row of rows.slice(1)) act(() => hook.current.onAppendIngredient(row));
};

describe('useEditableRecipe — editing fields', () => {
  it('changes a field and leaves the others alone', () => {
    const hook = mount();
    act(() => hook.current.onUpdateField('name', 'Menemen'));
    act(() => hook.current.onUpdateField('servings', 4));
    expect(hook.current.recipe).toMatchObject({ name: 'Menemen', servings: 4 });
  });

  it('clears only the edited field\'s inline error', () => {
    const hook = mount();
    act(() => hook.current.setFieldErrors({ fields: { name: 'required', servings: 'too many' }, unmatched: ['x'] }));
    act(() => hook.current.onUpdateField('name', 'Menemen'));
    expect(hook.current.fieldErrors.fields).toEqual({ servings: 'too many' });
    expect(hook.current.fieldErrors.unmatched).toEqual(['x']);
  });

  it('keeps the same errors object when the edited field had no error', () => {
    const hook = mount();
    act(() => hook.current.setFieldErrors({ fields: { servings: 'too many' }, unmatched: [] }));
    const before = hook.current.fieldErrors;
    act(() => hook.current.onUpdateField('name', 'Menemen'));
    expect(hook.current.fieldErrors).toBe(before);
  });

  it('does not touch field errors when the media changes, since media has no inline error', () => {
    const hook = mount();
    act(() => hook.current.setFieldErrors({ fields: { name: 'required' }, unmatched: [] }));
    act(() => hook.current.onUpdateField('media', [photo(1)]));
    expect(hook.current.fieldErrors.fields).toEqual({ name: 'required' });
    expect(hook.current.recipe.media).toHaveLength(1);
  });
});

describe('useEditableRecipe — ingredients', () => {
  it('edits one row by position', () => {
    const hook = mount();
    withIngredients(hook, 'un', 'süt');
    act(() => hook.current.onChangeIngredient(1, '2 bardak süt'));
    expect(hook.current.recipe.ingredients).toEqual(['un', '2 bardak süt']);
  });

  it('removes a row, but leaves one blank row rather than an empty list', () => {
    const hook = mount();
    withIngredients(hook, 'un', 'süt');
    act(() => hook.current.onRemoveIngredient(0));
    expect(hook.current.recipe.ingredients).toEqual(['süt']);
    act(() => hook.current.onRemoveIngredient(0));
    expect(hook.current.recipe.ingredients).toEqual(['']);
  });

  it('inserts a blank ingredient inside a group, not at the end', () => {
    const hook = mount();
    withIngredients(hook, 'a', 'b', 'c');
    act(() => hook.current.onAddIngredientAt(1));
    expect(hook.current.recipe.ingredients).toEqual(['a', '', 'b', 'c']);
  });

  it('moves a row down and up, and ignores a target past either end', () => {
    const hook = mount();
    withIngredients(hook, 'a', 'b', 'c');
    act(() => hook.current.onMoveIngredient(0, 2));
    expect(hook.current.recipe.ingredients).toEqual(['b', 'c', 'a']);
    act(() => hook.current.onMoveIngredient(2, 0));
    expect(hook.current.recipe.ingredients).toEqual(['a', 'b', 'c']);
    act(() => hook.current.onMoveIngredient(0, -1));
    act(() => hook.current.onMoveIngredient(0, 3));
    expect(hook.current.recipe.ingredients).toEqual(['a', 'b', 'c']);
  });

  it('ignores moving a row from a position that holds none', () => {
    const hook = mount();
    withIngredients(hook, 'a', 'b');
    act(() => hook.current.onMoveIngredient(5, 0));
    expect(hook.current.recipe.ingredients).toEqual(['a', 'b']);
  });

  it('adds an unnamed group heading at the end', () => {
    const hook = mount();
    withIngredients(hook, 'a');
    act(() => hook.current.onAddIngredientGroup());
    expect(hook.current.recipe.ingredients).toEqual(['a', IngredientLine.heading()]);
  });

  it('removes a group and its ingredients, or only the heading when asked to keep them', () => {
    const hook = mount();
    const heading = IngredientLine.heading('Sos');
    withIngredients(hook, heading, 'domates', 'sarımsak');
    act(() => hook.current.onRemoveIngredientGroup(0, [1, 2], true));
    expect(hook.current.recipe.ingredients).toEqual(['domates', 'sarımsak']);

    const other = mount();
    withIngredients(other, heading, 'domates', 'sarımsak');
    act(() => other.current.onRemoveIngredientGroup(0, [1, 2], false));
    expect(other.current.recipe.ingredients).toEqual(['']);
  });

  it('clears the ingredients error on any ingredient edit', () => {
    const hook = mount();
    act(() => hook.current.setFieldErrors({ fields: { ingredients: 'add one' }, unmatched: [] }));
    act(() => hook.current.onAddIngredient());
    expect(hook.current.fieldErrors.fields.ingredients).toBeUndefined();
  });
});

describe('useEditableRecipe — steps', () => {
  it('edits, appends and removes steps, always keeping one row', () => {
    const hook = mount();
    act(() => hook.current.onChangeStep(0, 'Soğanı kavur'));
    act(() => hook.current.onAppendStep('Yumurtayı kır'));
    expect(hook.current.recipe.instructions).toEqual(['Soğanı kavur', 'Yumurtayı kır']);
    act(() => hook.current.onChangeStep(1, 'Yumurtayı kır, tuzla'));
    expect(hook.current.recipe.instructions).toEqual(['Soğanı kavur', 'Yumurtayı kır, tuzla']);
    act(() => hook.current.onRemoveStep(0));
    expect(hook.current.recipe.instructions).toEqual(['Yumurtayı kır, tuzla']);
    act(() => hook.current.onRemoveStep(0));
    expect(hook.current.recipe.instructions).toEqual(['']);
  });

  it('clears the instructions error when a step changes', () => {
    const hook = mount();
    act(() => hook.current.setFieldErrors({ fields: { instructions: 'add one' }, unmatched: [] }));
    act(() => hook.current.onChangeStep(0, 'x'));
    expect(hook.current.fieldErrors.fields.instructions).toBeUndefined();
  });
});

describe('useEditableRecipe — photos', () => {
  it('adds photos in order, removes one, and makes another the cover', () => {
    const hook = mount();
    act(() => hook.current.onAddMedia([photo(1), photo(2)]));
    act(() => hook.current.onAddMedia([photo(3)]));
    expect(hook.current.recipe.media.map((m) => m.url)).toEqual([photo(1).url, photo(2).url, photo(3).url]);
    act(() => hook.current.onSetCover(2));
    expect(hook.current.recipe.media[0]?.url).toBe(photo(3).url);
    act(() => hook.current.onRemoveMedia(0));
    expect(hook.current.recipe.media.map((m) => m.url)).toEqual([photo(1).url, photo(2).url]);
  });

  it('leaves the photos alone when asked to cover with a position that holds none', () => {
    const hook = mount();
    act(() => hook.current.onAddMedia([photo(1)]));
    act(() => hook.current.onSetCover(4));
    expect(hook.current.recipe.media.map((m) => m.url)).toEqual([photo(1).url]);
  });

  it('opens and closes the photos sheet', () => {
    const hook = mount();
    expect(hook.current.photosOpen).toBe(false);
    act(() => hook.current.onOpenPhotos());
    expect(hook.current.photosOpen).toBe(true);
    act(() => hook.current.onClosePhotos());
    expect(hook.current.photosOpen).toBe(false);
  });
});
