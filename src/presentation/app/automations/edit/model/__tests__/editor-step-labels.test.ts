import { en } from '@presentation/i18n/locales/en';
import { editorStepLabels } from '@presentation/app/automations/edit/model/editor-step-labels';

describe('editorStepLabels', () => {
  it('names the four editor steps in order: post, keywords, recipe, message', () => {
    const copy = en.instagram;
    expect(editorStepLabels(en)).toEqual([copy.stepPost, copy.stepKeywords, copy.stepRecipe, copy.stepMessage]);
  });
});
