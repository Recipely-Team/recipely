import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { NetworkFailure, type Failure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import type { Result } from '@core/result/result';
import { shoppingItemOf } from '@application/shopping/__fixtures__/shopping-fixtures';
import type { ShoppingItemEdit } from '@application/shopping/write/shopping-item-edit';
import type { ShoppingItemEntity } from '@domain/shopping/items/shopping-item-entity';
import type { ApplicationStores } from '@application/di/application-stores';
import { failureContent } from '@presentation/base/errors/failure-lookups';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useShoppingItemEditor } from '@presentation/app/shopping-list/hooks/use-shopping-item-editor';
import { t } from '@presentation/i18n';

const FLOUR = shoppingItemOf({ id: 'a', label: 'un', quantity: 2, unit: 'su bardağı' });

const mount = (edit: (id: string, fields: ShoppingItemEdit) => Promise<Result<ShoppingItemEntity, Failure>>) =>
  renderHookIn(() => useShoppingItemEditor(), { shoppingListStore: createStore(() => ({ edit })) } as unknown as Partial<ApplicationStores>);

describe('useShoppingItemEditor', () => {
  it('opens a line with its label, amount and unit filled into the sheet', () => {
    const hook = mount(async () => ok(FLOUR));

    act(() => hook.current.open(FLOUR));

    expect(hook.current.editing).toBe(FLOUR);
    expect(hook.current.fields).toEqual({ label: 'un', quantityText: '2', unit: 'su bardağı' });
  });

  it('opens a line without a unit with an empty unit field', () => {
    const hook = mount(async () => ok(FLOUR));

    act(() => hook.current.open(shoppingItemOf({ unit: null })));

    expect(hook.current.fields.unit).toBe('');
  });

  it('closes the sheet without saving', () => {
    const edit = jest.fn(async () => ok(FLOUR));
    const hook = mount(edit);
    act(() => hook.current.open(FLOUR));

    act(() => hook.current.close());

    expect(hook.current.editing).toBeNull();
    expect(edit).not.toHaveBeenCalled();
  });

  it('saves the typed fields for that line and closes the sheet', async () => {
    const edit = jest.fn(async (_id: string, _fields: ShoppingItemEdit) => ok(FLOUR));
    const hook = mount(edit);
    act(() => hook.current.open(FLOUR));
    act(() => hook.current.onChange({ label: 'un (elenmiş)', quantityText: '3', unit: 'su bardağı' }));

    await act(async () => hook.current.save());

    expect(edit).toHaveBeenCalledWith('a', { label: 'un (elenmiş)', quantityText: '3', unit: 'su bardağı' });
    expect(hook.current.editing).toBeNull();
    expect(hook.current.isSaving).toBe(false);
  });

  it('keeps the sheet open with the reason in the field when the edit is refused, and clears it on the next keystroke', async () => {
    const refusal = new NetworkFailure('offline');
    const hook = mount(async () => fail(refusal));
    act(() => hook.current.open(FLOUR));

    await act(async () => hook.current.save());

    expect(hook.current.editing).toBe(FLOUR);
    expect(hook.current.error).toBe(failureContent(t(), refusal).body);
    act(() => hook.current.onChange({ ...hook.current.fields, label: 'un!' }));
    expect(hook.current.error).toBeNull();
  });

  it('does nothing when saved with no line open', () => {
    const edit = jest.fn(async () => ok(FLOUR));
    const hook = mount(edit);

    act(() => hook.current.save());

    expect(edit).not.toHaveBeenCalled();
  });

  it('sends one edit however many times Save is pressed while it is in flight', async () => {
    let finish: (result: Result<ShoppingItemEntity, Failure>) => void = () => undefined;
    const edit = jest.fn(() => new Promise<Result<ShoppingItemEntity, Failure>>((resolve) => { finish = resolve; }));
    const hook = mount(edit);
    act(() => hook.current.open(FLOUR));

    act(() => hook.current.save());
    act(() => hook.current.save());
    await act(async () => finish(ok(FLOUR)));

    expect(edit).toHaveBeenCalledTimes(1);
  });
});
