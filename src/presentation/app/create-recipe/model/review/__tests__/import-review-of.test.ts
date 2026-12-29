import { SourcePlatform } from '@domain/recipes/provenance/source-platform';
import { importReviewOf } from '@presentation/app/create-recipe/model/review/import-review-of';

const reading = { suggested: false, guessedIngredients: [1], guessedSteps: [] as number[] };

describe('importReviewOf', () => {
  it('is nothing for a draft that was not imported, or no draft at all', () => {
    expect(importReviewOf(undefined)).toBeNull();
    expect(importReviewOf({ ingredients: ['a'], instructions: ['b'] })).toBeNull();
  });

  it('reports what the import read: the platform, the link and the guessed lines', () => {
    const review = importReviewOf({
      ingredients: ['3 eggs', '2 tomatoes'], instructions: ['Cook.'], importReading: { ...reading, sourceText: 'the caption' },
      sourceUrl: 'https://www.instagram.com/reel/abc/', sourcePlatform: SourcePlatform.Instagram,
    });

    expect(review).toMatchObject({ suggested: false, sourceText: 'the caption', sourceUrl: 'https://www.instagram.com/reel/abc/', sourcePlatform: SourcePlatform.Instagram });
    expect([...(review?.guessed ?? [])]).toEqual(['2 tomatoes']);
  });

  it('leaves out a blank source text and a missing link, and reads an unknown platform as none', () => {
    const review = importReviewOf({ ingredients: ['a'], instructions: ['b'], importReading: { ...reading, sourceText: '   ' }, sourcePlatform: 'myspace' });

    expect(review).not.toBeNull();
    expect(review).not.toHaveProperty('sourceText');
    expect(review).not.toHaveProperty('sourceUrl');
    expect(review?.sourcePlatform).toBeNull();
  });
});
