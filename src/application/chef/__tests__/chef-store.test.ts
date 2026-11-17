import { fail, ok } from '@core/result/result-helpers';
import { ForbiddenFailure } from '@core/failure';
import type { ChefLookRepositoryInterface } from '@domain/chef/chef-look-repository-interface';
import { defaultChefLook } from '@domain/chef/default-chef-look';
import { toChefLook } from '@domain/chef/to-chef-look';
import { configureChefStore } from '@application/chef/chef-store';
import { LoadChefLookUseCase } from '@application/chef/load-chef-look-use-case';
import { SaveChefLookUseCase } from '@application/chef/save-chef-look-use-case';

const BERET = { ...defaultChefLook, hat: 'bandana' as const };

function store(repo: Partial<ChefLookRepositoryInterface>) {
  const full: ChefLookRepositoryInterface = {
    load: async () => ok({ look: defaultChefLook, isPremium: false }),
    save: async (look) => ok({ look, isPremium: false }),
    ...repo,
  };
  return configureChefStore({ load: new LoadChefLookUseCase(full), save: new SaveChefLookUseCase(full) });
}

describe('chef store', () => {
  it('starts as the default chef and loads the saved one', async () => {
    const s = store({ load: async () => ok({ look: BERET, isPremium: true }) });
    expect(s.getState().look).toEqual(defaultChefLook);
    await s.getState().refresh();
    expect(s.getState()).toMatchObject({ look: BERET, isPremium: true, hasLoaded: true });
  });

  it('wears a new look at once and keeps it once saved', async () => {
    const s = store({});
    const saving = s.getState().save(BERET);
    expect(s.getState().look).toEqual(BERET);
    await saving;
    expect(s.getState().look).toEqual(BERET);
  });

  it('puts the previous look back when the save is refused', async () => {
    const s = store({ save: async () => fail(new ForbiddenFailure()) });
    const result = await s.getState().save({ ...defaultChefLook, hat: 'crown' });
    expect(result.ok).toBe(false);
    expect(s.getState().look).toEqual(defaultChefLook);
  });

  it('forgets the look with the session', async () => {
    const s = store({ load: async () => ok({ look: BERET, isPremium: true }) });
    await s.getState().refresh();
    s.getState().clear();
    expect(s.getState()).toMatchObject({ look: defaultChefLook, isPremium: false, hasLoaded: false });
  });
});

describe('toChefLook', () => {
  it('keeps known ids and falls back per slot for unknown ones', () => {
    expect(toChefLook({ aura: 'mint', hat: 'sombrero', top: 'polo', apron: 'none', accessory: 'laser' })).toEqual({
      aura: 'mint',
      hat: defaultChefLook.hat,
      top: 'polo',
      apron: 'none',
      accessory: defaultChefLook.accessory,
    });
  });
});
