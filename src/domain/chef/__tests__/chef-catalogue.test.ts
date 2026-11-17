import { chefCatalogue } from '@domain/chef/chef-catalogue';
import { defaultChefLook } from '@domain/chef/default-chef-look';
import { ChefSlot } from '@domain/chef/chef-slot';

describe('chef catalogue', () => {
  it('has a catalogue list for every slot', () => {
    expect(Object.keys(chefCatalogue).sort()).toEqual(Object.values(ChefSlot).sort());
  });

  it('dresses the default chef in free items only', () => {
    for (const slot of Object.values(ChefSlot)) {
      const item = chefCatalogue[slot].find((entry) => entry.id === defaultChefLook[slot]);
      expect(item?.isFree).toBe(true);
    }
  });

  it('never repeats an id inside a slot', () => {
    for (const slot of Object.values(ChefSlot)) {
      const ids = chefCatalogue[slot].map((entry) => entry.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
});
