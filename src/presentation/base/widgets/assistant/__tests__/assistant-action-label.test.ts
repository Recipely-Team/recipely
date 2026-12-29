import { AssistantAction, type AssistantActionType } from '@domain/assistant/actions/assistant-action-type';
import { assistantActionLabel } from '@presentation/base/widgets/assistant/assistant-action-label';
import { t } from '@presentation/i18n';

describe('assistantActionLabel', () => {
  it('names an action the catalogue knows in the catalogue words', () => {
    expect(assistantActionLabel(t(), AssistantAction.Save)).toBe(t().assistant.actions[AssistantAction.Save]);
  });

  it('says "done" for an action newer than the catalogue, never the raw identifier', () => {
    expect(assistantActionLabel(t(), 'brandNewAction' as AssistantActionType)).toBe(t().assistant.actionDone);
  });
});
