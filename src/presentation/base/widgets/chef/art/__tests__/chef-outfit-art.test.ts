import { defaultChefLook } from '@domain/chef/default-chef-look';
import type { ChefLook } from '@domain/chef/chef-look';
import { chefColors } from '@presentation/base/theme/colors/palette/chef-colors';
import { ChefMood } from '@presentation/base/widgets/chef/model/chef-mood';
import type { ChefNode } from '@presentation/base/widgets/chef/model/chef-node';
import { armArt, handItemArt } from '@presentation/base/widgets/chef/art/arm-geometry';
import { apronArt, topArt } from '@presentation/base/widgets/chef/art/outfit-geometry';
import { chefScene } from '@presentation/base/widgets/chef/art/scene-geometry';

const countNodes = (node: ChefNode | null): number =>
  node === null ? 0 : node.kind === 'group' ? 1 + node.children.reduce((sum, child) => sum + countNodes(child), 0) : 1;

const lookWith = (over: Record<string, string>): ChefLook => ({ ...defaultChefLook, ...over }) as ChefLook;

describe('the chef outfit art', () => {
  it.each(Object.keys(chefColors.top))('draws the %s top, with its own details', (id) => {
    expect(topArt(id)).toMatchObject({ kind: 'group' });
  });

  it('draws the tops differently from each other, so each choice shows', () => {
    const sizes = Object.keys(chefColors.top).map((id) => countNodes(topArt(id)));

    expect(new Set(sizes).size).toBeGreaterThan(1);
  });

  it('draws no top for a name it does not know, so a stale saved look never crashes the chef', () => {
    expect(topArt('cape')).toBeNull();
  });

  it.each(Object.keys(chefColors.apron))('draws the %s apron', (id) => {
    expect(apronArt(id)).toMatchObject({ kind: 'group' });
  });

  it('draws no apron for a name it does not know', () => {
    expect(apronArt('tabard')).toBeNull();
  });
});

describe('the chef hands', () => {
  it.each(['spoon', 'whisk', 'stir'])('draws the %s upright at the hand', (id) => {
    expect(handItemArt(id)).toMatchObject({ kind: 'group' });
  });

  it('holds nothing for an item it does not know', () => {
    expect(handItemArt('trident')).toBeNull();
  });

  const arm = (over: Partial<Parameters<typeof armArt>[0]> = {}) =>
    armArt({ side: 'R', angle: 10, sleeve: '#fff', sleeveLine: '#eee', item: null, isMitt: false, isThumbUp: false, ...over });

  it('draws a mitt instead of a bare hand, and a thumb only when asked', () => {
    const bare = countNodes(arm());
    const mitt = countNodes(arm({ isMitt: true }));
    const thumbUp = countNodes(arm({ isThumbUp: true }));

    expect(mitt).not.toBe(bare);
    expect(thumbUp).toBeGreaterThan(bare);
  });

  it('draws a held item as part of the arm', () => {
    expect(countNodes(arm({ item: handItemArt('spoon') }))).toBeGreaterThan(countNodes(arm()));
  });
});

describe('the whole chef', () => {
  it('draws glasses only for a chef who wears them', () => {
    const plain = countNodes(chefScene(lookWith({ accessory: 'none' }), ChefMood.Idle).root);
    const glasses = countNodes(chefScene(lookWith({ accessory: 'glasses' }), ChefMood.Idle).root);

    expect(glasses).toBeGreaterThan(plain);
  });

  it.each(['bowtie', 'scarf'])('draws the %s at the neck', (accessory) => {
    const plain = countNodes(chefScene(lookWith({ accessory: 'none' }), ChefMood.Idle).root);

    expect(countNodes(chefScene(lookWith({ accessory }), ChefMood.Idle).root)).toBeGreaterThan(plain);
  });

  it.each(['spoon', 'whisk', 'mitt'])('puts the %s in the chef\'s hand', (accessory) => {
    const plain = countNodes(chefScene(lookWith({ accessory: 'none' }), ChefMood.Idle).root);

    expect(countNodes(chefScene(lookWith({ accessory }), ChefMood.Idle).root)).not.toBe(plain);
  });

  it('draws every mood without failing', () => {
    for (const mood of Object.values(ChefMood)) expect(chefScene(defaultChefLook, mood).root).toMatchObject({ kind: 'group' });
  });
});
