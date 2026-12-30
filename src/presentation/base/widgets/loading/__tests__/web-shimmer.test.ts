import { WebShimmer } from '@presentation/base/widgets/loading/web-shimmer';

interface FakeStyle { id: string; textContent: string }

const installDocument = (existing: FakeStyle | null = null) => {
  const appended: FakeStyle[] = [];
  const doc = {
    getElementById: (id: string) => (existing !== null && existing.id === id ? existing : appended.find((s) => s.id === id) ?? null),
    createElement: () => ({ id: '', textContent: '' }),
    head: { appendChild: (node: FakeStyle) => appended.push(node) },
  };
  (globalThis as { document?: unknown }).document = doc;
  return appended;
};

describe('WebShimmer', () => {
  afterEach(() => {
    Reflect.deleteProperty(globalThis, 'document');
  });

  it('adds the keyframes to the page once, however many skeletons ask', () => {
    const appended = installDocument();

    WebShimmer.ensureKeyframes();
    WebShimmer.ensureKeyframes();

    expect(appended).toHaveLength(1);
    expect(appended[0]).toMatchObject({ id: WebShimmer.keyframesId, textContent: WebShimmer.keyframesCss });
  });

  it('adds nothing when the page already carries them', () => {
    const appended = installDocument({ id: WebShimmer.keyframesId, textContent: '' });

    WebShimmer.ensureKeyframes();

    expect(appended).toEqual([]);
  });

  it('does nothing where there is no document (the static export running under Node)', () => {
    expect(() => WebShimmer.ensureKeyframes()).not.toThrow();
  });

  it('paints a moving gradient between the two colours', () => {
    const style = WebShimmer.style('#eee', '#fff');

    expect(style.backgroundImage).toContain('#eee 25%, #fff 50%, #eee 75%');
    expect(String(style.animation)).toContain(WebShimmer.keyframesId);
  });

  // The page is prerendered in the default theme, then switches to the saved one. React rewrites
  // only the property that changed, and a rewritten `background` shorthand resets `background-size`:
  // the sweep had nowhere to go and every loading block stood still (owner, 2026-12-30).
  // jsdom does not reset longhands, so this holds the style to the names a browser needs.
  it('loading blocks keep moving after the theme changes: only the gradient differs, never a shorthand', () => {
    const light = WebShimmer.style('#111', '#222');
    const green = WebShimmer.style('#333', '#444');
    const changed = Object.keys(green).filter((key) => Reflect.get(green, key) !== Reflect.get(light, key));

    expect(changed).toEqual(['backgroundImage']);
  });
});
