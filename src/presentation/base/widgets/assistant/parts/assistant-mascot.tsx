import { AssistantStatus, type AssistantStatusType } from '@application/assistant/session/assistant-status';
import { ChefAvatar } from '@presentation/base/widgets/chef/chef-avatar';
import { ChefMood, type ChefMoodType } from '@presentation/base/widgets/chef/model/chef-mood';
import { useChefLook } from '@presentation/base/hooks/chef/use-chef-look';
import { useAssistantVoiceLevel } from '@presentation/base/hooks/assistant/use-assistant-voice-level';

/** Which mood shows each assistant state. */
const MOOD_BY_STATUS: Readonly<Record<AssistantStatusType, ChefMoodType>> = {
  [AssistantStatus.Idle]: ChefMood.Idle,
  [AssistantStatus.Connecting]: ChefMood.Idle,
  [AssistantStatus.Listening]: ChefMood.Listening,
  [AssistantStatus.Thinking]: ChefMood.Thinking,
  [AssistantStatus.Speaking]: ChefMood.Speaking,
  [AssistantStatus.Working]: ChefMood.Working,
  [AssistantStatus.Unavailable]: ChefMood.Sorry,
};

export interface AssistantMascotProps {
  size: number;
  status: AssistantStatusType;
  /**
   * Whether this mascot is the live one. A transcript shows one avatar per
   * assistant turn; only the live chef moves, the portraits hold still.
   */
  isAnimated?: boolean;
}

/**
 * The chef the user actually talks to, at the size of the surface it sits on.
 *
 * @remarks
 * - **The face is the status indicator.** The chef listens, thinks, speaks,
 *   stirs a pot while the app works, and looks sorry when the assistant is
 *   unavailable — the session's state in a vocabulary everyone already reads.
 * - **Dressed as the user chose** in the wardrobe (the default chef for guests).
 * - **Same size and place as before.** Every assistant surface (launcher, mini
 *   bar, header, bubbles, orb) keeps its own size; only the drawing changed.
 */
export const AssistantMascot = ({ size, status, isAnimated = true }: AssistantMascotProps): React.JSX.Element => {
  const look = useChefLook();
  const isSpeaking = status === AssistantStatus.Speaking && isAnimated;
  // Lip-sync: while the assistant talks, the mouth follows its voice.
  const voice = useAssistantVoiceLevel(isSpeaking);
  return <ChefAvatar size={size} mood={MOOD_BY_STATUS[status]} look={look} isAnimated={isAnimated} voice={isSpeaking ? voice : null} />;
};
