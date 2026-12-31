import { actionDetail } from '@application/assistant/session/assistant-transcript-lines';
import { AssistantTranscriptLineKind } from '@application/assistant/session/assistant-transcript-line-kind';
import type { AssistantActionRegistry } from '@application/assistant/actions/assistant-action-registry';
import type { AssistantActionType } from '@domain/assistant/actions/assistant-action-type';
import { isAssistantAction } from '@domain/assistant/actions/is-assistant-action';
import type { AssistantTextReply } from '@domain/assistant/session/assistant-text-reply';
import { Chars, fail, type Failure, ok, type Result } from '@shared-kernel/core';
import { DiagnosticMessage } from '@core/failure/diagnostic-message';
import { UnknownFailure } from '@core/failure/kinds/unknown-failure';

/** The transcript line an action that ran leaves behind. */
interface ActionLine {
  readonly kind: typeof AssistantTranscriptLineKind.Action;
  readonly action: AssistantActionType;
  readonly detail?: string;
}

/**
 * **Run the action a typed answer asked for** — through the screens' registry.
 *
 * @remarks
 * - **A line only for an action the app knows**: one that ran but has no
 *   transcript name answers `null`, and so does one that waits for the user's yes.
 * - **An action that could not run is a failure**: the user was told it was
 *   happening, so its not happening is news.
 */
export class RunAssistantActionUseCase {
  constructor(private readonly registry: AssistantActionRegistry) {}

  async execute(action: NonNullable<AssistantTextReply['action']>): Promise<Result<ActionLine | null, Failure>> {
    const result = await this.registry.run(action.name, action.arg);
    if (!result.ok) {
      return fail(new UnknownFailure(DiagnosticMessage.assistant.actionFailed(result.error ?? Chars.empty)));
    }
    // "Published the recipe" while the sheet still asks would be a receipt for nothing.
    if (!isAssistantAction(action.name) || result.awaiting === true) return ok(null);
    const detail = actionDetail(action.name, action.arg, { ...result });
    return ok({
      kind: AssistantTranscriptLineKind.Action,
      action: action.name,
      ...(detail !== undefined ? { detail } : {}),
    });
  }
}
