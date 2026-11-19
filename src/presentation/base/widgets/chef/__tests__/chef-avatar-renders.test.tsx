import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { defaultChefLook } from '@domain/chef/default-chef-look';
import * as sceneGeometry from '@presentation/base/widgets/chef/art/scene-geometry';
import { ChefAvatar } from '@presentation/base/widgets/chef/chef-avatar';
import { ChefMotionGroup } from '@presentation/base/widgets/chef/render/chef-motion-group';

/**
 * Reported as: "the assistant makes the app too slow, especially in the customise
 * screen". Every still wardrobe tile mounted the moving chef's animated groups, and
 * every tap redrew every tile because each tile gets a new look object.
 */
describe('ChefAvatar render cost', () => {
  const draw = (renderer: ReactTestRenderer | undefined, element: React.JSX.Element): ReactTestRenderer => {
    let next = renderer;
    act(() => {
      if (next === undefined) next = create(element);
      else next.update(element);
    });
    return next!;
  };

  afterEach(() => jest.restoreAllMocks());

  it('mounts no animated group for a still chef', () => {
    const renderer = draw(undefined, <ChefAvatar size={80} isAnimated={false} />);
    expect(renderer.root.findAllByType(ChefMotionGroup)).toHaveLength(0);
  });

  it('animates the groups of a moving chef', () => {
    const renderer = draw(undefined, <ChefAvatar size={80} />);
    expect(renderer.root.findAllByType(ChefMotionGroup).length).toBeGreaterThan(0);
  });

  it('does not redraw a still chef given an equal look in a new object', () => {
    const scene = jest.spyOn(sceneGeometry, 'chefScene');
    const renderer = draw(undefined, <ChefAvatar size={80} isAnimated={false} look={{ ...defaultChefLook }} />);
    draw(renderer, <ChefAvatar size={80} isAnimated={false} look={{ ...defaultChefLook }} />);
    draw(renderer, <ChefAvatar size={80} isAnimated={false} look={{ ...defaultChefLook }} />);
    expect(scene).toHaveBeenCalledTimes(1);
  });

  it('redraws a still chef when what it wears changes', () => {
    const scene = jest.spyOn(sceneGeometry, 'chefScene');
    const renderer = draw(undefined, <ChefAvatar size={80} isAnimated={false} look={defaultChefLook} />);
    draw(renderer, <ChefAvatar size={80} isAnimated={false} look={{ ...defaultChefLook, accessory: 'spoon' }} />);
    expect(scene).toHaveBeenCalledTimes(2);
  });
});
