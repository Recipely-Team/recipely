/**
 * Unit tests for `useAuthGuard`'s path-matching behavior. The hook itself has
 * no `renderHook` equivalent in react-test-renderer, so it's driven through a
 * probe component (same pattern as `use-recipe-author.test.tsx`).
 *
 * Coverage focuses on the guest-access regression this guard exists to fix:
 * the single-recipe detail route (`/recipes/:id`) must be reachable by a
 * guest, while the recipe list and every other authenticated route must
 * still redirect to `/login`.
 */

import { mockStoreReading } from '@presentation/base/test-support/mock-store-reading';
import { renderComponent } from '@presentation/base/test-support/render-component';
import { useAuthGuard } from '@presentation/navigation/use-auth-guard';

const mockReplace = jest.fn();
let mockPathname = '/';
let mockParams: Record<string, unknown> = {};
let mockStatus: 'idle' | 'loading' | 'authenticated' | 'unauthenticated' = 'idle';

jest.mock('expo-router', () => ({
  usePathname: jest.fn(() => mockPathname),
  useGlobalSearchParams: jest.fn(() => mockParams),
  useRouter: jest.fn(() => ({ replace: mockReplace })),
}));

jest.mock('@presentation/bootstrap/use-stores', () => ({
  useStores: jest.fn(() => ({
    authStore: mockStoreReading(() => ({ state: { status: mockStatus } })),
  })),
}));

const Probe = (): null => {
  useAuthGuard();
  return null;
};

const renderGuard = (): void => {
  renderComponent(<Probe />);
};

beforeEach(() => {
  mockReplace.mockClear();
  mockParams = {};
});

describe('useAuthGuard', () => {
  it('does not redirect a guest viewing a single recipe detail page', () => {
    mockPathname = '/recipes/abc123';
    mockStatus = 'unauthenticated';

    renderGuard();

    expect(mockReplace).not.toHaveBeenCalled();
  });

  // A guest tapping "Start cooking" on a public recipe was bounced to the sign-in page.
  it('does not redirect a guest cooking a public recipe in cook mode', () => {
    mockPathname = '/recipes/abc123/cook';
    mockStatus = 'unauthenticated';

    renderGuard();

    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('redirects a guest on a trailing-slash detail path (not exactly one segment)', () => {
    mockPathname = '/recipes/abc123/';
    mockStatus = 'unauthenticated';

    renderGuard();

    expect(mockReplace).toHaveBeenCalledWith('/login?redirect=%2Frecipes%2Fabc123%2F');
  });

  it('redirects a guest on a nested recipe sub-route (e.g. edit)', () => {
    mockPathname = '/recipes/abc123/edit';
    mockStatus = 'unauthenticated';

    renderGuard();

    expect(mockReplace).toHaveBeenCalledWith('/login?redirect=%2Frecipes%2Fabc123%2Fedit');
  });

  it.each(['/creators', '/creators/u-1'])('does not redirect a guest on the public creators page %s', (pathname) => {
    mockPathname = pathname;
    mockStatus = 'unauthenticated';

    renderGuard();

    expect(mockReplace).not.toHaveBeenCalled();
  });

  it.each(['/games', '/games/play'])('does not redirect a guest on %s — the games are played as a guest too', (pathname) => {
    mockPathname = pathname;
    mockStatus = 'unauthenticated';

    renderGuard();

    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('redirects a guest on a path nested under a creator page', () => {
    mockPathname = '/creators/u-1/edit';
    mockStatus = 'unauthenticated';

    renderGuard();

    expect(mockReplace).toHaveBeenCalledWith('/login?redirect=%2Fcreators%2Fu-1%2Fedit');
  });

  it('does not redirect a guest on the recipe list route (public, no trailing segment)', () => {
    mockPathname = '/recipes';
    mockStatus = 'unauthenticated';

    renderGuard();

    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('redirects a guest on /my-recipes', () => {
    mockPathname = '/my-recipes';
    mockStatus = 'unauthenticated';

    renderGuard();

    expect(mockReplace).toHaveBeenCalledWith('/login?redirect=%2Fmy-recipes');
  });

  it('redirects a guest on /settings', () => {
    mockPathname = '/settings';
    mockStatus = 'unauthenticated';

    renderGuard();

    expect(mockReplace).toHaveBeenCalledWith('/login?redirect=%2Fsettings');
  });

  it('redirects a guest on /chef — the wardrobe saves to the account', () => {
    mockPathname = '/chef';
    mockStatus = 'unauthenticated';

    renderGuard();

    expect(mockReplace).toHaveBeenCalledWith('/login?redirect=%2Fchef');
  });

  it('does not redirect while the session is still hydrating (idle)', () => {
    mockPathname = '/my-recipes';
    mockStatus = 'idle';

    renderGuard();

    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('does not redirect an authenticated user anywhere', () => {
    mockPathname = '/my-recipes';
    mockStatus = 'authenticated';

    renderGuard();

    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('does not redirect a guest on an explicit public path (/login)', () => {
    mockPathname = '/login';
    mockStatus = 'unauthenticated';

    renderGuard();

    expect(mockReplace).not.toHaveBeenCalled();
  });

  // REGRESSION. The redirect was built from `usePathname()` alone, which drops
  // the query string — so sharing an Instagram link to a signed-out app bounced
  // to `/login?redirect=%2Fcreate-recipe` and the shared URL was simply gone.
  // The user signed in and landed on an empty create screen.
  it('keeps the query string of the gated path it bounced from', () => {
    mockStatus = 'unauthenticated';
    mockPathname = '/create-recipe';
    mockParams = { importUrl: 'https://www.instagram.com/reel/abc/' };

    renderGuard();

    // Decoded twice on purpose: the path is encoded once as the `redirect`
    // value and the shared URL is encoded again inside it.
    const target = decodeURIComponent(decodeURIComponent(String(mockReplace.mock.calls[0]?.[0])));
    expect(target).toContain('importUrl=');
    expect(target).toContain('instagram.com/reel/abc');
  });
});