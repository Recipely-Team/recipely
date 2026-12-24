import type { ReactElement } from 'react';
import { LayoutContext } from '@presentation/base/responsive/layout-context';
import type { LayoutContextValue } from '@presentation/base/responsive/layout-context-value';

const WIDE_WIDTH = 1280;
const WIDE_HEIGHT = 800;
const WIDE_ASPECT_RATIO = WIDE_WIDTH / WIDE_HEIGHT;

/** The wide-window layout (tablet / desktop web): expanded content, top navigation. */
const WIDE: LayoutContextValue = {
  width: WIDE_WIDTH,
  height: WIDE_HEIGHT,
  aspectRatio: WIDE_ASPECT_RATIO,
  orientation: 'landscape' as LayoutContextValue['orientation'],
  breakpoint: 'desktop' as LayoutContextValue['breakpoint'],
  hasTopNavigation: true,
  isExpanded: true,
  isCompact: false,
  fold: null,
};

/** Wraps `element` in a layout context — the wide window unless `overrides` say otherwise. */
export const inLayout = (element: ReactElement, overrides: Partial<LayoutContextValue> = {}): ReactElement => (
  <LayoutContext.Provider value={{ ...WIDE, ...overrides }}>{element}</LayoutContext.Provider>
);
