/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@presentation/base/feedback/show-toast', () => ({ showErrorToast: jest.fn() }));

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { NetworkFailure, type Failure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import type { Result } from '@core/result/result';
import type { ApplicationStores } from '@application/di/application-stores';
import { showErrorToast } from '@presentation/base/feedback/show-toast';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useShoppingAddDraft } from '@presentation/app/shopping-list/hooks/use-shopping-add-draft';

type Added = Result<{ items: never[]; added: number; merged: number }, Failure>;

const mount = (addText: (text: string) => Promise<Added>) =>
  renderHookIn(() => useShoppingAddDraft(), { shoppingListStore: createStore(() => ({ addText })) } as unknown as Partial<ApplicationStores>);

describe('useShoppingAddDraft', () => {
  beforeEach(() => jest.clearAllMocks());

  it('sends what was typed and empties the field once the line is on the list', async () => {
    const addText = jest.fn(async (_text: string): Promise<Added> => ok({ items: [], added: 1, merged: 0 }));
    const hook = mount(addText);
    act(() => hook.current.onChangeDraft('2 su bardağı un'));

    await act(async () => hook.current.onAdd());

    expect(addText).toHaveBeenCalledWith('2 su bardağı un');
    expect(hook.current.draft).toBe('');
    expect(hook.current.isAdding).toBe(false);
  });

  it('keeps the typed text and shows the failure when the line could not be added', async () => {
    const failure = new NetworkFailure('offline');
    const hook = mount(async () => fail(failure));
    act(() => hook.current.onChangeDraft('süt'));

    await act(async () => hook.current.onAdd());

    expect(hook.current.draft).toBe('süt');
    expect(showErrorToast).toHaveBeenCalledWith(failure);
  });

  it('adds once however many times the button is pressed while the request is in flight', async () => {
    let finish: (result: Added) => void = () => undefined;
    const addText = jest.fn(() => new Promise<Added>((resolve) => { finish = resolve; }));
    const hook = mount(addText);
    act(() => hook.current.onChangeDraft('süt'));

    act(() => hook.current.onAdd());
    act(() => hook.current.onAdd());
    expect(hook.current.isAdding).toBe(true);
    await act(async () => finish(ok({ items: [], added: 1, merged: 0 })));

    expect(addText).toHaveBeenCalledTimes(1);
  });
});
