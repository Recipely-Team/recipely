/** A Hindi or Arabic name inside a sentence was followed by a second, unwanted gap on Android (2026-12-30). */
import { ReadableText } from '@presentation/base/widgets/text/readable-text';
import { renderComponent } from '@presentation/base/test-support/render-component';

jest.mock('@presentation/base/widgets/text/overhang-room', () => jest.requireActual('@presentation/base/widgets/text/overhang-room.android'));

const GAP = '\u00A0';

const shown = (element: React.JSX.Element): string => {
  const words = (node: unknown): string =>
    typeof node === 'string' ? node : Array.isArray(node) ? node.map(words).join('') : words((node as { children?: unknown } | null)?.children ?? []);
  return words(renderComponent(element).renderer.toJSON());
};

it('adds the room once, after the last word of the whole sentence', () => {
  expect(shown(<ReadableText>Language: <ReadableText>हिन्दी</ReadableText>, chosen</ReadableText>)).toBe(`Language: हिन्दी, chosen${GAP}`);
  expect(shown(<ReadableText>हिन्दी</ReadableText>)).toBe(`हिन्दी${GAP}`);
});
