import { ToolRunStatus, TranscriptEntryKind, type TranscriptEntry } from '@live-assistant/core';
import { actionDetail, toTranscriptLines } from '@application/assistant/session/assistant-transcript-lines';
import { AssistantAction } from '@domain/assistant/actions/assistant-action-type';

const ran = (response: Record<string, unknown>): TranscriptEntry =>
  ({
    kind: TranscriptEntryKind.Tool,
    id: '1',
    status: ToolRunStatus.Succeeded,
    call: { id: '1', name: 'runAction', args: { action: AssistantAction.PublishDraft } },
    response,
  }) as unknown as TranscriptEntry;

describe('when the assistant panel shows a receipt', () => {
  it('does not say "Published the recipe" while the sheet is still asking', () => {
    expect(toTranscriptLines([ran({ ok: true, awaiting: true, title: 'Soup' })], [])).toEqual([]);
    expect(toTranscriptLines([ran({ ok: true, title: 'Soup' })], [])).toHaveLength(1);
  });
});

describe('what the app adds beside the session', () => {
  it('stays where it was said', () => {
    const typed = { kind: 'speech', id: 'typed', speaker: 'user', text: 'hi' } as never;
    const both = toTranscriptLines([ran({ ok: true })], [{ after: 0, line: typed }, { after: 1, line: typed }]);
    expect(both.map((line) => line.id)).toEqual(['typed', '1', 'typed']);
  });
});

describe('what a receipt in the assistant panel says beside the action', () => {
  it.each([
    [AssistantAction.Navigate, 'shoppingList'],
    [AssistantAction.SwitchTab, 'drafts'],
    [AssistantAction.SetDraftField, 'servings=4'],
  ])('never shows the app\'s own word: %s %s', (action, arg) => {
    expect(actionDetail(action, arg, undefined)).toBeUndefined();
  });

  it.each([['an empty one', ''], ['one with structure', '{"name":"egg"}'], ['one too long for a chip', 'x'.repeat(41)]])(
    'leaves out a detail nobody can read at a glance: %s',
    (_what, arg) => expect(actionDetail(AssistantAction.Search, arg, undefined)).toBeUndefined(),
  );

  it('shows what the user asked for, and the title once there is one', () => {
    expect(actionDetail(AssistantAction.Search, 'chicken', undefined)).toBe('chicken');
    expect(actionDetail(AssistantAction.GenerateRecipe, 'lentil soup', { title: 'Red Lentil Soup' })).toBe('Red Lentil Soup');
  });
});
