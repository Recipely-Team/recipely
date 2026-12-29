import { CreatorSummaryEntity } from '@domain/creators/creator-summary-entity';
import { CreatorTag } from '@domain/creators/creator-tag';
import { creatorItemLabel } from '@presentation/base/widgets/creators/creator-item-label';
import { t } from '@presentation/i18n';

const tag = (platform: string, handle: string): CreatorTag => {
  const result = CreatorTag.create(platform, handle);
  if (!result.ok) throw new Error('fixture tag must be valid');
  return result.value;
};

const creatorWith = (...tags: CreatorTag[]): CreatorSummaryEntity => {
  const result = CreatorSummaryEntity.create({ id: 'u1', displayName: 'Ayşe Mutfakta', photoUrl: null, creatorTags: tags, recipeCount: 3, followerCount: 10 });
  if (!result.ok) throw new Error('fixture creator must be valid');
  return result.value;
};

describe('creatorItemLabel', () => {
  it('names the creator and her one account', () => {
    const label = creatorItemLabel(t(), creatorWith(tag('instagram', 'aysemutfakta')));

    expect(label).toBe(`Ayşe Mutfakta, Instagram ${tag('instagram', 'aysemutfakta').displayHandle}`);
  });

  it('lists every further account after the primary one, each with its platform', () => {
    const ig = tag('instagram', 'aysemutfakta');
    const tt = tag('tiktok', 'ayse.mutfakta');

    expect(creatorItemLabel(t(), creatorWith(ig, tt))).toBe(`Ayşe Mutfakta, Instagram ${ig.displayHandle}, TikTok ${tt.displayHandle}`);
  });

  it('falls back to the display name alone for a creator that carries no tags', () => {
    const untagged = { displayName: 'Ayşe', creatorTags: [] } as unknown as CreatorSummaryEntity;

    expect(creatorItemLabel(t(), untagged)).toBe('Ayşe');
  });
});
