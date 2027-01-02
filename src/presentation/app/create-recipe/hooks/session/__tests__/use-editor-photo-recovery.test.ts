/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@presentation/base/utils/shrink-for-upload', () => ({ shrinkForUpload: jest.fn(async ({ uri }: { uri: string }) => uri) }));

import { act } from 'react-test-renderer';
import { PhotoPickPurpose } from '@presentation/base/photo-pick/photo-pick-purpose';
import { recoveredPhotosStore } from '@presentation/base/photo-pick/recovered-photos-store';
import { bringPhotoBack } from '@presentation/base/photo-pick/__fixtures__/bring-photo-back';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { MediaType } from '@domain/recipes/media/media-type';
import { emptyEditable } from '@presentation/app/create-recipe/model/drafting/empty-editable';
import { PhaseType } from '@presentation/app/create-recipe/model/phase-type';
import { useEditorPhotoRecovery } from '@presentation/app/create-recipe/hooks/session/use-editor-photo-recovery';

const setup = (overrides: Partial<Parameters<typeof useEditorPhotoRecovery>[0]> = {}) => {
  const fns = { flushDraft: jest.fn(async () => undefined), onStartBlank: jest.fn(), onAddMedia: jest.fn(), onOpenPhotos: jest.fn() };
  const args = { recipe: emptyEditable(), phase: PhaseType.Preview as PhaseType, activeDraftId: 'd1', draftId: undefined, editRecipeId: undefined, ...fns, ...overrides };
  const hook = renderHookIn(() => useEditorPhotoRecovery(args));
  return { hook, args, ...fns };
};
const image = (url: string) => ({ type: MediaType.Image, url });

beforeEach(() => recoveredPhotosStore.getState().clear());

describe('before the camera opens from the recipe editor', () => {
  it('writes the draft at once and notes it, so the recipe text survives too', () => {
    const { hook, flushDraft } = setup({ recipe: { ...emptyEditable(), name: 'Menemen' } });
    expect(hook.current()).toEqual({ route: '/create-recipe?draftId=d1', subjectId: 'd1', keptUris: [] });
    expect(flushDraft).toHaveBeenCalled();
  });

  it('notes the photos still on the phone beside the draft, which only holds uploaded ones', () => {
    const media = [image('https://cdn.test/cover.jpg'), image('file:///1.jpg')];
    const { hook } = setup({ recipe: { ...emptyEditable(), name: 'Menemen', media } });
    expect(hook.current()).toMatchObject({ subjectId: 'd1', keptUris: ['file:///1.jpg'] });
  });

  it('notes the earlier photos when there is no text yet, as no draft would hold them', () => {
    const { hook, flushDraft } = setup({ recipe: { ...emptyEditable(), media: [image('file:///1.jpg')] } });
    expect(hook.current()).toEqual({ route: '/create-recipe', subjectId: null, keptUris: ['file:///1.jpg'] });
    expect(flushDraft).not.toHaveBeenCalled();
  });

  it('notes the recipe when a saved one is being edited', () => {
    expect(setup({ editRecipeId: 'r1' }).hook.current()).toMatchObject({ route: '/create-recipe?editRecipeId=r1', subjectId: 'r1' });
  });
});

describe('a photo taken in the recipe editor before Android closed the app', () => {
  it('waits for the draft to load, then joins it with the photo sheet open', async () => {
    bringPhotoBack({ purpose: PhotoPickPurpose.RecipeEditor, subjectId: 'd1' });
    const { hook, args, onAddMedia, onOpenPhotos } = setup({ draftId: 'd1', phase: PhaseType.Resuming });
    await act(async () => undefined);
    expect(onAddMedia).not.toHaveBeenCalled();
    args.phase = PhaseType.Preview;
    hook.rerender();
    await act(async () => undefined);
    expect(onAddMedia).toHaveBeenCalledWith([image('file:///back.jpg')]);
    expect(onOpenPhotos).toHaveBeenCalled();
  });

  it('opens a blank recipe holding every photo when nothing was written yet', async () => {
    bringPhotoBack({ purpose: PhotoPickPurpose.RecipeEditor, keptUris: ['file:///1.jpg'] });
    const { onStartBlank, onAddMedia } = setup({ phase: PhaseType.Prompt });
    await act(async () => undefined);
    expect(onStartBlank).toHaveBeenCalledTimes(1);
    expect(onAddMedia).toHaveBeenCalledWith([image('file:///1.jpg'), image('file:///back.jpg')]);
  });

  it('goes to a new recipe when its draft could not be opened', async () => {
    bringPhotoBack({ purpose: PhotoPickPurpose.RecipeEditor, subjectId: 'd1', route: '/create-recipe?draftId=d1' });
    const { onStartBlank, onAddMedia } = setup({ phase: PhaseType.Prompt });
    await act(async () => undefined);
    expect(onStartBlank).toHaveBeenCalledTimes(1);
    expect(onAddMedia).toHaveBeenCalledWith([image('file:///back.jpg')]);
  });

  it('never joins a different draft', async () => {
    bringPhotoBack({ purpose: PhotoPickPurpose.RecipeEditor, subjectId: 'd2' });
    const { onAddMedia } = setup({ draftId: 'd1' });
    await act(async () => undefined);
    expect(onAddMedia).not.toHaveBeenCalled();
  });
});
