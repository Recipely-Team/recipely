import type { RecipeDraft } from '@domain/drafts/recipe-draft';
import type { DraftRecipeSnapshot } from '@domain/drafts/draft-recipe-snapshot';
import { MediaType } from '@domain/recipes/media/media-type';
import { renderComponent, pressByLabel, textContent } from '@presentation/base/test-support/render-component';
import { DraftCard } from '@presentation/app/my-recipes/items/draft-card';
import { RecipeImage } from '@presentation/base/widgets/media/recipe-image';
import { t } from '@presentation/i18n';

const draftOf = (snapshot: DraftRecipeSnapshot): RecipeDraft => ({
  id: 'd1',
  ownerId: 'u1',
  prompt: 'a quick pasta',
  snapshot,
  chatHistory: [],
  createdAt: new Date('2026-07-01T10:00:00.000Z'),
  updatedAt: new Date('2026-07-02T10:00:00.000Z'),
});

const renderCard = (snapshot: DraftRecipeSnapshot) => {
  const onOpen = jest.fn();
  const onDelete = jest.fn();
  const view = renderComponent(<DraftCard draft={draftOf(snapshot)} onOpen={onOpen} onDelete={onDelete} />);
  return { ...view, onOpen, onDelete };
};

describe('DraftCard', () => {
  it('opens the draft by id when the row is tapped', () => {
    const { root, onOpen, onDelete } = renderCard({ name: 'Menemen' });

    pressByLabel(root, 'Menemen');

    expect(onOpen).toHaveBeenCalledWith('d1');
    expect(onDelete).not.toHaveBeenCalled();
  });

  it('deletes the draft by id from its own button without opening it', () => {
    const { root, onOpen, onDelete } = renderCard({ name: 'Menemen' });

    pressByLabel(root, t().drafts.delete);

    expect(onDelete).toHaveBeenCalledWith('d1');
    expect(onOpen).not.toHaveBeenCalled();
  });

  it.each([[undefined], [''], ['   ']])('calls a draft with name %p untitled, in the row and for screen readers', (name) => {
    const { root } = renderCard(name === undefined ? {} : { name });

    expect(textContent(root)).toContain(t().drafts.untitled);
    expect(root.findAll((n) => n.props['accessibilityLabel'] === t().drafts.untitled).length).toBeGreaterThan(0);
  });

  it('trims the name it shows', () => {
    const { root } = renderCard({ name: '  Kuru fasulye  ' });

    expect(textContent(root)).toContain('Kuru fasulye');
  });

  it('counts only filled ingredient lines', () => {
    const { root } = renderCard({ name: 'Soup', ingredients: ['lentils', '', '  ', 'onion'] });

    expect(textContent(root).join(' ')).toContain('2 items');
  });

  it('counts a draft with no ingredient list as zero items', () => {
    const { root } = renderCard({ name: 'Soup' });

    expect(textContent(root).join(' ')).toContain('0 items');
  });

  it('uses the first image as the thumbnail and skips a video ahead of it', () => {
    const { root } = renderCard({
      name: 'Soup',
      media: [
        { type: MediaType.Video, url: 'https://cdn.example/clip.mp4' },
        { type: MediaType.Image, url: 'https://cdn.example/cover.jpg' },
      ],
    });

    expect(root.findByType(RecipeImage).props['uri']).toBe('https://cdn.example/cover.jpg');
  });

  it('shows the placeholder thumbnail for a draft with no image', () => {
    const { root } = renderCard({ name: 'Soup', media: [{ type: MediaType.Video, url: 'https://cdn.example/clip.mp4' }] });

    expect(root.findByType(RecipeImage).props['uri']).toBeUndefined();
  });
});
