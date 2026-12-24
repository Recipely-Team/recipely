/**
 * The iPad shipped the phone layout. `hasTopNavigation` answered two questions at
 * once — "is there room for the wide layout" and "is the browser chrome
 * mounted" — and because a tablet is not a browser, a 13" iPad (1032pt
 * portrait, well past the 900pt desktop breakpoint) fell through to the
 * single-column phone layout stretched across the screen.
 *
 * These pin the split: `isExpanded` asks only about width, `hasTopNavigation` still
 * requires the web. The tablet case is the one that was broken.
 */
import { useContext } from 'react';
import { LayoutContext, LayoutProvider } from '@presentation/base/responsive/layout-context';
import type { LayoutContextValue } from '@presentation/base/responsive/layout-context-value';
import { renderComponent } from '@presentation/base/test-support/render-component';
import { FoldOrientation } from '@domain/display/fold-orientation';
import { FoldState } from '@domain/display/fold-state';
import type { WindowPosture } from '@domain/display/window-posture';
import type { WindowPostureInterface } from '@domain/display/window-posture-interface';

let mockWidth = 390;
let mockHeight = 844;
let mockIsWeb = false;
let mockIsHydrated = true;

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: (): { width: number; height: number } => ({ width: mockWidth, height: mockHeight }),
}));

jest.mock('@presentation/base/responsive/use-is-hydrated', () => ({
  useIsHydrated: (): boolean => mockIsHydrated,
}));

jest.mock('@infrastructure/constants/platform', () => ({
  isWeb: (): boolean => mockIsWeb,
}));

const readLayout = (
  width: number,
  height: number,
  isWeb: boolean,
  postureSource?: WindowPostureInterface,
): LayoutContextValue => {
  mockWidth = width;
  mockHeight = height;
  mockIsWeb = isWeb;

  let captured: LayoutContextValue | undefined;
  const Probe = (): null => {
    captured = useContext(LayoutContext);
    return null;
  };

  renderComponent(
    <LayoutProvider postureSource={postureSource}>
      <Probe />
    </LayoutProvider>,
  );

  if (captured === undefined) throw new Error('layout never published');
  return captured;
};

describe('LayoutProvider — width and chrome are separate questions', () => {
  it('gives a phone neither the wide layout nor the web chrome', () => {
    const layout = readLayout(390, 844, false);

    expect(layout.isExpanded).toBe(false);
    expect(layout.hasTopNavigation).toBe(false);
    expect(layout.isCompact).toBe(true);
  });

  // An iPad (and the Mac app) once kept the phone's bottom tab bar, stretched
  // across 13 inches with five icons a hand apart. The owner decided on
  // 2026-12-02 that a wide window gets the top header on every platform.
  it('gives a 13" iPad the wide layout and the top navigation', () => {
    const layout = readLayout(1032, 1376, false);

    expect(layout.isExpanded).toBe(true);
    expect(layout.hasTopNavigation).toBe(true);
    expect(layout.isCompact).toBe(false);
  });

  it('gives a desktop browser both', () => {
    const layout = readLayout(1440, 900, true);

    expect(layout.isExpanded).toBe(true);
    expect(layout.hasTopNavigation).toBe(true);
  });

  // Width, not device class: a tablet dragged into a Split View column is a
  // phone-shaped viewport again and must lose the grids with it.
  it('takes the wide layout back when an iPad is squeezed into Split View', () => {
    const layout = readLayout(507, 1376, false);

    expect(layout.isExpanded).toBe(false);
    expect(layout.isCompact).toBe(true);
  });
});

describe('LayoutProvider — breakpoints, hydration and degenerate sizes', () => {
  afterEach(() => {
    mockIsHydrated = true;
  });

  it('calls a 1280pt window wide, not just desktop', () => {
    expect(readLayout(1280, 800, true).breakpoint).toBe('wide');
  });

  it('calls a 1000pt window desktop and a 800pt one tablet', () => {
    expect(readLayout(1000, 700, true).breakpoint).toBe('desktop');
    expect(readLayout(800, 1000, false).breakpoint).toBe('tablet');
  });

  it('reports a square aspect ratio instead of dividing by zero when the window has no height', () => {
    expect(readLayout(390, 0, false).aspectRatio).toBe(1);
  });

  it('serves the phone layout to the static web export until the page has hydrated', () => {
    mockIsHydrated = false;

    const layout = readLayout(1440, 900, true);

    expect(layout.width).toBe(0);
    expect(layout.isExpanded).toBe(false);
    expect(layout.isCompact).toBe(true);
  });

  it('adopts the real window on native even when the hydration flag is false', () => {
    mockIsHydrated = false;

    expect(readLayout(1440, 900, false).isExpanded).toBe(true);
  });
});

describe('LayoutProvider — the fold posture', () => {
  const duoSpanned: WindowPosture = {
    isSeparating: true,
    orientation: FoldOrientation.Vertical,
    state: FoldState.Flat,
    hinge: { x: 540, y: 0, width: 34, height: 720 },
  };
  const source = (posture: WindowPosture | null): WindowPostureInterface => ({
    current: () => posture,
    subscribe: () => () => undefined,
  });

  it('publishes the hinge a spanned Duo reports', () => {
    expect(readLayout(1114, 720, false, source(duoSpanned)).fold).toEqual(duoSpanned);
  });

  it('publishes no fold without a posture source', () => {
    expect(readLayout(1114, 720, false).fold).toBeNull();
  });
});
