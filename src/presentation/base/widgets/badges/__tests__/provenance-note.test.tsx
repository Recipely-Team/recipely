/** The detail page's provenance line: what it says for each platform, with and without a handle, and where the handle links. */
import { Linking } from 'react-native';
import { act } from 'react-test-renderer';
import { ProvenanceMark } from '@domain/recipes/provenance/provenance-mark';
import { ProvenanceNote, type ProvenanceNoteProps } from '@presentation/base/widgets/badges/provenance-note';
import { renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const mount = (props: ProvenanceNoteProps) => renderComponent(<ProvenanceNote {...props} />).root;
const links = (root: ReturnType<typeof mount>) => root.findAll((n) => n.props['accessibilityRole'] === 'link' && typeof n.props['onPress'] === 'function');

afterEach(() => jest.restoreAllMocks());

describe('ProvenanceNote', () => {
  it('says nothing for a hand-written recipe', () => {
    expect(textContent(mount({ marks: [] }))).toEqual([]);
  });

  it('is a chip, not a sentence, for an AI-only recipe and for a Recipely Kitchen one', () => {
    expect(textContent(mount({ marks: [ProvenanceMark.Ai] }))).toContain(t().recipes.originAiDetailLabel);
    expect(textContent(mount({ marks: [ProvenanceMark.Curated] }))).toContain(t().recipes.originCuratedDetailLabel);
  });

  it.each([
    [ProvenanceMark.Instagram, '@refika', 'https://www.instagram.com/p/abc/'],
    [ProvenanceMark.TikTok, '@refika', 'https://www.tiktok.com/@refika/video/1'],
  ])('names the account of a %s import with an @ and links to the post itself', async (mark, shown, url) => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    open.mockClear();
    const root = mount({ marks: [mark], sourceHandle: 'refika', sourceUrl: url });

    expect(textContent(root).join('')).toContain(shown);
    await act(async () => (links(root)[0]?.props['onPress'] as () => void)());
    expect(open).toHaveBeenCalledWith(url);
  });

  it.each([[ProvenanceMark.Instagram], [ProvenanceMark.TikTok]])('falls back to the account profile for a %s import with no post address', async (mark) => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    open.mockClear();
    const root = mount({ marks: [mark], sourceHandle: 'refika' });

    await act(async () => (links(root)[0]?.props['onPress'] as () => void)());

    expect(String(open.mock.calls[0]?.[0])).toContain('refika');
  });

  it.each([[ProvenanceMark.Facebook], [ProvenanceMark.YouTube], [ProvenanceMark.Pinterest]])('names a %s page without an @ and links only when it knows the address', async (mark) => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    open.mockClear();
    const noAddress = mount({ marks: [mark], sourceHandle: 'Tasty' });
    expect(textContent(noAddress).join('')).toContain('Tasty');
    expect(textContent(noAddress).join('')).not.toContain('@Tasty');
    expect(links(noAddress)).toHaveLength(0);

    const withAddress = mount({ marks: [mark], sourceHandle: 'Tasty', sourceUrl: 'https://example.com/tasty' });
    await act(async () => (links(withAddress)[0]?.props['onPress'] as () => void)());
    expect(open).toHaveBeenCalledWith('https://example.com/tasty');
  });

  it('names a web site and links to the page the recipe was read from, or to the site when that is unknown', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    open.mockClear();

    const withPage = mount({ marks: [ProvenanceMark.Web], sourceHandle: 'example.com', sourceUrl: 'https://example.com/r/1' });
    const siteOnly = mount({ marks: [ProvenanceMark.Web], sourceHandle: 'example.com' });
    await act(async () => (links(withPage)[0]?.props['onPress'] as () => void)());
    await act(async () => (links(siteOnly)[0]?.props['onPress'] as () => void)());

    expect(open).toHaveBeenNthCalledWith(1, 'https://example.com/r/1');
    expect(open).toHaveBeenNthCalledWith(2, 'https://example.com');
  });

  it('still says where it came from when no account is known, with no link', () => {
    const root = mount({ marks: [ProvenanceMark.Instagram] });

    expect(textContent(root).join('')).toContain(t().recipes.originInstagramA11y);
    expect(links(root)).toHaveLength(0);
  });

  it.each([ProvenanceMark.TikTok, ProvenanceMark.Facebook, ProvenanceMark.YouTube, ProvenanceMark.Pinterest, ProvenanceMark.Web])('says where a %s recipe came from even with no account', (mark) => {
    expect(textContent(mount({ marks: [mark] })).join('').length).toBeGreaterThan(0);
  });

  it.each([ProvenanceMark.Instagram, ProvenanceMark.TikTok, ProvenanceMark.Facebook, ProvenanceMark.YouTube, ProvenanceMark.Pinterest, ProvenanceMark.Web])('names the account in the link’s spoken label for a %s import', (mark) => {
    const root = mount({ marks: [mark], sourceHandle: 'refika', sourceUrl: 'https://example.com/x' });

    expect(String(links(root)[0]?.props['accessibilityLabel'])).toContain('refika');
  });

  it('adds "edited with AI" to an import a model rewrote, and not otherwise', () => {
    const edited = textContent(mount({ marks: [ProvenanceMark.Instagram, ProvenanceMark.Ai], sourceHandle: 'refika' })).join('');
    const plain = textContent(mount({ marks: [ProvenanceMark.Instagram], sourceHandle: 'refika' })).join('');

    expect(edited).toContain(t().recipes.originEditedByAiSuffix);
    expect(plain).not.toContain(t().recipes.originEditedByAiSuffix);
  });

  it('does not throw when the platform refuses to open the link', async () => {
    jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('no browser'));
    const root = mount({ marks: [ProvenanceMark.Web], sourceHandle: 'example.com' });

    await expect(act(async () => (links(root)[0]?.props['onPress'] as () => void)())).resolves.not.toThrow();
  });
});
