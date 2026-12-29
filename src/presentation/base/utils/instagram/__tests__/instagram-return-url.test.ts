/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('expo-linking', () => ({ createURL: (path: string) => `recipely-dev://${path.replace(/^\//, '')}` }));

import { instagramReturnUrl } from '@presentation/base/utils/instagram/instagram-return-url';

describe('instagramReturnUrl', () => {
  it('points at the build scheme with the instagram-connected route so Instagram can send the user back', () => {
    expect(instagramReturnUrl()).toBe('recipely-dev://instagram-connected');
  });
});
