/** The web sort dropdown closes on Escape and on a press outside it, but not on a press inside, and lets go of the page listeners. */
import { act } from 'react-test-renderer';
import { WebSortMenu } from '@presentation/app/recipes/items/filters/web-sort-menu';
import { pressByLabel, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { sortKeyLabels } from '@presentation/app/recipes/model/sorting/recipe-sort';
import { SortKey } from '@presentation/app/recipes/model/sorting/sort-key';
import { t } from '@presentation/i18n';

let mockIsWeb = true;
jest.mock('@infrastructure/constants/platform', () => ({ ...jest.requireActual('@infrastructure/constants/platform'), isWeb: () => mockIsWeb }));

type Listener = (event: unknown) => void;

class FakeNode {}

const installDocument = () => {
  const listeners = new Map<string, Listener>();
  let isInsideAnchor = false;
  const fake = {
    addEventListener: jest.fn((name: string, listener: Listener) => void listeners.set(name, listener)),
    removeEventListener: jest.fn((name: string) => void listeners.delete(name)),
    getElementById: jest.fn(() => ({ contains: () => isInsideAnchor })),
  };
  const globals = globalThis as unknown as { document?: unknown; Node?: unknown };
  globals.document = fake;
  globals.Node = FakeNode;
  return {
    fake,
    fire: (name: string, event: unknown) => act(() => listeners.get(name)?.(event)),
    setInside: (value: boolean) => {
      isInsideAnchor = value;
    },
  };
};

const labels = sortKeyLabels(t());
const open = (root: ReturnType<typeof renderComponent>['root']) => pressByLabel(root, t().recipes.sortBy);
const isOpen = (root: ReturnType<typeof renderComponent>['root']) => textContent(root).includes(labels[SortKey.Newest]);

afterEach(() => {
  const globals = globalThis as unknown as { document?: unknown; Node?: unknown };
  delete globals.document;
  delete globals.Node;
  mockIsWeb = true;
});

describe('WebSortMenu dismissal', () => {
  it('closes on Escape and ignores other keys', () => {
    const page = installDocument();
    const { root } = renderComponent(<WebSortMenu current={SortKey.Popular} onChange={jest.fn()} />);
    open(root);
    expect(isOpen(root)).toBe(true);

    page.fire('keydown', { key: 'Enter' });
    expect(isOpen(root)).toBe(true);

    page.fire('keydown', { key: 'Escape' });
    expect(isOpen(root)).toBe(false);
  });

  it('closes on a press outside the menu but stays open for one inside it', () => {
    const page = installDocument();
    const { root } = renderComponent(<WebSortMenu current={SortKey.Popular} onChange={jest.fn()} />);
    open(root);

    page.setInside(true);
    page.fire('mousedown', { target: new FakeNode() });
    expect(isOpen(root)).toBe(true);

    page.setInside(false);
    page.fire('mousedown', { target: new FakeNode() });
    expect(isOpen(root)).toBe(false);
  });

  it('lets go of the page listeners once closed', () => {
    const page = installDocument();
    const { root } = renderComponent(<WebSortMenu current={SortKey.Popular} onChange={jest.fn()} />);
    open(root);
    page.fire('keydown', { key: 'Escape' });

    expect(page.fake.removeEventListener).toHaveBeenCalledWith('keydown', expect.any(Function));
    expect(page.fake.removeEventListener).toHaveBeenCalledWith('mousedown', expect.any(Function));
  });

  it('listens to nothing off the web', () => {
    mockIsWeb = false;
    const page = installDocument();
    const { root } = renderComponent(<WebSortMenu current={SortKey.Popular} onChange={jest.fn()} />);
    open(root);

    expect(page.fake.addEventListener).not.toHaveBeenCalled();
  });
});
