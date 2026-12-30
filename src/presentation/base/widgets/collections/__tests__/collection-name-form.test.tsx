/**
 * CollectionNameForm: Create waits for a usable name; a taken name or a full set of collections
 * shows under the field and keeps the form; anything else is a toast; typing clears the error.
 */
import { act, type ReactTestInstance } from 'react-test-renderer';
import type { Failure } from '@shared-kernel/core';
import { ConflictFailure, ErrorMessageKey, UnknownFailure } from '@core/failure';
import { showErrorToast } from '@presentation/base/feedback/show-toast';
import { renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { CollectionNameForm } from '@presentation/base/widgets/collections/collection-name-form';
import { t } from '@presentation/i18n';

jest.mock('@presentation/base/feedback/show-toast', () => ({ showErrorToast: jest.fn() }));

const tr = t();

const renderForm = async (answer: Failure | null = null, initialName = '') => {
  const onSubmit = jest.fn(async (_name: string) => answer);
  const onCancel = jest.fn();
  const { root } = renderComponent(<CollectionNameForm initialName={initialName} confirmLabel={tr.collections.create} onSubmit={onSubmit} onCancel={onCancel} />);
  await act(async () => undefined);
  return { root, onSubmit, onCancel };
};

const createButton = (root: ReactTestInstance): ReactTestInstance => {
  const found = root.findAll((n) => n.props['accessibilityRole'] === 'button' && n.props['accessibilityState'] !== undefined && textContent(n).includes(tr.collections.create));
  if (found[0] === undefined) throw new Error('no Create button');
  return found[0];
};

const isCreateDisabled = (root: ReactTestInstance): boolean =>
  (createButton(root).props['accessibilityState'] as { disabled: boolean }).disabled;

const type = (root: ReactTestInstance, text: string): void => {
  const field = root.find((n) => n.props['accessibilityLabel'] === tr.collections.nameLabel && typeof n.props['onChangeText'] === 'function');
  act(() => (field.props['onChangeText'] as (value: string) => void)(text));
};

const pressCreate = async (root: ReactTestInstance): Promise<void> => {
  await act(async () => (createButton(root).props['onPress'] as () => void)());
};

const taken = () => new ConflictFailure('taken', undefined, ErrorMessageKey.collectionNameTaken);

beforeEach(() => jest.clearAllMocks());

describe('CollectionNameForm', () => {
  it('Create is disabled while the name is empty', async () => {
    const { root } = await renderForm();

    expect(isCreateDisabled(root)).toBe(true);
  });

  it('Create stays disabled for a name of only spaces, and submits nothing', async () => {
    const { root, onSubmit } = await renderForm();

    type(root, '   ');
    await pressCreate(root);

    expect(isCreateDisabled(root)).toBe(true);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('Create sends the typed name', async () => {
    const { root, onSubmit } = await renderForm();

    type(root, 'Desserts');
    expect(isCreateDisabled(root)).toBe(false);
    await pressCreate(root);

    expect(onSubmit).toHaveBeenCalledWith('Desserts');
    expect(showErrorToast).not.toHaveBeenCalled();
  });

  it('a name already in use says so under the field and keeps the form', async () => {
    const { root } = await renderForm(taken());

    type(root, 'Desserts');
    await pressCreate(root);

    expect(textContent(root)).toContain(tr.collections.nameTaken);
    expect(textContent(root)).not.toContain(tr.collections.nameHint);
    expect(isCreateDisabled(root)).toBe(true);
    expect(showErrorToast).not.toHaveBeenCalled();
  });

  it('a full set of collections says so under the field', async () => {
    const { root } = await renderForm(new ConflictFailure('full', undefined, ErrorMessageKey.collectionsFull));

    type(root, 'Desserts');
    await pressCreate(root);

    expect(textContent(root)).toContain(tr.collections.full);
    expect(showErrorToast).not.toHaveBeenCalled();
  });

  it('any other failure is a toast, not an error under the field', async () => {
    const failure = new UnknownFailure('offline');
    const { root } = await renderForm(failure);

    type(root, 'Desserts');
    await pressCreate(root);

    expect(showErrorToast).toHaveBeenCalledWith(failure);
    expect(textContent(root)).toContain(tr.collections.nameHint);
  });

  it('typing again clears the error and lets Create try again', async () => {
    const { root } = await renderForm(taken());
    type(root, 'Desserts');
    await pressCreate(root);

    type(root, 'Desserts 2');

    expect(textContent(root)).not.toContain(tr.collections.nameTaken);
    expect(textContent(root)).toContain(tr.collections.nameHint);
    expect(isCreateDisabled(root)).toBe(false);
  });

  it('Cancel closes without submitting', async () => {
    const { root, onSubmit, onCancel } = await renderForm(null, 'Weeknight');
    const cancel = root.findAll((n) => typeof n.props['onPress'] === 'function' && textContent(n).includes(tr.collections.cancel))[0]!;

    act(() => (cancel.props['onPress'] as () => void)());

    expect(onCancel).toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
