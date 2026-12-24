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

    expect(style.background).toContain('#eee 25%, #fff 50%, #eee 75%');
    expect(String(style.animation)).toContain(WebShimmer.keyframesId);
  });
});
