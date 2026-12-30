/** Help & Feedback: the phone sheet and the web dialog both need a subject and a message, say when sending failed, and thank the sender. */
import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import type { Failure } from '@shared-kernel/core';
import { NetworkFailure } from '@core/failure';
import type { ApplicationStores } from '@application/di/application-stores';
import type { FeedbackStore } from '@application/feedback/feedback-store-contract';
import { isLabelDisabled, pressByLabel, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { callProp } from '@presentation/base/test-support/node-props';
import { FeedbackSheet } from '@presentation/app/profile/sheets/feedback-sheet';
import { WebFeedbackModal } from '@presentation/app/profile/sheets/web-feedback-modal';
import { WebFeedbackSuccess } from '@presentation/app/profile/sheets/web-feedback-success';
import { t } from '@presentation/i18n';

type Sheet = typeof FeedbackSheet | typeof WebFeedbackModal;

const SENDERS: readonly [string, Sheet][] = [
  ['FeedbackSheet', FeedbackSheet],
  ['WebFeedbackModal', WebFeedbackModal],
];

const typeInto = (root: ReturnType<typeof renderComponent>['root'], placeholder: string, text: string): void => {
  const field = root.find((n) => n.props['placeholder'] === placeholder && typeof n.props['onChangeText'] === 'function');
  act(() => callProp(field, 'onChangeText', text));
};

const mount = (Sheet: Sheet, result: Failure | null = null, isSubmitting = false): {
  root: ReturnType<typeof renderComponent>['root'];
  submit: jest.Mock;
  onClose: jest.Mock;
} => {
  const submit = jest.fn(async () => result);
  const onClose = jest.fn();
  const feedbackStore = createStore<FeedbackStore>(() => ({ isSubmitting, submit }));
  const { root } = renderComponent(<Sheet visible onClose={onClose} />, { feedbackStore } as unknown as Partial<ApplicationStores>);
  return { root, submit, onClose };
};

describe.each(SENDERS)('%s', (_name, Sheet) => {
  it('cannot send until both a subject and a message are written', () => {
    const { root } = mount(Sheet);
    expect(isLabelDisabled(root, t().support.send)).toBe(true);

    typeInto(root, t().support.subjectPlaceholder, 'Crash');
    expect(isLabelDisabled(root, t().support.send)).toBe(true);
    typeInto(root, t().support.messagePlaceholder, '   ');
    expect(isLabelDisabled(root, t().support.send)).toBe(true);
    typeInto(root, t().support.messagePlaceholder, 'The timer froze');

    expect(isLabelDisabled(root, t().support.send)).toBe(false);
  });

  it('submits what was typed and then thanks the sender', async () => {
    const { root, submit } = mount(Sheet);
    typeInto(root, t().support.subjectPlaceholder, 'Tarif çökmesi');
    typeInto(root, t().support.messagePlaceholder, 'Zamanlayıcı donuyor');

    await act(async () => pressByLabel(root, t().support.send));

    expect(submit).toHaveBeenCalledWith({ subject: 'Tarif çökmesi', message: 'Zamanlayıcı donuyor' });
    expect(textContent(root)).toContain(t().support.sentTitle);
    expect(textContent(root)).toContain(t().support.sentSub);
  });

  it('shows the error and keeps the form when sending failed', async () => {
    const { root } = mount(Sheet, new NetworkFailure('offline'));
    typeInto(root, t().support.subjectPlaceholder, 'Crash');
    typeInto(root, t().support.messagePlaceholder, 'The timer froze');

    await act(async () => pressByLabel(root, t().support.send));

    expect(textContent(root)).toContain(t().support.error);
    expect(textContent(root)).not.toContain(t().support.sentTitle);
  });

  it('closes from the thank-you screen and starts the next time with an empty form', async () => {
    const { root, onClose } = mount(Sheet);
    typeInto(root, t().support.subjectPlaceholder, 'Hi');
    typeInto(root, t().support.messagePlaceholder, 'There');
    await act(async () => pressByLabel(root, t().support.send));

    act(() => pressByLabel(root, t().support.sentDone));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(root.findAll((n) => n.props['placeholder'] === t().support.subjectPlaceholder).map((n) => n.props['value'])).not.toContain('Hi');
  });
});

describe('FeedbackSheet while sending', () => {
  it('blocks a second send while the first is in flight', () => {
    const { root } = mount(FeedbackSheet, null, true);
    typeInto(root, t().support.subjectPlaceholder, 'Crash');
    typeInto(root, t().support.messagePlaceholder, 'The timer froze');

    expect(isLabelDisabled(root, t().support.send)).toBe(true);
  });
});

describe('WebFeedbackSuccess', () => {
  it('thanks the sender', () => {
    const { root } = renderComponent(<WebFeedbackSuccess />);

    expect(textContent(root)).toEqual(expect.arrayContaining([t().support.sentTitle, t().support.sentSub]));
  });
});
