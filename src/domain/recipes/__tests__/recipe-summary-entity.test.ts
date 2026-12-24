import { RecipeSummaryEntity } from '@domain/recipes/recipe-summary-entity';
import { CuisineKey } from '@domain/recipes/taxonomy/cuisine-key';
import { RecipeCategory } from '@domain/recipes/taxonomy/recipe-category';
import { Difficulty } from '@domain/recipes/difficulty';
import { RecipeOrigin } from '@domain/recipes/provenance/recipe-origin';

const validProps = {
  id: 'r1',
  name: 'Margherita Pizza',
  image: 'https://cdn.dummyjson.com/recipe-images/1.webp',
  cuisine: CuisineKey.Italian,
  category: RecipeCategory.Dinner,
  difficulty: Difficulty.Easy,
  totalTimeMinutes: 35,
  rating: 4.6,
  moderationStatus: 'approved',
  isPublished: true,
  likeCount: 3,
  likedByMe: true,
  commentCount: 2,
  viewCount: 100,
  origin: RecipeOrigin.User,
  sourcePlatform: null,
  aiWritten: false,
  photoCount: 3,
};

describe('RecipeSummaryEntity.create', () => {
  it('accepts valid props', () => {
    const r = RecipeSummaryEntity.create(validProps);

    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.value.id).toBe('r1');
      expect(r.value.name).toBe('Margherita Pizza');
      expect(r.value.image).toBe('https://cdn.dummyjson.com/recipe-images/1.webp');
      expect(r.value.cuisine).toBe(CuisineKey.Italian);
      expect(r.value.category).toBe(RecipeCategory.Dinner);
      expect(r.value.difficulty).toBe(Difficulty.Easy);
      expect(r.value.totalTimeMinutes).toBe(35);
      expect(r.value.rating).toBe(4.6);
      expect(r.value.moderationStatus).toBe('approved');
      expect(r.value.likeCount).toBe(3);
      expect(r.value.likedByMe).toBe(true);
      expect(r.value.commentCount).toBe(2);
      expect(r.value.viewCount).toBe(100);
    }
  });

  it.each([
    ['id', { ...validProps, id: ' ' }],
    ['name', { ...validProps, name: '' }],
  ])('rejects blank %s', (field, props) => {
    const r = RecipeSummaryEntity.create(props);

    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.failure.field).toBe(field);
  });

  it('entity equality is id-based', () => {
    const a = RecipeSummaryEntity.create(validProps);
    const b = RecipeSummaryEntity.create({ ...validProps, name: 'Different' });

    if (a.ok && b.ok) expect(a.value.equals(b.value)).toBe(true);
  });
});

describe('RecipeSummaryEntity.isCurated', () => {
  it('is true only for a Recipely Kitchen recipe', () => {
    const curated = RecipeSummaryEntity.create({ ...validProps, origin: RecipeOrigin.Curated });
    const user = RecipeSummaryEntity.create(validProps);
    expect(curated.ok && curated.value.isCurated).toBe(true);
    expect(user.ok && user.value.isCurated).toBe(false);
  });
});

describe('RecipeSummaryEntity provenance and calories', () => {
  it('carries its publication, origin, source platform and AI flag through to the card', () => {
    const r = RecipeSummaryEntity.create({ ...validProps, isPublished: false, sourcePlatform: 'instagram' as never, aiWritten: true });

    expect(r.ok && [r.value.isPublished, r.value.origin, r.value.sourcePlatform, r.value.aiWritten]).toEqual([false, RecipeOrigin.User, 'instagram', true]);
  });

  it('reads a recipe with no calorie figure as zero calories, and so not loggable', () => {
    const r = RecipeSummaryEntity.create(validProps);

    expect(r.ok && [r.value.caloriesPerServing, r.value.hasCalories]).toEqual([0, false]);
  });

  it('is loggable once it carries calories', () => {
    const r = RecipeSummaryEntity.create({ ...validProps, caloriesPerServing: 320 });

    expect(r.ok && [r.value.caloriesPerServing, r.value.hasCalories]).toEqual([320, true]);
  });
});
