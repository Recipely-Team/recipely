import { defaultChefLook } from '@domain/chef/default-chef-look';
import type { ChefNode } from '@presentation/base/widgets/chef/model/chef-node';
import { ChefMood } from '@presentation/base/widgets/chef/model/chef-mood';
import { chefScene } from '@presentation/base/widgets/chef/art/scene-geometry';
import { chefColors } from '@presentation/base/theme/colors/palette/chef-colors';

const motions = (node: ChefNode): string[] =>
  node.kind === 'group' ? [...(node.motion === undefined ? [] : [node.motion]), ...node.children.flatMap(motions)] : [];
const fills = (node: ChefNode): string[] => [...(node.fill === undefined ? [] : [node.fill]), ...(node.kind === 'group' ? node.children.flatMap(fills) : [])];

describe('chef scene', () => {
  it('has the rig the moods animate, in every mood', () => {
    for (const mood of Object.values(ChefMood)) {
      const names = motions(chefScene(defaultChefLook, mood).root);
      expect(names).toEqual(expect.arrayContaining(['aura', 'root', 'sway', 'head', 'hat', 'armL', 'armR']));
    }
  });

  it('opens the talking mouth only while speaking, and stirs a pot only while working', () => {
    expect(motions(chefScene(defaultChefLook, ChefMood.Speaking).root)).toContain('talk');
    expect(motions(chefScene(defaultChefLook, ChefMood.Idle).root)).not.toContain('talk');
    expect(motions(chefScene(defaultChefLook, ChefMood.Working).root)).toEqual(expect.arrayContaining(['steam0', 'steam1', 'steam2']));
  });

  it('dresses the chef in the look it is given', () => {
    const beret = fills(chefScene({ ...defaultChefLook, hat: 'beret', apron: 'plum' }, ChefMood.Idle).root);
    expect(beret).toContain(chefColors.beret.fill);
    expect(beret).toContain(chefColors.apron.plum.fill);
    expect(fills(chefScene(defaultChefLook, ChefMood.Idle).root)).not.toContain(chefColors.beret.fill);
  });

  it('lets the aura colour the glow behind the chef', () => {
    const { gradients } = chefScene({ ...defaultChefLook, aura: 'mint' }, ChefMood.Idle);
    const glow = gradients.find((g) => g.key === 'au');
    expect(glow?.kind === 'radial' && glow.stops[0]?.[1]).toBe(chefColors.aura.mint);
  });
});
