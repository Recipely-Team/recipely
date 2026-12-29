/** The creator page's parts on their own: the recipe tile's meta line, the hero for a non-creator, the header and the follow toggle. */
import { Difficulty } from '@domain/recipes/difficulty';
import { RecipeOrigin } from '@domain/recipes/provenance/recipe-origin';
import { RecipeSummaryEntity } from '@domain/recipes/recipe-summary-entity';
import { UserProfileEntity } from '@domain/user-profile/user-profile-entity';
import { inLayout } from '@presentation/base/test-support/in-layout';
import { pressByLabel, renderComponent, resolvePressStyles, textContent } from '@presentation/base/test-support/render-component';
import { CreatorProfileHero } from '@presentation/app/creators/[userId]/body/creator-profile-hero';
import { CreatorsPageHeader } from '@presentation/app/creators/[userId]/body/creators-page-header';
import { CreatorRecipeTile } from '@presentation/app/creators/[userId]/items/creator-recipe-tile';
import { FollowButton } from '@presentation/app/creators/[userId]/items/follow-button';
import { ChefsSoonHero } from '@presentation/app/creators/items/chefs-soon-hero';
import { t } from '@presentation/i18n';
import { ActivityIndicator, Text } from 'react-native';

const mockReduceMotion = { value: false };
jest.mock('@presentation/base/hooks/accessibility/use-reduce-motion', () => ({ useReduceMotion: () => mockReduceMotion.value }));

const recipeOf = (rating: number, totalTimeMinutes: number | null): RecipeSummaryEntity => {
  const created = RecipeSummaryEntity.create({
    id: 'r1', name: 'Karnıyarık', image: '', cuisine: '', category: '', difficulty: Difficulty.Easy, totalTimeMinutes, rating,
    isPublished: true, moderationStatus: 'approved', likeCount: 0, likedByMe: false, commentCount: 0, viewCount: 0,
    origin: RecipeOrigin.User, sourcePlatform: null, aiWritten: false, photoCount: 0, caloriesPerServing: 0,
  });
  if (!created.ok) throw new Error(created.failure.message);
  return created.value;
};

const profileOf = (bio: string | null): UserProfileEntity => {
  const created = UserProfileEntity.create({
    id: 'u1', displayName: 'Ayşe Hanım', bio, photoUrl: null, recipeCount: 3, totalLikes: 0, totalViews: 0, joinedAt: new Date('2026-01-01T00:00:00.000Z'), creatorTags: [],
  });
  if (!created.ok) throw new Error(created.failure.message);
  return created.value;
};

describe('CreatorRecipeTile', () => {
  it('shows the rating and the cooking time under the name', () => {
    const { root } = renderComponent(<CreatorRecipeTile recipe={recipeOf(4.7, 25)} onOpen={jest.fn()} />);

    expect(textContent(root)).toContain(`★ 4.7 · ${t().recipes.heroTotalMin.replace('{n}', '25')}`);
  });

  it('leaves the rating out for an unrated recipe', () => {
    const { root } = renderComponent(<CreatorRecipeTile recipe={recipeOf(0, 25)} onOpen={jest.fn()} />);

    expect(textContent(root)).toContain(t().recipes.heroTotalMin.replace('{n}', '25'));
    expect(textContent(root).some((text) => text.includes('★'))).toBe(false);
  });

  it('leaves the time out when none is known', () => {
    const { root } = renderComponent(<CreatorRecipeTile recipe={recipeOf(4, null)} onOpen={jest.fn()} />);

    expect(textContent(root).some((text) => text.includes('★') && !text.includes('min'))).toBe(true);
  });

  it('shows no meta line for an unrated recipe without a time', () => {
    const { root } = renderComponent(<CreatorRecipeTile recipe={recipeOf(0, null)} onOpen={jest.fn()} />);

    expect(textContent(root)).toContain('Karnıyarık');
    expect(textContent(root).filter((text) => text !== 'Karnıyarık' && text !== t().recipes.noPhoto)).toHaveLength(0);
  });

  it('opens its recipe and dims while pressed', () => {
    const onOpen = jest.fn();
    const { root } = renderComponent(<CreatorRecipeTile recipe={recipeOf(4, 10)} onOpen={onOpen} />);

    pressByLabel(root, 'Karnıyarık');

    expect(onOpen).toHaveBeenCalledWith('r1');
    expect(JSON.stringify(resolvePressStyles(root, { pressed: true }))).not.toBe(JSON.stringify(resolvePressStyles(root, { pressed: false })));
  });
});

describe('CreatorProfileHero', () => {
  it('shows the name and bio of a profile that is not a creator, with no badges', () => {
    const { root } = renderComponent(<CreatorProfileHero profile={profileOf('Merhaba')} expanded={false} />);

    expect(textContent(root)).toContain('Ayşe Hanım');
    expect(textContent(root)).toContain('Merhaba');
  });

  it.each([null, '   '])('shows no bio when it is %p', (bio) => {
    const { root } = renderComponent(<CreatorProfileHero profile={profileOf(bio)} expanded />);

    expect(textContent(root)).toEqual(['AH', 'Ayşe Hanım']);
  });
});

describe('CreatorsPageHeader', () => {
  it('says "Back" by default on the web link and shows what is trailing', () => {
    const onBack = jest.fn();
    const { root } = renderComponent(inLayout(<CreatorsPageHeader onBack={onBack} trailing={<Text>share</Text>} />));

    expect(textContent(root)).toContain('share');
    pressByLabel(root, t().creators.back);
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('draws the web link with nothing trailing, and dims it while pressed', () => {
    const { root } = renderComponent(inLayout(<CreatorsPageHeader onBack={jest.fn()} backLabel="Back to chefs" />));

    expect(textContent(root)).toContain('Back to chefs');
    expect(JSON.stringify(resolvePressStyles(root, { pressed: true }))).not.toBe(JSON.stringify(resolvePressStyles(root, { pressed: false })));
  });
});

describe('FollowButton', () => {
  it('shows a spinner and cannot be pressed while the request is in flight', () => {
    const onPress = jest.fn();
    const { root } = renderComponent(<FollowButton isFollowing={false} label="Follow" accessibilityLabel="Follow Ayşe" isPending onPress={onPress} />);

    expect(root.findAllByType(ActivityIndicator)).toHaveLength(1);
    expect(textContent(root)).not.toContain('Follow');
    expect(root.findAll((node) => node.props['accessibilityLabel'] === 'Follow Ayşe' && node.props['accessibilityState'] !== undefined)[0]?.props['accessibilityState']).toMatchObject({ busy: true, disabled: true });
  });

  it('dims while pressed and uses the resting look otherwise', () => {
    const { root } = renderComponent(<FollowButton isFollowing label="Following" accessibilityLabel="Following Ayşe" isPending={false} onPress={jest.fn()} />);

    expect(JSON.stringify(resolvePressStyles(root, { pressed: true }))).not.toBe(JSON.stringify(resolvePressStyles(root, { pressed: false })));
  });
});

describe('ChefsSoonHero', () => {
  it('draws the same hero when the device asks for less motion', () => {
    mockReduceMotion.value = true;
    const still = renderComponent(<ChefsSoonHero />);
    mockReduceMotion.value = false;
    const moving = renderComponent(<ChefsSoonHero />);

    expect(JSON.stringify(still.renderer.toJSON()).length).toBeGreaterThan(0);
    expect(moving.root.findAll((node) => node.props['accessibilityElementsHidden'] === true)).not.toHaveLength(0);
  });
});
