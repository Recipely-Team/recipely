/**
 * @jest-environment jsdom
 */
/** The browser half of an Arabic page: the document, dialogs outside the root, field hints and Latin names. */
import { act } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { LayoutDirection } from '@presentation/base/widgets/direction/layout-direction.web';
import { emptyFieldDirection, RIGHT_TO_LEFT_TEXT } from '@presentation/base/widgets/direction/right-to-left-text.web';
import { useDocumentLanguage } from '@presentation/base/widgets/direction/use-document-language.web';
import { useIsRightToLeft } from '@presentation/i18n/use-is-right-to-left';
import { setLocale } from '@presentation/i18n';
import { getLocaleSnapshot } from '@presentation/i18n/i18n';

const Page = ({ isRightToLeft }: { isRightToLeft: boolean }): React.JSX.Element => {
  useDocumentLanguage();
  return <LayoutDirection isRightToLeft={isRightToLeft}>{null}</LayoutDirection>;
};

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/** The web fetches a language's catalogue when it is chosen, and changes over once it is there. */
const switchTo = async (locale: string): Promise<void> => {
  await act(async () => {
    setLocale(locale);
    while (getLocaleSnapshot() !== locale) await new Promise((resolve) => setTimeout(resolve, 5));
  });
};

describe('an Arabic page in the browser', () => {
  afterEach(() => setLocale('en'));

  it('tells the document, so dialogs opened outside the app mirror too, and undoes it on the way back', async () => {
    const host = document.body.appendChild(document.createElement('div'));
    const root = createRoot(host);
    await switchTo('ar');
    act(() => root.render(<Page isRightToLeft />));
    expect([document.documentElement.lang, document.documentElement.dir]).toEqual(['ar', 'rtl']);
    expect(host.querySelector('[dir="rtl"]')).not.toBeNull();

    await switchTo('ko');
    act(() => root.render(<Page isRightToLeft={false} />));
    expect([document.documentElement.lang, document.documentElement.dir]).toEqual(['ko', 'ltr']);
    expect(host.querySelector('[dir="ltr"]')).not.toBeNull();
    act(() => root.unmount());
  });

  // The site is built in English: React kept that page's `dir="ltr"` for every Arabic visitor.
  it('mirrors a page that was built in English and opened in Arabic', async () => {
    const App = (): React.JSX.Element => <Page isRightToLeft={useIsRightToLeft()} />;
    const host = document.body.appendChild(document.createElement('div'));
    host.innerHTML = renderToString(<App />);
    await switchTo('ar');
    const mismatches: unknown[] = [];

    await act(async () => {
      hydrateRoot(host, <App />, { onRecoverableError: (error) => mismatches.push(error) });
    });

    expect(mismatches).toEqual([]);
    expect(host.querySelector('[dir="rtl"]')).not.toBeNull();
  });

  it('puts the hint of an empty field on the reading side, and lets typed text decide for itself', () => {
    expect([emptyFieldDirection(true, ''), emptyFieldDirection(true, undefined)]).toEqual([{ dir: 'rtl' }, { dir: 'rtl' }]);
    expect(emptyFieldDirection(true, 'cook@example.com')).toBeUndefined();
    expect(emptyFieldDirection(false, '')).toBeUndefined();
    expect(RIGHT_TO_LEFT_TEXT).toEqual({ textAlign: 'right' });
  });
});
