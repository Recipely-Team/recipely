import { AssistantStatus } from '@application/assistant/session/assistant-status';
import { renderComponent } from '@presentation/base/test-support/render-component';
import { AssistantMascot } from '@presentation/base/widgets/assistant/parts/assistant-mascot';
import { ChefAvatar } from '@presentation/base/widgets/chef/chef-avatar';
import { ChefMood } from '@presentation/base/widgets/chef/model/chef-mood';

describe('AssistantMascot', () => {
  it.each([
    [AssistantStatus.Idle, ChefMood.Idle],
    [AssistantStatus.Connecting, ChefMood.Idle],
    [AssistantStatus.Listening, ChefMood.Listening],
    [AssistantStatus.Thinking, ChefMood.Thinking],
    [AssistantStatus.Speaking, ChefMood.Speaking],
    [AssistantStatus.Working, ChefMood.Working],
    [AssistantStatus.Unavailable, ChefMood.Sorry],
  ])('shows the chef %s as the %s mood, at the surface size', (status, mood) => {
    const { root } = renderComponent(<AssistantMascot size={40} status={status} />);
    const chef = root.findByType(ChefAvatar);
    expect(chef.props).toMatchObject({ mood, size: 40, isAnimated: true });
  });

  it('holds a transcript portrait still', () => {
    const { root } = renderComponent(<AssistantMascot size={19} status={AssistantStatus.Idle} isAnimated={false} />);
    expect(root.findByType(ChefAvatar).props['isAnimated']).toBe(false);
  });
});
