import type { RecipeDraft } from '@domain/drafts/recipe-draft';
import type { DraftRecipeSnapshot } from '@domain/drafts/draft-recipe-snapshot';
import { draftTitle, namesTheDraft, resumeLine } from '@presentation/app/create-recipe/model/assistant/draft-screen-lines';

const draftWith = (snapshot: DraftRecipeSnapshot): RecipeDraft => ({
  id: 'd1',
  ownerId: 'u1',
  prompt: '',
  snapshot,
  chatHistory: [],
  createdAt: new Date('2026-06-15T12:00:00.000Z'),
  updatedAt: new Date('2026-06-15T12:00:00.000Z'),
});

describe('draftTitle', () => {
  it('names the draft by its trimmed name', () => {
    expect(draftTitle(draftWith({ name: '  Mercimek Çorbası ' }))).toBe('Mercimek Çorbası');
  });

  it('calls a draft that has no name yet "untitled", as a generated one reaches the editor', () => {
    expect(draftTitle(draftWith({}))).toBe('untitled');
  });

  it('calls a draft whose name is only spaces "untitled"', () => {
    expect(draftTitle(draftWith({ name: '   ' }))).toBe('untitled');
  });
});

describe('resumeLine', () => {
  it('says there is no draft, and nothing to resume, before one exists', () => {
    expect(resumeLine(null)).toBe('draft=none');
  });

  it('offers the resumable draft by its name', () => {
    expect(resumeLine(draftWith({ name: 'Menemen' }))).toContain('resumable=Menemen');
  });
});

describe('namesTheDraft', () => {
  it('takes "continue my draft" (no name) as the one draft on offer', () => {
    expect(namesTheDraft(undefined, draftWith({ name: 'Menemen' }))).toBe(true);
    expect(namesTheDraft('', draftWith({ name: 'Menemen' }))).toBe(true);
  });

  it('matches a spoken part of the name, or a sentence that contains the name', () => {
    expect(namesTheDraft('mene', draftWith({ name: 'Menemen' }))).toBe(true);
    expect(namesTheDraft('open the menemen draft', draftWith({ name: 'Menemen' }))).toBe(true);
  });

  it('does not take another recipe name for this draft', () => {
    expect(namesTheDraft('baklava', draftWith({ name: 'Menemen' }))).toBe(false);
  });
});
