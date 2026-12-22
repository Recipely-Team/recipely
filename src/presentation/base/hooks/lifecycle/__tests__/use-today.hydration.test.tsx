/**
 * @jest-environment jsdom
 */
/**
 * The symptom: opening /diary on the website threw React error #418 on every
 * browser (recipely-tests guest journey, 2026-12-22), so React threw away the
 * page the server sent and drew it again.
 *
 * The static export renders pages on the day the site was BUILT. `useToday`
 * gave React the same reader for the server snapshot, and React reads the
 * server snapshot again in the browser to hydrate — where it is now the day the
 * page is VISITED. Any day after a deploy, the date text differed.
 */
import { act, createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { hydrateRoot } from 'react-dom/client';
import { useToday } from '@presentation/base/hooks/lifecycle/use-today';

const Today = (): React.JSX.Element => createElement('span', null, useToday().value);

afterEach(() => jest.useRealTimers());

it('a page built yesterday hydrates today without a mismatch, then shows today', async () => {
  jest.useFakeTimers({ now: new Date(2026, 11, 21, 12) });
  const html = renderToString(createElement(Today));

  jest.setSystemTime(new Date(2026, 11, 22, 12));
  const container = document.createElement('div');
  container.innerHTML = html;
  const mismatches: unknown[] = [];
  await act(async () => {
    hydrateRoot(container, createElement(Today), { onRecoverableError: (error) => mismatches.push(error) });
  });

  expect(mismatches).toEqual([]);
  expect(container.textContent).toBe('2026-12-22');
});
