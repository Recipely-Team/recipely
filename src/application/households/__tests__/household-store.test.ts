import { fakeHouseholdRepository } from '@application/__fixtures__/fake-household-repository';
import { householdOfPeople } from '@domain/households/__fixtures__/household-of-people';
import { householdStoreOf } from '@application/__fixtures__/household-store-of';
import { householdOf } from '@application/households/household-of';
import { NetworkFailure, type Failure } from '@core/failure';
import type { Result } from '@core/result/result';
import { fail, ok } from '@core/result/result-helpers';
import type { HouseholdEntity } from '@domain/households/household-entity';

const two = householdOfPeople(['Cook', 'Ada']);
const offline = new NetworkFailure('offline');

const setup = (household: HouseholdEntity | null = two) => {
  const repo = fakeHouseholdRepository(household);
  const reread = { shopping: jest.fn(async () => true), plan: jest.fn(async () => true) };
  const store = householdStoreOf(repo, reread);
  return { repo, reread, store, names: () => householdOf(store.getState().state)?.members.map((person) => person.displayName) ?? null };
};

describe('householdStore', () => {
  it('says why a first read failed, and keeps a loaded household when a later one fails', async () => {
    const { repo, store, names } = setup();
    repo.get.mockResolvedValueOnce(fail(offline));
    await store.getState().load();
    expect(store.getState().state).toEqual({ status: 'error', failure: offline });
    await store.getState().load();
    repo.get.mockResolvedValueOnce(fail(offline));
    await store.getState().load();
    expect(names()).toEqual(['Cook', 'Ada']);
  });

  it('reads the list and the plan again after joining, leaving and removing, not after starting or a new code', async () => {
    const { reread, store } = setup();
    await store.getState().start();
    await store.getState().renewInvite();
    expect(reread.shopping).not.toHaveBeenCalled();
    await store.getState().join('k7mp-4qxr');
    await store.getState().removeMember('u2');
    await store.getState().leave();
    expect(reread.shopping).toHaveBeenCalledTimes(3);
    expect(reread.plan).toHaveBeenCalledTimes(3);
    expect(householdOf(store.getState().state)).toBeNull();
  });

  it('sends a typed code as its characters and answers a refusal without changing anything', async () => {
    const { repo, store } = setup(null);
    repo.join.mockResolvedValueOnce(fail(offline));
    expect(await store.getState().join(' k7mp-4qxr ')).toBe(offline);
    expect(repo.join).toHaveBeenCalledWith('K7MP4QXR');
    expect(store.getState().state.status).toBe('idle');
    await store.getState().previewInvite('k7mp 4qxr');
    expect(repo.previewInvite).toHaveBeenCalledWith('K7MP4QXR');
  });

  it('follows only a household of two or more', async () => {
    const { repo, store } = setup(householdOfPeople(['Cook']));
    await store.getState().follow('shopping');
    await store.getState().load();
    await store.getState().follow('shopping');
    expect(repo.pulse).not.toHaveBeenCalled();
  });

  it('reads the list again only when its pulse moved', async () => {
    const { repo, reread, store } = setup();
    await store.getState().load();
    await store.getState().follow('shopping');
    await store.getState().follow('shopping');
    expect(reread.shopping).toHaveBeenCalledTimes(1);
    repo.pulse.mockResolvedValueOnce(ok({ shopping: 's2', plan: 'p1' }));
    await store.getState().follow('shopping');
    expect(reread.shopping).toHaveBeenCalledTimes(2);
    expect(reread.plan).not.toHaveBeenCalled();
  });

  it('tries a change again on the next beat when the list could not be read', async () => {
    const { reread, store } = setup();
    await store.getState().load();
    reread.shopping.mockResolvedValueOnce(false);
    await store.getState().follow('shopping');
    await store.getState().follow('shopping');
    expect(reread.shopping).toHaveBeenCalledTimes(2);
  });

  // Taken out of a household while ticking a line: the others' lines stayed on screen until the list was left.
  it('keeps trying after being taken out, until the old lines are gone', async () => {
    const { repo, reread, store } = setup();
    await store.getState().load();
    repo.get.mockResolvedValue(ok(null));
    reread.shopping.mockResolvedValueOnce(false);
    await store.getState().follow('shopping');
    expect(householdOf(store.getState().state)).not.toBeNull();
    await store.getState().follow('shopping');
    expect(reread.shopping).toHaveBeenCalledTimes(2);
    expect(householdOf(store.getState().state)).toBeNull();
  });

  it('sends no second beat while one is on its way, and survives a failed one', async () => {
    const { repo, reread, store } = setup();
    await store.getState().load();
    repo.pulse.mockResolvedValueOnce(fail(offline));
    await Promise.all([store.getState().follow('plan'), store.getState().follow('plan')]);
    expect(repo.pulse).toHaveBeenCalledTimes(1);
    await store.getState().follow('plan');
    expect(reread.plan).toHaveBeenCalledTimes(1);
  });

  it('writes nothing back after sign-out', async () => {
    const { repo, reread, store } = setup();
    let answer: (result: Result<HouseholdEntity | null, Failure>) => void = () => undefined;
    const late = () => new Promise<Result<HouseholdEntity | null, Failure>>((resolve) => (answer = resolve));
    repo.get.mockImplementationOnce(late);
    const loading = store.getState().load();
    store.getState().clear();
    answer(ok(two));
    await loading;
    repo.join.mockImplementationOnce(late);
    const joining = store.getState().join('K7MP4QXR');
    store.getState().clear();
    answer(ok(two));
    expect(await joining).toBeNull();
    await store.getState().load();
    reread.shopping.mockImplementationOnce(async () => {
      store.getState().clear();
      return true;
    });
    await store.getState().follow('shopping');
    expect(store.getState().state.status).toBe('idle');
  });
});
