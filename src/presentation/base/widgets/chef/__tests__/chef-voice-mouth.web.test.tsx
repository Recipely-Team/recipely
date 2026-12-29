/** On the web the speaking mouth is the plain talk loop: the voice level is ignored and the group is drawn as given. */
import { ChefVoiceMouth } from '@presentation/base/widgets/chef/render/chef-voice-mouth.web';
import { renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { Text } from 'react-native';

const mockGroup = jest.fn();
jest.mock('@presentation/base/widgets/chef/render/chef-motion-group', () => ({
  ChefMotionGroup: (props: { children: React.ReactNode }) => {
    mockGroup(props);
    return props.children;
  },
}));

describe('ChefVoiceMouth on the web', () => {
  it('hands its motion to the plain motion group and draws its children', () => {
    const clock = { get: () => 0 } as never;
    const { root } = renderComponent(
      <ChefVoiceMouth clock={clock} voice={{ get: () => 0.8 } as never} track={undefined} rest={undefined} origin={[1, 2]}>
        <Text>mouth</Text>
      </ChefVoiceMouth>,
    );

    expect(textContent(root)).toContain('mouth');
    expect(mockGroup.mock.calls[0]?.[0]).toMatchObject({ clock, origin: [1, 2] });
    expect(mockGroup.mock.calls[0]?.[0]).not.toHaveProperty('voice');
  });
});
