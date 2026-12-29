import { NetworkFailure, NotFoundFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import type { Result } from '@core/result/result';
import { StoreStatus } from '@application/store/store-status';
import type { DmRuleEntity } from '@domain/instagram/dm/dm-rule-entity';
import { CreatorTagOutcome } from '@domain/instagram/connect/creator-tag-outcome';
import { DmRuleDraft } from '@domain/instagram/dm/dm-rule-draft';
import { DmKeywords } from '@domain/instagram/dm/dm-keywords';
import { configureInstagramStore } from '@application/instagram/instagram-store';
import { configureAutomationsStore } from '@application/instagram/automations-store';
import { GetInstagramConnectionUseCase } from '@application/instagram/connect/get-instagram-connection-use-case';
import { StartInstagramLoginUseCase } from '@application/instagram/connect/start-instagram-login-use-case';
import { FinalizeInstagramLinkUseCase } from '@application/instagram/connect/finalize-instagram-link-use-case';
import { DisconnectInstagramUseCase } from '@application/instagram/connect/disconnect-instagram-use-case';
import { ListDmRulesUseCase } from '@application/instagram/rules/list-dm-rules-use-case';
import { GetDmRuleUseCase } from '@application/instagram/rules/get-dm-rule-use-case';
import { SaveDmRuleUseCase } from '@application/instagram/rules/save-dm-rule-use-case';
import { SetDmRuleEnabledUseCase } from '@application/instagram/rules/set-dm-rule-enabled-use-case';
import { DeleteDmRuleUseCase } from '@application/instagram/rules/delete-dm-rule-use-case';
import { ListInstagramMediaUseCase } from '@application/instagram/rules/list-instagram-media-use-case';
import { ListDmSendsUseCase } from '@application/instagram/activity/list-dm-sends-use-case';
import { SearchRecipeGroupUseCase } from '@application/diary/foods/search/search-recipe-group-use-case';
import { fakeFoodCatalogRepository, hitOf, pageOf } from '@application/diary/foods/__fixtures__/food-fixtures';
import { connectionOf, dmRuleOf, fakeInstagramRepository } from '@application/instagram/__fixtures__/instagram-fixtures';

const deferred = <T>() => {
  let settle: (value: T) => void = () => undefined;
  const promise = new Promise<T>((resolve) => { settle = resolve; });
  return { promise, settle };
};

const connectionStore = () => {
  const repo = fakeInstagramRepository();
  const store = configureInstagramStore({
    getConnection: new GetInstagramConnectionUseCase(repo, () => Promise.resolve(true)),
    startLogin: new StartInstagramLoginUseCase(repo),
    finalize: new FinalizeInstagramLinkUseCase(repo),
    disconnect: new DisconnectInstagramUseCase(repo),
  });
  return { repo, store };
};

const automations = () => {
  const repo = fakeInstagramRepository();
  const foods = fakeFoodCatalogRepository();
  const store = configureAutomationsStore({
    listRules: new ListDmRulesUseCase(repo),
    getRule: new GetDmRuleUseCase(repo),
    saveRule: new SaveDmRuleUseCase(repo),
    setEnabled: new SetDmRuleEnabledUseCase(repo),
    deleteRule: new DeleteDmRuleUseCase(repo),
    listMedia: new ListInstagramMediaUseCase(repo),
    listSends: new ListDmSendsUseCase(repo),
    searchMyRecipes: new SearchRecipeGroupUseCase(foods),
  });
  return { repo, foods, store };
};

describe('instagramStore: the link', () => {
  it('shows Loading on the first read and the connection when it answers', async () => {
    const { repo, store } = connectionStore();
    const slow = deferred<Result<ReturnType<typeof connectionOf>, NetworkFailure>>();
    repo.getConnection.mockReturnValueOnce(slow.promise);

    const reading = store.getState().load();
    expect(store.getState().connection.status).toBe(StoreStatus.Loading);
    slow.settle(ok(connectionOf()));
    await reading;

    expect(store.getState().connection.status).toBe(StoreStatus.Loaded);
  });

  it('shows the error when the first read fails', async () => {
    const { repo, store } = connectionStore();
    repo.getConnection.mockResolvedValue(fail(new NetworkFailure('offline')));

    await store.getState().load();

    expect(store.getState().connection.status).toBe(StoreStatus.Error);
  });

  it('keeps a loaded link on screen when a later read fails', async () => {
    const { repo, store } = connectionStore();
    await store.getState().load();
    repo.getConnection.mockResolvedValue(fail(new NetworkFailure('offline')));

    await store.getState().load();

    expect(store.getState().connection.status).toBe(StoreStatus.Loaded);
  });

  it('hands the login address from the repository to the caller', async () => {
    const { repo, store } = connectionStore();

    const result = await store.getState().startLogin('/settings');

    expect(repo.startLogin).toHaveBeenCalledWith('/settings');
    expect(result.ok && result.value).toContain('instagram.com');
  });

  it('returns a refused finalize and leaves the link alone', async () => {
    const { repo, store } = connectionStore();
    repo.finalize.mockResolvedValue(fail(new NetworkFailure('offline')));

    const result = await store.getState().finalize('code');

    expect(result.ok).toBe(false);
    expect(store.getState().connection.status).toBe(StoreStatus.Idle);
  });

  it('does not show a finalize that answers after sign-out', async () => {
    const { repo, store } = connectionStore();
    const slow = deferred<ReturnType<typeof ok>>();
    repo.finalize.mockReturnValueOnce(slow.promise as never);

    const pending = store.getState().finalize('code');
    store.getState().clear();
    slow.settle(ok({ connection: connectionOf(), creatorTag: CreatorTagOutcome.Approved }));
    await pending;

    expect(store.getState().connection.status).toBe(StoreStatus.Idle);
  });

  it('does not reload after a disconnect the server refused', async () => {
    const { repo, store } = connectionStore();
    repo.disconnect.mockResolvedValue(fail(new NetworkFailure('offline')));

    const result = await store.getState().disconnect();

    expect(result.ok).toBe(false);
    expect(repo.getConnection).not.toHaveBeenCalled();
  });
});

describe('automationsStore: rules', () => {
  it('flips a switch in the opened rule too, and keeps the server answer', async () => {
    const { repo, store } = automations();
    repo.listRules.mockResolvedValue(ok(pageOf([dmRuleOf({ enabled: true })])));
    await store.getState().loadRules();
    repo.getRule.mockResolvedValue(ok(dmRuleOf({ id: 'r1' })));
    await store.getState().openRule('r1');
    repo.updateRule.mockResolvedValue(ok(dmRuleOf({ enabled: false })));

    const result = await store.getState().setEnabled(dmRuleOf({ enabled: true }), false);

    const opened = store.getState().opened;
    expect(result.ok).toBe(true);
    expect(opened.status === StoreStatus.Loaded && opened.rule.enabled).toBe(false);
  });

  it('leaves the opened rule alone when another rule is flipped', async () => {
    const { repo, store } = automations();
    repo.listRules.mockResolvedValue(ok(pageOf([dmRuleOf({ id: 'r1' }), dmRuleOf({ id: 'r2' })])));
    await store.getState().loadRules();
    repo.getRule.mockResolvedValue(ok(dmRuleOf({ id: 'r1' })));
    await store.getState().openRule('r1');
    repo.updateRule.mockResolvedValue(ok(dmRuleOf({ id: 'r2', enabled: false })));

    await store.getState().setEnabled(dmRuleOf({ id: 'r2' }), false);

    const opened = store.getState().opened;
    expect(opened.status === StoreStatus.Loaded && opened.rule.id).toBe('r1');
  });

  it('flips a rule that is not in a loaded list without touching the list', async () => {
    const { repo, store } = automations();
    repo.updateRule.mockResolvedValue(ok(dmRuleOf({ enabled: false })));

    await store.getState().setEnabled(dmRuleOf(), false);

    expect(store.getState().rules.status).toBe(StoreStatus.Idle);
  });

  it('pages the post picker and the recipe picker on scroll', async () => {
    const { repo, foods, store } = automations();
    repo.listMedia.mockResolvedValue(ok(pageOf([], 1, 30, 9)));
    foods.searchRecipes.mockResolvedValue(ok(pageOf([hitOf('a')], 1, 30, 6)));
    await store.getState().loadMedia();
    await store.getState().loadMoreMedia();
    await store.getState().searchRecipes('menemen');
    await store.getState().loadMoreRecipes();

    expect(repo.listMedia).toHaveBeenCalledTimes(2);
    expect(foods.searchRecipes).toHaveBeenCalledTimes(2);
  });
});

describe('automationsStore: opening a rule', () => {
  it('shows the listed rule at once, then the fresh one from the server', async () => {
    const { repo, store } = automations();
    repo.listRules.mockResolvedValue(ok(pageOf([dmRuleOf({ dmText: 'old {link}' })])));
    await store.getState().loadRules();
    const slow = deferred<Result<DmRuleEntity, NotFoundFailure>>();
    repo.getRule.mockReturnValueOnce(slow.promise);

    const opening = store.getState().openRule('r1');
    const before = store.getState().opened;
    slow.settle(ok(dmRuleOf({ dmText: 'new {link}' })));
    await opening;
    const after = store.getState().opened;

    expect(before.status === StoreStatus.Loaded && before.rule.dmText).toBe('old {link}');
    expect(after.status === StoreStatus.Loaded && after.rule.dmText).toBe('new {link}');
  });

  it('shows Loading for a rule that is not listed', async () => {
    const { repo, store } = automations();
    const slow = deferred<Result<DmRuleEntity, NotFoundFailure>>();
    repo.getRule.mockReturnValueOnce(slow.promise);

    const opening = store.getState().openRule('r9');

    expect(store.getState().opened).toEqual({ status: StoreStatus.Loading, id: 'r9' });
    slow.settle(ok(dmRuleOf({ id: 'r9' })));
    await opening;
  });

  it('shows the error when an unlisted rule cannot be read', async () => {
    const { repo, store } = automations();
    repo.getRule.mockResolvedValue(fail(new NotFoundFailure('gone')));

    await store.getState().openRule('r9');

    expect(store.getState().opened.status).toBe(StoreStatus.Error);
  });

  it('keeps a listed rule on screen when its refresh fails', async () => {
    const { repo, store } = automations();
    repo.listRules.mockResolvedValue(ok(pageOf([dmRuleOf()])));
    await store.getState().loadRules();
    repo.getRule.mockResolvedValue(fail(new NetworkFailure('offline')));

    await store.getState().openRule('r1');

    expect(store.getState().opened.status).toBe(StoreStatus.Loaded);
  });
});

describe('automationsStore: saving, deleting, clearing', () => {
  const draft = () => {
    const made = DmRuleDraft.validate({ mediaId: 'm1', keywords: DmKeywords.of(['tarif']), recipeId: 'rec1', dmText: 'Hi {link}', publicReplyText: null });
    if (!made.ok) throw new Error('invalid draft');
    return made.value;
  };

  it('shows the saved rule as opened and re-reads the list', async () => {
    const { repo, store } = automations();
    repo.updateRule.mockResolvedValue(ok(dmRuleOf({ id: 'r1' })));

    const result = await store.getState().saveRule(draft(), 'r1');

    expect(result.ok).toBe(true);
    expect(store.getState().opened.status).toBe(StoreStatus.Loaded);
    expect(repo.listRules).toHaveBeenCalled();
  });

  it('answers a refused save without opening or re-reading anything', async () => {
    const { repo, store } = automations();
    repo.updateRule.mockResolvedValue(fail(new NetworkFailure('offline')));

    const result = await store.getState().saveRule(draft(), 'r1');

    expect(result.ok).toBe(false);
    expect(store.getState().opened.status).toBe(StoreStatus.Idle);
    expect(repo.listRules).not.toHaveBeenCalled();
  });

  it('closes the opened rule when that rule is deleted, and keeps another one open', async () => {
    const { repo, store } = automations();
    repo.getRule.mockResolvedValue(ok(dmRuleOf({ id: 'r1' })));
    await store.getState().openRule('r1');

    await store.getState().deleteRule('r2');
    expect(store.getState().opened.status).toBe(StoreStatus.Loaded);

    await store.getState().deleteRule('r1');
    expect(store.getState().opened.status).toBe(StoreStatus.Idle);
  });

  it('keeps the list and the opened rule when the delete is refused', async () => {
    const { repo, store } = automations();
    repo.listRules.mockResolvedValue(ok(pageOf([dmRuleOf()])));
    await store.getState().loadRules();
    repo.deleteRule.mockResolvedValue(fail(new NetworkFailure('offline')));

    const result = await store.getState().deleteRule('r1');

    const rules = store.getState().rules;
    expect(result.ok).toBe(false);
    expect(rules.status === StoreStatus.Loaded && rules.items).toHaveLength(1);
  });

  it('forgets every list and the opened rule on sign-out', async () => {
    const { repo, store } = automations();
    repo.listRules.mockResolvedValue(ok(pageOf([dmRuleOf()])));
    await store.getState().loadRules();
    repo.getRule.mockResolvedValue(ok(dmRuleOf()));
    await store.getState().openRule('r1');

    store.getState().clear();

    expect(store.getState().rules.status).toBe(StoreStatus.Idle);
    expect(store.getState().opened.status).toBe(StoreStatus.Idle);
  });
});
