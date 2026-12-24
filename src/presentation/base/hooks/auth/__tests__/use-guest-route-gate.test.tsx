import { act } from 'react-test-renderer';
import { GamesAvailability } from '@application/games/games-availability';
import { renderComponent } from '@presentation/base/test-support/render-component';
import { gamesStoreOf } from '@presentation/base/test-support/games-store-of';
import { useGuestRouteGate } from '@presentation/base/hooks/auth/use-guest-route-gate';
import { RoutePaths } from '@presentation/base/constants';
import { t } from '@presentation/i18n';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));

type Gate = ReturnType<typeof useGuestRouteGate>;

/**
 * Reported as: guests could not reach Games — the hub is listed only on Profile, and Profile shows
 * a guest the sign-in sheet. The games are played as a guest, so the sheet offers them.
 */
describe('useGuestRouteGate — games for guests', () => {
  const gateWith = (availability: (typeof GamesAvailability)[keyof typeof GamesAvailability]): { current: () => Gate } => {
    let gate: Gate | null = null;
    const Harness = (): null => {
      gate = useGuestRouteGate();
      return null;
    };
    renderComponent(<Harness />, { gamesStore: gamesStoreOf(availability) });
    return { current: () => gate! };
  };

  beforeEach(() => mockPush.mockClear());

  it('offers "Play games" on the Profile sheet and opens the hub', () => {
    const gate = gateWith(GamesAvailability.On);
    act(() => gate.current().open(RoutePaths.profile, jest.fn()));
    const extra = gate.current().prompt.extra;
    expect(extra?.label).toBe(t().signInPrompt.playGames);
    act(() => extra?.onPress());
    expect(mockPush).toHaveBeenCalledWith(RoutePaths.games);
    expect(gate.current().prompt.visible).toBe(false);
  });

  it('offers nothing extra when the games are off or on another account page', () => {
    const off = gateWith(GamesAvailability.Off);
    act(() => off.current().open(RoutePaths.profile, jest.fn()));
    expect(off.current().prompt.extra).toBeUndefined();
    const on = gateWith(GamesAvailability.On);
    act(() => on.current().open(RoutePaths.myRecipes, jest.fn()));
    expect(on.current().prompt.extra).toBeUndefined();
  });
});

describe('useGuestRouteGate — the sign-in prompt', () => {
  const gate = (): { current: () => Gate } => {
    let latest: Gate | null = null;
    const Harness = (): null => {
      latest = useGuestRouteGate();
      return null;
    };
    renderComponent(<Harness />, { gamesStore: gamesStoreOf(GamesAvailability.Off) });
    return { current: () => latest! };
  };

  beforeEach(() => mockPush.mockClear());

  it('lets a guest dismiss the prompt without signing in', () => {
    const guest = gate();
    act(() => guest.current().open(RoutePaths.myRecipes, jest.fn()));
    expect(guest.current().prompt.visible).toBe(true);

    act(() => guest.current().prompt.onClose());

    expect(guest.current().prompt.visible).toBe(false);
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('sends the guest to sign-in and back to the page they asked for', () => {
    const guest = gate();
    act(() => guest.current().open(RoutePaths.myRecipes, jest.fn()));

    act(() => guest.current().prompt.onSignIn());

    expect(mockPush).toHaveBeenCalledWith(RoutePaths.loginWithRedirect(RoutePaths.myRecipes));
    expect(guest.current().prompt.visible).toBe(false);
  });

  it('does nothing when sign-in is pressed with no page waiting', () => {
    const guest = gate();

    act(() => guest.current().prompt.onSignIn());

    expect(mockPush).not.toHaveBeenCalled();
  });
});
