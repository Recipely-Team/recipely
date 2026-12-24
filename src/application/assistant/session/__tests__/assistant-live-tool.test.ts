import type { ToolCall } from '@live-assistant/core';
import { AssistantActionRegistry } from '@application/assistant/actions/assistant-action-registry';
import { createRunActionTool } from '@application/assistant/session/assistant-live-tool';
import { ApiLiveTool } from '@application/assistant/session/live-tool-contract';
import { AssistantAction } from '@domain/assistant/actions/assistant-action-type';
import { AssistantActionError } from '@domain/assistant/actions/assistant-action-error';

const CALL = { id: 'call-1', name: ApiLiveTool.name } as unknown as ToolCall;

describe('createRunActionTool', () => {
  it('runs the action the model named with its argument and hands the registry answer back', async () => {
    const registry = new AssistantActionRegistry();
    const handler = jest.fn(async (arg?: string) => ({ ok: true as const, title: arg }));
    registry.register(AssistantAction.Search, handler);

    const answer = await createRunActionTool(registry).run({ [ApiLiveTool.actionField]: AssistantAction.Search, [ApiLiveTool.argField]: 'mercimek' }, CALL);

    expect(handler).toHaveBeenCalledWith('mercimek');
    expect(answer).toMatchObject({ ok: true });
  });

  it('drops an empty argument rather than passing a blank to the handler', async () => {
    const registry = new AssistantActionRegistry();
    const handler = jest.fn(async () => ({ ok: true as const }));
    registry.register(AssistantAction.Search, handler);

    await createRunActionTool(registry).run({ [ApiLiveTool.actionField]: AssistantAction.Search, [ApiLiveTool.argField]: '' }, CALL);

    expect(handler).toHaveBeenCalledWith(undefined);
  });

  it('tells the model an action that is not a word is unavailable, instead of throwing', async () => {
    const answer = await createRunActionTool(new AssistantActionRegistry()).run({ [ApiLiveTool.actionField]: 42 }, CALL);

    expect(answer).toMatchObject({ ok: false, error: AssistantActionError.UnknownAction });
  });
});
