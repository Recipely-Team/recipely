import { DietProfile } from '@domain/diet/diet-profile';
import { personalFacts } from '@presentation/app/recipes/[recipeId]/model/personal-facts';

const noEggs = DietProfile.empty.withAvoided('eggs', true);

describe('personalFacts', () => {
  it('tells the assistant the note and what was found, and nothing when there is neither', () => {
    expect(personalFacts('less salt', noEggs.check([{ line: 0, food: 'egg', kinds: ['eggs'] }]))).toEqual(['myNote="less salt"', 'dietCheck=found', 'avoidedHere=eggs']);
    expect(personalFacts(null, noEggs.check(null))).toEqual(['dietCheck=unread']);
    expect(personalFacts(null, DietProfile.empty.check(null))).toEqual([]);
  });
});
