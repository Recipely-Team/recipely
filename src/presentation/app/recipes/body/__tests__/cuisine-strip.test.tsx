/** The cuisine quick-filter strip: a chip per cuisine, toggling by key, and the web's wheel-to-horizontal scroll. */
import { ScrollView } from 'react-native';
import { act } from 'react-test-renderer';
import { CuisineKey } from '@domain/recipes/taxonomy/cuisine-key';
import { CuisineStrip } from '@presentation/app/recipes/body/cuisine-strip';
import { pressByLabel, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

let mockIsWeb = false;
jest.mock('@infrastructure/constants/platform', () => ({ ...jest.requireActual('@infrastructure/constants/platform'), isWeb: () => mockIsWeb }));

afterEach(() => {
  mockIsWeb = false;
  jest.restoreAllMocks();
});

describe('CuisineStrip', () => {
  it('shows the section title and a chip for every cuisine, named in the reader’s language', () => {
    const { root } = renderComponent(<CuisineStrip selectedCuisines={[]} onToggle={jest.fn()} />);

    expect(textContent(root)).toContain(t().recipes.browseCuisines);
    expect(textContent(root)).toContain(t().cuisineNames.ITALIAN);
  });

  it('toggles the pressed cuisine by its key', () => {
    const onToggle = jest.fn();
    const { root } = renderComponent(<CuisineStrip selectedCuisines={[]} onToggle={onToggle} />);

    pressByLabel(root, t().cuisineNames.ITALIAN);

    expect(onToggle).toHaveBeenCalledWith(CuisineKey.Italian);
  });

  it('draws a selected cuisine differently from the others', () => {
    const plain = renderComponent(<CuisineStrip selectedCuisines={[]} onToggle={jest.fn()} />).root;
    const picked = renderComponent(<CuisineStrip selectedCuisines={[CuisineKey.Italian]} onToggle={jest.fn()} />).root;

    expect(JSON.stringify(picked.findAll((n) => n.props['style'] !== undefined).map((n) => n.props['style']))).not.toBe(
      JSON.stringify(plain.findAll((n) => n.props['style'] !== undefined).map((n) => n.props['style'])),
    );
  });

  it('with no gutter, drops the side padding', () => {
    const gutter = renderComponent(<CuisineStrip selectedCuisines={[]} onToggle={jest.fn()} />).root;
    const flush = renderComponent(<CuisineStrip selectedCuisines={[]} onToggle={jest.fn()} gutter={false} />).root;

    expect(JSON.stringify(flush.findAll((n) => n.props['contentContainerStyle'] !== undefined).map((n) => n.props['contentContainerStyle']))).not.toBe(
      JSON.stringify(gutter.findAll((n) => n.props['contentContainerStyle'] !== undefined).map((n) => n.props['contentContainerStyle'])),
    );
  });

  it('on the web, does nothing when the scroll view has no DOM node to listen on', () => {
    mockIsWeb = true;
    jest.spyOn(ScrollView.prototype as unknown as { getScrollableNode: () => unknown }, 'getScrollableNode').mockReturnValue(undefined);

    expect(() => renderComponent(<CuisineStrip selectedCuisines={[]} onToggle={jest.fn()} />)).not.toThrow();
  });

  it('on the web, turns the vertical wheel into horizontal scrolling and lets go of it on unmount', () => {
    mockIsWeb = true;
    const node = { scrollLeft: 0, addEventListener: jest.fn(), removeEventListener: jest.fn() };
    jest.spyOn(ScrollView.prototype as unknown as { getScrollableNode: () => unknown }, 'getScrollableNode').mockReturnValue(node);
    const { renderer } = renderComponent(<CuisineStrip selectedCuisines={[]} onToggle={jest.fn()} />);
    const handler = node.addEventListener.mock.calls[0]?.[1] as (event: { deltaY: number; preventDefault: () => void }) => void;
    expect(handler).toBeDefined();

    const sideways = { deltaY: 0, preventDefault: jest.fn() };
    handler(sideways);
    expect(sideways.preventDefault).not.toHaveBeenCalled();

    const wheel = { deltaY: 40, preventDefault: jest.fn() };
    handler(wheel);
    expect(wheel.preventDefault).toHaveBeenCalledTimes(1);
    expect(node.scrollLeft).toBe(40);

    act(() => renderer.unmount());
    expect(node.removeEventListener).toHaveBeenCalledWith('wheel', handler);
  });
});
