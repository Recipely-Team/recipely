import { act } from 'react-test-renderer';
import { NetworkFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import type { InstagramRepositoryInterface } from '@domain/instagram/instagram-repository-interface';
import type { InstagramMedia } from '@domain/instagram/instagram-media';
import { configureAutomationsStore } from '@application/instagram/automations-store';
import { ListDmRulesUseCase } from '@application/instagram/rules/list-dm-rules-use-case';
import { GetDmRuleUseCase } from '@application/instagram/rules/get-dm-rule-use-case';
import { SaveDmRuleUseCase } from '@application/instagram/rules/save-dm-rule-use-case';
import { SetDmRuleEnabledUseCase } from '@application/instagram/rules/set-dm-rule-enabled-use-case';
import { DeleteDmRuleUseCase } from '@application/instagram/rules/delete-dm-rule-use-case';
import { ListInstagramMediaUseCase } from '@application/instagram/rules/list-instagram-media-use-case';
import { ListDmSendsUseCase } from '@application/instagram/activity/list-dm-sends-use-case';
import { SearchRecipeGroupUseCase } from '@application/diary/foods/search/search-recipe-group-use-case';
import { fakeFoodCatalogRepository, pageOf } from '@application/diary/foods/__fixtures__/food-fixtures';
import { dmRuleOf, fakeInstagramRepository } from '@application/instagram/__fixtures__/instagram-fixtures';
import type { ApplicationStores } from '@application/di/application-stores';
import { renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { inLayout } from '@presentation/base/test-support/in-layout';
import { PostStep } from '@presentation/app/automations/edit/body/post-step';
import { t } from '@presentation/i18n';
import { AutomationMetrics } from '@presentation/base/widgets/instagram/automation-metrics';

const post = (id: string, over: Partial<InstagramMedia> = {}): InstagramMedia => ({
  id, mediaType: 'IMAGE', thumbnailUrl: null, caption: null, permalink: null, ...over,
});

const scrollable = { ref: () => undefined, onScroll: () => undefined, scrollEventThrottle: 16 };

const setup = async (media: Awaited<ReturnType<InstagramRepositoryInterface['listMedia']>>, opts: { selected?: string | null; wide?: boolean; watchedMediaId?: string } = {}) => {
  const repo = fakeInstagramRepository();
  repo.listMedia.mockResolvedValue(media);
  if (opts.watchedMediaId !== undefined) repo.listRules.mockResolvedValue(ok(pageOf([dmRuleOf({ mediaId: opts.watchedMediaId })])));
  const automationsStore = configureAutomationsStore({
    listRules: new ListDmRulesUseCase(repo),
    getRule: new GetDmRuleUseCase(repo),
    saveRule: new SaveDmRuleUseCase(repo),
    setEnabled: new SetDmRuleEnabledUseCase(repo),
    deleteRule: new DeleteDmRuleUseCase(repo),
    listMedia: new ListInstagramMediaUseCase(repo),
    listSends: new ListDmSendsUseCase(repo),
    searchMyRecipes: new SearchRecipeGroupUseCase(fakeFoodCatalogRepository()),
  });
  await automationsStore.getState().loadRules();
  const onSelect = jest.fn();
  const screen = <PostStep scrollable={scrollable} handle="@mert" selected={opts.selected ?? null} onSelect={onSelect} />;
  const view = renderComponent(opts.wide === true ? inLayout(screen) : screen, { automationsStore } as unknown as Partial<ApplicationStores>);
  await act(async () => undefined);
  return { view, onSelect, repo };
};

const tiles = (view: Awaited<ReturnType<typeof setup>>['view']) =>
  view.root.findAll((n) => n.props['accessibilityRole'] === 'radio' && typeof n.props['onPress'] === 'function', { deep: false });

describe('PostStep states', () => {
  it('says the account has no posts yet when the list comes back empty', async () => {
    const { view } = await setup(ok(pageOf([])));

    expect(textContent(view.root)).toContain(t().instagram.noPosts);
  });

  it('says the posts could not be loaded when the request failed', async () => {
    const { view } = await setup(fail(new NetworkFailure('offline')));

    expect(textContent(view.root)).toContain(t().instagram.loadFailed);
  });

  it('marks only the chosen post as checked and passes its id on tap', async () => {
    const { view, onSelect } = await setup(ok(pageOf([post('a'), post('b')])), { selected: 'b' });

    const [first, second] = tiles(view);
    expect((first?.props['accessibilityState'] as { checked: boolean }).checked).toBe(false);
    expect((second?.props['accessibilityState'] as { checked: boolean }).checked).toBe(true);
    act(() => (first?.props['onPress'] as () => void)());
    expect(onSelect).toHaveBeenCalledWith('a');
  });

  it('labels a tile by its caption, and a captionless Reel or post by its kind', async () => {
    const { view } = await setup(ok(pageOf([post('a', { caption: 'Menemen tarifi' }), post('b', { mediaType: 'VIDEO' }), post('c')])));

    expect(tiles(view).map((n) => n.props['accessibilityLabel'])).toEqual(['Menemen tarifi', t().instagram.reel, t().instagram.stepPost]);
  });

  it('draws a video glyph for a coverless Reel and an albums glyph for a carousel', async () => {
    const { view } = await setup(ok(pageOf([post('a', { mediaType: 'VIDEO' }), post('b', { mediaType: 'CAROUSEL_ALBUM' })])));

    const names = view.root.findAll((n) => typeof n.props['name'] === 'string').map((n) => n.props['name']);
    expect(names).toEqual(expect.arrayContaining(['videocam-outline', 'albums-outline']));
  });

  it('tags a post another automation already watches, but not the one being edited', async () => {
    const watched = await setup(ok(pageOf([post('m1')])), { watchedMediaId: 'm1' });
    expect(textContent(watched.view.root)).toContain(t().instagram.hasRule);

    const editing = await setup(ok(pageOf([post('m1')])), { watchedMediaId: 'm1', selected: 'm1' });
    expect(textContent(editing.view.root)).not.toContain(t().instagram.hasRule);
  });

  it('lays posts out in more columns once the window is expanded', async () => {
    const phone = await setup(ok(pageOf([post('a')])));
    const wide = await setup(ok(pageOf([post('a')])), { wide: true });
    const columnsOf = (view: typeof phone.view): unknown => view.root.find((n) => n.props['numColumns'] !== undefined).props['numColumns'];

    expect(columnsOf(phone.view)).toBe(AutomationMetrics.gridColumns);
    expect(columnsOf(wide.view)).toBe(AutomationMetrics.gridColumnsWeb);
  });
});
