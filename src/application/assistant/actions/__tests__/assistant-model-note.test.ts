import { AssistantModelNote } from '@application/assistant/actions/assistant-model-note';

describe('AssistantModelNote', () => {
  it('names the query that found nothing and tells the model to ask before creating', () => {
    const note = AssistantModelNote.searchFoundNothing('çılbır');

    expect(note).toContain('"çılbır"');
    expect(note).toContain('generateRecipe');
  });

  it('names the collection that was made on the way', () => {
    expect(AssistantModelNote.collectionMadeForRecipe('Tatlılar')).toContain('"Tatlılar"');
  });
});
