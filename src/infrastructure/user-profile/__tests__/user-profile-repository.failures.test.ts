import { NetworkFailure } from '@core/failure';
import { UserProfileRepository } from '@infrastructure/user-profile/user-profile-repository';
import { failingHttp } from '@infrastructure/network/http/__fixtures__/failing-http';

describe('UserProfileRepository when the request fails', () => {
  it.each([
    ['getById', (r: UserProfileRepository) => r.getById('u-1')],
    ['getViewedProfile', (r: UserProfileRepository) => r.getViewedProfile('u-1')],
    ['listUserRecipes', (r: UserProfileRepository) => r.listUserRecipes('u-1', 1, 20)],
    ['follow', (r: UserProfileRepository) => r.follow('u-1')],
    ['unfollow', (r: UserProfileRepository) => r.unfollow('u-1')],
    ['listCreators', (r: UserProfileRepository) => r.listCreators(1, 20)],
  ])('%s hands the failure to the caller', async (_name, call) => {
    const result = await call(new UserProfileRepository(failingHttp()));

    expect(!result.ok && result.failure).toBeInstanceOf(NetworkFailure);
  });
});
