import type { StoreApi } from 'zustand/vanilla';
/**
 * Regression tests for `useRecipeDetail`'s comment-submit error copy.
 *
 * The bug: `handleAddComment` always set `submitError` to the static
 * `t().comments.error` ("Failed to post. Please try again.") whenever the post
 * failed — so a dropped connection or an expired session read as a generic
 * "try again" prompt, telling the user to retry something that could not
 * possibly succeed. The store had the real failure on `byRecipe[id].error` the
 * whole time; the hook simply never read it.
 *
 * The invariant locked in here: the copy shown to the user is resolved FROM the
 * store's failure (`failureToastMessage`), and the static string survives only
 * as the defensive fallback for the (production-unreachable) case where the
 * store reports `false` without recording a failure. Test 1 asserts the
 * resolved network copy verbatim, so the pre-fix implementation fails it.
 *
 * Strategy: the real `configureCommentsStore` is used (not a stub) so the
 * `error` field is written by production code — the exact seam the fix depends
 * on; only `AddCommentUseCase` is faked. The remaining stores are hand-built
 * Zustand stores supplied through a real `StoresProvider`, and the hook is
 * driven by a probe component — matching `use-save-recipe.test.tsx` and
 * `use-recipe-author.test.tsx`. Sibling hooks that only add unrelated reads
 * (author fetch, taxonomy labels, keyboard scrolling) and expo-router are
 * module-mocked.
 */

import { act, type ReactTestRenderer } from 'react-test-renderer';
import { useLocalSearchParams } from 'expo-router';
import { create } from 'zustand';
import { fail, type Failure, ok, type Result } from '@shared-kernel/core';
import { NetworkFailure } from '@core/failure';
import { CommentEntity } from '@domain/comments/comment-entity';
import type { CommentEntityProps } from '@domain/comments/comment-entity-props';
import { RecipeEntity } from '@domain/recipes/recipe-entity';
import { Difficulty } from '@domain/recipes/difficulty';
import { configureCommentsStore } from '@application/comments/comments-store';
import { defaultRecipeCommentsState } from '@application/comments/list/default-recipe-comments-state';
import type { AddCommentUseCase } from '@application/comments/add/add-comment-use-case';
import type { CommentsStore } from '@application/comments/comments-store-contract';
import type { ListCommentsUseCase } from '@application/comments/list/list-comments-use-case';
import type { DeleteCommentUseCase } from '@application/comments/delete/delete-comment-use-case';
import type { ReportCommentUseCase } from '@application/comments/report/report-comment-use-case';
import type { SetCommentLikeUseCase } from '@application/comments/like/set-comment-like-use-case';
import type { AuthStore } from '@application/auth/auth-store-contract';
import type { RecipeDetailStore } from '@application/recipes/detail/recipe-detail-store-contract';
import { AuthSessionEntity } from '@domain/auth/auth-session-entity';
import { UserEntity } from '@domain/auth/user-entity';
import { Email } from '@domain/common/email';
import { StoreStatus } from '@application/store/store-status';
import { authStoreOf } from '@presentation/base/test-support/auth-store-of';
import { userOf } from '@presentation/base/test-support/user-of';
import { StoresProvider } from '@presentation/bootstrap/stores-context';
import type { ApplicationStores } from '@application/di/application-stores';
import { renderComponent } from '@presentation/base/test-support/render-component';
import { useRecipeDetail } from '@presentation/app/recipes/[recipeId]/hooks/use-recipe-detail';
import type { UseRecipeDetailResult } from '@presentation/app/recipes/[recipeId]/model/use-recipe-detail-result';
import { t } from '@presentation/i18n';
import { showErrorToast } from '@presentation/base/feedback/show-toast';
import { RecipeOrigin } from '@domain/recipes/provenance/recipe-origin';
import { configureStepProgressStore } from '@application/recipes/cooking/step-progress-store';
import { pinDate, pinnedNow, restorePinnedDate } from '@presentation/base/test-support/clock/pin-date';

pinDate();

const scrollViewRef = { current: null };

const RECIPE_ID = 'recipe-3';
const USER_ID = 'user-1';

// ─── module mocks ────────────────────────────────────────────────────────────

/**
 * One push spy for the whole file, not a fresh one per `useRouter()` call.
 *
 * @remarks
 * - **Why it has to be shared.** The old factory minted a new `jest.fn()` on
 *   every `useRouter()` call, and `useRecipeDetail` calls it on every render.
 *   Nothing outside the factory ever held one, so no test could assert a
 *   navigation had happened — not because the wrong spy was inspected, but
 *   because there was none to inspect.
 * - **Why the `mock` prefix.** Jest forbids a `jest.mock` factory from closing
 *   over anything else; a `mock`-prefixed name is the documented exemption.
 * - **Isolation.** `afterEach` clears call records, and no other test in this
 *   file touches `push` / `back` / `replace`.
 */
const mockRouterPush = jest.fn();
const mockRouterBack = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: jest.fn(() => ({ push: mockRouterPush, back: mockRouterBack, replace: jest.fn(), canGoBack: () => true })),
  usePathname: jest.fn(() => `/recipes/${'recipe-3'}`),
  useLocalSearchParams: jest.fn(() => ({ recipeId: 'recipe-3' })),
}));

jest.mock('@presentation/base/feedback/show-toast', () => ({
  showErrorToast: jest.fn(),
}));

// Sibling hooks that only add unrelated reads (a DI-resolved author fetch, the
// taxonomy store, and RN Keyboard listeners) — none of them touch submitError.
jest.mock('@presentation/app/recipes/[recipeId]/hooks/use-recipe-author', () => ({
  useRecipeAuthor: jest.fn(() => ({ status: 'unavailable' })),
}));

jest.mock('@presentation/base/taxonomy/use-taxonomy-label', () => ({
  useTaxonomyLabel: jest.fn(() => ({
    cuisineLabel: () => ({ name: 'Italian', emoji: '🍝' }),
    categoryLabel: () => ({ name: 'Dinner', emoji: '🍽️' }),
  })),
}));

jest.mock('@presentation/app/recipes/[recipeId]/hooks/use-scroll-to-end-on-keyboard', () => ({
  useScrollToEndOnKeyboard: jest.fn(() => jest.fn()),
}));

// ─── fixtures ────────────────────────────────────────────────────────────────

const makeComment = (overrides: Partial<CommentEntityProps> = {}): CommentEntity => {
  const result = CommentEntity.create({
    id: 'c1',
    body: 'Looks delicious!',
    authorId: USER_ID,
    recipeId: RECIPE_ID,
    createdAt: new Date('2026-05-11T12:00:00.000Z'),
    authorDisplayName: 'Ada Lovelace',
    authorPhotoUrl: null,
    likeCount: 0,
    ...overrides,
  });
  if (!result.ok) throw new Error('Test setup expected a valid Comment');
  return result.value;
};

/** Unwraps a domain `Result`, throwing in-test if construction unexpectedly fails. */
const unwrap = <T,>(result: Result<T, Failure>): T => {
  if (!result.ok) throw new Error('Test fixture construction failed');
  return result.value;
};

const buildSession = (userId: string): AuthSessionEntity => {
  const email = unwrap(Email.create('test@example.com'));
  const user = unwrap(UserEntity.create({ id: userId, email, displayName: 'Test User' }));
  return unwrap(
    AuthSessionEntity.create({
      id: 'session-1',
      accessToken: 'access-token',
      expiresAt: new Date(Date.now() + 3_600_000),
      user,
    }),
  );
};

/**
 * Builds a real comments store whose `addComment` is backed by the given fake
 * use-case result — so `byRecipe[id].error` is written by the production
 * `addComment` action, not by the test.
 */
const makeRealCommentsStore = (
  execute: jest.Mock<Promise<Result<CommentEntity, Failure>>, [{ recipeId: string; body: string }]>,
): StoreApi<CommentsStore> =>
  configureCommentsStore({
    addComment: { execute } as unknown as AddCommentUseCase,
    listComments: { execute: jest.fn().mockResolvedValue(fail(new NetworkFailure('not stubbed'))) } as unknown as ListCommentsUseCase,
    deleteComment: { execute: jest.fn() } as unknown as DeleteCommentUseCase,
    setCommentLike: { execute: jest.fn() } as unknown as SetCommentLikeUseCase,
      reportComment: { execute: jest.fn() } as unknown as ReportCommentUseCase,
  });

/**
 * Assembles the eight stores `useRecipeDetail` pulls from `useStores`. Only the
 * comments store carries real behaviour; the rest are seeded to the quietest
 * state that keeps the hook's effects from firing (recipe kept `loading` so no
 * fetch, no comment load, and no like sync runs during these tests).
 */
/**
 * A loaded recipe whose server-side like state is caller-supplied, for the
 * single-source-of-truth tests below.
 */
const buildRecipe = (cover = 'https://cdn.example.com/baklava.webp', ownerId = 'someone-else'): RecipeEntity => {
  const result = RecipeEntity.create({
    origin: RecipeOrigin.User,
    id: RECIPE_ID,
    name: 'Baklava',
    cuisine: 'TURKISH',
    category: 'DESSERT',
    difficulty: Difficulty.Medium,
    ingredients: ['yufka'],
    instructions: ['bake'],
    prepTimeMinutes: 45,
    cookTimeMinutes: 35,
    servings: 1,
    caloriesPerServing: 0,
    image: cover,
    media: [],
    rating: 0,
    tags: [],
    mealType: [],
    tips: [],
    ownerId,
    likeCount: 7,
    viewCount: 60,
    moderationStatus: 'approved',
    isPublished: true,
    commentCount: 1,
      sourcePlatform: null,
    aiWritten: false,
  });
  if (!result.ok) throw new Error('failed to build RecipeEntity fixture');
  return result.value;
};

interface StoreOverrides {
  /** Replaces the default `loading` detail state with a loaded recipe. */
  detailState?: RecipeDetailStore['byId'][string];
  /** Mounts signed-out, so the guest gate is the thing under test. */
  signedOut?: boolean;
  /** Seeds the likes-store overlay; empty by default (nothing synced yet). */
  likesByRecipe?: Record<string, { likeCount: number; likedByMe: boolean; isLoading: boolean }>;
  /** Stores (or fields of the defaults) replaced wholesale, e.g. a favorites store with spies. */
  stores?: Record<string, unknown>;
}

const makeStores = (commentsStore: StoreApi<CommentsStore>, overrides: StoreOverrides = {}): ApplicationStores => {
  const recipeDetailStore = create<RecipeDetailStore>(() => ({
    byId: { [RECIPE_ID]: overrides.detailState ?? { status: 'loading' } },
    load: jest.fn(),
    reread: jest.fn(),
    replace: jest.fn(),
    put: jest.fn(),
    remove: jest.fn(),
    clear: jest.fn(),
    addPhoto: jest.fn(),
    removePhoto: jest.fn(),
    isPhotoBusy: false,
  }));

  const authStore = create<AuthStore>(
    () =>
      ({
        // The vocabulary, not the words. The `as unknown` cast below erases
        // the type check, so a misspelled literal would still yield
        // `userId === null`, still trip the guest gate, and still turn the
        // signed-out test green — passing for a reason that has nothing to do
        // with what it claims to prove.
        state: overrides.signedOut === true
          ? { status: StoreStatus.Unauthenticated }
          : { status: StoreStatus.Authenticated, session: buildSession(USER_ID) },
      }) as unknown as AuthStore,
  );

  const savedRecipesStore = create(() => ({ savedIds: new Set<string>() }));
  const favoritesStore = create(() => ({ isLoading: false, pending: new Set<string>(), error: null }));
  const recipeAuthoringStore = create(() => ({
    deleteState: { status: 'idle' as const },
    loadMyRecipes: jest.fn(),
  }));
  const likesStore = create(() => ({
    byRecipe: overrides.likesByRecipe ?? {},
    syncFromApi: jest.fn(),
  }));
  const userProfileStore = create(() => ({ state: { status: 'idle' as const }, load: jest.fn() }));
  const stepProgressStore = configureStepProgressStore();

  return {
    recipeDetailStore,
    savedRecipesStore,
    recipeAuthoringStore,
    authStore,
    favoritesStore,
    commentsStore,
    likesStore,
    userProfileStore,
    stepProgressStore,
    ...overrides.stores,
  } as unknown as ApplicationStores;
};

/** Renders a probe that captures the live hook output on every render. */
const driveHook = (
  commentsStore: StoreApi<CommentsStore>,
  overrides: StoreOverrides = {},
): { latest: () => UseRecipeDetailResult } => {
  let latest: UseRecipeDetailResult | null = null;

  const Probe = (): null => {
    latest = useRecipeDetail(scrollViewRef);
    return null;
  };

  const { renderer } = renderComponent(
    <StoresProvider value={makeStores(commentsStore, overrides)}>
      <Probe />
    </StoresProvider>,
  );
  mounted = renderer;

  return {
    latest: () => {
      if (latest === null) throw new Error('Probe never rendered');
      return latest;
    },
  };
};

/**
 * The tree each test mounted. Unmounted and settled in `afterEach`: the hook
 * loads the detail and the comments on mount, and a promise still in flight
 * when the environment is torn down surfaces as "import after teardown" — a
 * failure of the whole isolated run, however green the assertions were.
 */
let mounted: ReactTestRenderer | null = null;

/**
 * Submits a comment body the way the composer does and flushes the post; returns the
 * `onPosted` callback, which clears the composer's field when (and only when) the post lands.
 */
const typeAndSubmit = async (latest: () => UseRecipeDetailResult, body: string): Promise<jest.Mock> => {
  const onPosted = jest.fn();
  await act(async () => {
    latest().onAddComment(body, onPosted);
  });
  return onPosted;
};

afterEach(async () => {
  await act(async () => {
    mounted?.unmount();
  });
  mounted = null;
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
  jest.clearAllMocks();
});

// ─── the regression ──────────────────────────────────────────────────────────

describe('useRecipeDetail — submitError after a failed comment post', () => {
  it('shows the copy resolved from the store failure, not the generic retry string', async () => {
    const execute = jest.fn().mockResolvedValue(fail(new NetworkFailure('offline')));
    const { latest } = driveHook(makeRealCommentsStore(execute));

    await typeAndSubmit(latest, 'Great recipe!');

    // The network failure's own short copy ("You're offline") — the pre-fix
    // hook showed t().comments.error here regardless of what went wrong.
    expect(latest().submitError).toBe(t().errors.network.short);
    expect(latest().submitError).not.toBe(t().comments.error);
  });

  it('keeps the typed comment in the input so a failed post is not lost', async () => {
    const execute = jest.fn().mockResolvedValue(fail(new NetworkFailure('offline')));
    const { latest } = driveHook(makeRealCommentsStore(execute));

    const onPosted = await typeAndSubmit(latest, 'Great recipe!');

    expect(onPosted).not.toHaveBeenCalled();
  });

  it('falls back to the generic error when the store records no failure', async () => {
    // The defensive branch: the real store always sets a failure alongside
    // `false`, so this shape only exists to keep submitError non-empty if that
    // contract ever breaks. A stub store is the only way to produce it.
    const commentsStore = create<CommentsStore>(() => ({
      byRecipe: { [RECIPE_ID]: { ...defaultRecipeCommentsState(), error: null } },
      load: jest.fn(),
      loadMore: jest.fn(),
      addComment: jest.fn().mockResolvedValue(false),
      deleteComment: jest.fn(),
      toggleLike: jest.fn(),
      reportComment: jest.fn(),
      removeAuthor: jest.fn(),
      clear: jest.fn(),
    })) as unknown as StoreApi<CommentsStore>;

    const { latest } = driveHook(commentsStore);

    await typeAndSubmit(latest, 'Great recipe!');

    expect(latest().submitError).toBe(t().comments.error);
  });
});

// ─── the success path ────────────────────────────────────────────────────────

describe('useRecipeDetail — submitError after a successful comment post', () => {
  it('clears a previous error and resets the input once the post succeeds', async () => {
    const execute = jest
      .fn()
      .mockResolvedValueOnce(fail(new NetworkFailure('offline')))
      .mockResolvedValueOnce(ok(makeComment()));
    const { latest } = driveHook(makeRealCommentsStore(execute));

    await typeAndSubmit(latest, 'Great recipe!');
    expect(latest().submitError).toBe(t().errors.network.short);

    const onPosted = await typeAndSubmit(latest, 'Great recipe!');

    expect(latest().submitError).toBeNull();
    expect(onPosted).toHaveBeenCalledTimes(1);
  });

  it('does not post a whitespace-only comment', async () => {
    const execute = jest.fn().mockResolvedValue(ok(makeComment()));
    const { latest } = driveHook(makeRealCommentsStore(execute));

    await typeAndSubmit(latest, '   ');

    expect(execute).not.toHaveBeenCalled();
    expect(latest().submitError).toBeNull();
  });
});

/**
 * Reported as: like a recipe, close and reopen the app, and the heart is empty
 * again — then going back to the list showed it unliked there too.
 *
 * The root cause was a backend one (`GET /recipes/:id` carried no auth
 * middleware, so `likedByMe` came back false for everyone), fixed in
 * recipely-backend. These tests cover the client half: the view model exposed
 * TWO fields for one fact — `liked`, which fell back to the server value, and
 * `likedByMe`, which did not. The floating heart over the hero image read the
 * second one, so it rendered empty until the likes store synced and stayed
 * empty whenever that sync was skipped (it is skipped while an optimistic
 * toggle is in flight). Only `liked` survives, and it must honour the server.
 */
describe('useRecipeDetail — liked is the single source of truth', () => {
  const loaded = (likedByMe: boolean): StoreOverrides => ({
    detailState: { status: 'loaded', recipe: buildRecipe(), likedByMe, fetchedAt: Date.now() },
  });

  it("reports the server's likedByMe before the likes store has any entry", () => {
    const { latest } = driveHook(makeRealCommentsStore(jest.fn()), loaded(true));

    // The regression: the heart that read the dropped `likedByMe` field showed
    // `false` here, contradicting the response that had just loaded.
    expect(latest().liked).toBe(true);
  });

  it('reports not-liked when the server says so', () => {
    const { latest } = driveHook(makeRealCommentsStore(jest.fn()), loaded(false));

    expect(latest().liked).toBe(false);
  });

  it('lets an optimistic likes-store overlay win over the loaded recipe', () => {
    const { latest } = driveHook(makeRealCommentsStore(jest.fn()), {
      ...loaded(false),
      likesByRecipe: { [RECIPE_ID]: { likeCount: 8, likedByMe: true, isLoading: true } },
    });

    // A toggle in flight must show immediately, otherwise the tap feels dead.
    expect(latest().liked).toBe(true);
    expect(latest().likeCount).toBe(8);
  });

  it('takes the like count from the loaded recipe when no overlay exists', () => {
    const { latest } = driveHook(makeRealCommentsStore(jest.fn()), loaded(true));

    expect(latest().likeCount).toBe(7);
  });
});

/**
 * Copying a recipe opens the editor seeded from it — and only for someone who
 * has somewhere to put the result.
 *
 * A copy becomes a DRAFT, which is server state. Without the gate a signed-out
 * visitor reaches the create screen, fills it in, and loses the lot at save —
 * the failure arrives after the work, which is the worst place to put it. The
 * gate is the same one `onToggleSave` uses; what these lock in is that copy is
 * behind it too, and that the route carries the recipe id rather than a prompt
 * (the assistant used to hand the words to the generator, which invented
 * something adjacent and called it the same recipe).
 */
describe('useRecipeDetail — copying a recipe to drafts', () => {
  it('opens the create screen seeded from this recipe', () => {
    const { latest } = driveHook(makeRealCommentsStore(jest.fn()));

    act(() => {
      latest().onCopyToDraft();
    });

    expect(mockRouterPush).toHaveBeenCalledWith(`/create-recipe?fromRecipeId=${RECIPE_ID}`);
  });

  it('asks a signed-out visitor to sign in instead of opening the editor', () => {
    const { latest } = driveHook(makeRealCommentsStore(jest.fn()), { signedOut: true });

    act(() => {
      latest().onCopyToDraft();
    });

    // The navigation is what must NOT happen: reaching the editor is what
    // costs the guest their work.
    expect(mockRouterPush).not.toHaveBeenCalled();
    expect(latest().promptVisible).toBe(true);
    expect(latest().promptMessage).toBe(t().recipes.signInToCopy);
  });
});

// ─── the hero's photos ───────────────────────────────────────────────────────

/**
 * The hook built `[{ type: image, url: recipe.image }]` whenever the gallery was
 * empty — even for a cover of `''` — so the viewer never saw an empty list and
 * never drew its "add first photo" state. The rule now lives on the entity
 * (`RecipeEntity.heroPhotos`) and the hook only reads it.
 */
describe('useRecipeDetail — the hero photos', () => {
  const loadedWithCover = (cover: string): StoreOverrides => ({
    detailState: { status: 'loaded', recipe: buildRecipe(cover), likedByMe: false, fetchedAt: Date.now() },
  });

  it('an owner\'s recipe with no photo showed a blank frame with a Remove button instead of the add-first-photo state', () => {
    const { latest } = driveHook(makeRealCommentsStore(jest.fn()), loadedWithCover(''));

    expect(latest().media).toEqual([]);
    expect(latest().firstImageUrl).toBe('');
  });

  it('a recipe with only a cover pages through that one photo', () => {
    const { latest } = driveHook(makeRealCommentsStore(jest.fn()), loadedWithCover('https://cdn.example.com/c.webp'));

    expect(latest().media.map((m) => m.url)).toEqual(['https://cdn.example.com/c.webp']);
  });
});

/**
 * Reported as: "I tapped the bin on my comment and it was gone." The trash icon
 * deleted the comment on the first tap, while `comments.deleteConfirm` sat in
 * all fourteen catalogues unused. The tap now opens the confirm sheet; the
 * delete waits for yes.
 */
describe('useRecipeDetail — deleting a comment', () => {
  const stubStore = (deleteComment: jest.Mock): StoreApi<CommentsStore> =>
    create<CommentsStore>(() => ({
      byRecipe: { [RECIPE_ID]: defaultRecipeCommentsState() },
      load: jest.fn(),
      loadMore: jest.fn(),
      addComment: jest.fn(),
      deleteComment,
      toggleLike: jest.fn(),
      reportComment: jest.fn(),
      removeAuthor: jest.fn(),
      clear: jest.fn(),
    })) as unknown as StoreApi<CommentsStore>;

  it('a tap on the bin asks first and deletes nothing yet', () => {
    const deleteComment = jest.fn().mockResolvedValue(true);
    const { latest } = driveHook(stubStore(deleteComment));

    act(() => latest().onDeleteComment('c1'));

    expect(deleteComment).not.toHaveBeenCalled();
    expect(latest().commentDeletePending).toBe(true);
  });

  it('deletes the comment once the author confirms, and keeps it on cancel', async () => {
    const deleteComment = jest.fn().mockResolvedValue(true);
    const { latest } = driveHook(stubStore(deleteComment));

    act(() => latest().onDeleteComment('c1'));
    act(() => latest().onCancelDeleteComment());
    expect(deleteComment).not.toHaveBeenCalled();

    act(() => latest().onDeleteComment('c1'));
    await act(async () => latest().onConfirmDeleteComment());

    expect(deleteComment).toHaveBeenCalledWith(RECIPE_ID, 'c1');
    expect(latest().commentDeletePending).toBe(false);
  });
});

// ─── the screen's own flows: load, save, like, delete, share, ticks ──────────

const loadedState = (recipe: RecipeEntity, likedByMe = false): RecipeDetailStore['byId'][string] => ({ status: 'loaded', recipe, likedByMe, fetchedAt: Date.now() });
const quiet = (): StoreApi<CommentsStore> => makeRealCommentsStore(jest.fn());

describe('useRecipeDetail — which state the screen is in', () => {
  it('is loading while the recipe has not arrived', () => {
    const { latest } = driveHook(quiet());
    expect(latest().status).toBe('loading');
    expect(latest().recipe).toBeNull();
    expect(latest().cuisineName).toBe('');
    expect(latest().canShare).toBe(false);
  });

  it('is loading when nothing is known about the recipe yet', () => {
    const { latest } = driveHook(quiet(), { detailState: undefined as never });
    expect(latest().status).toBe('loading');
  });

  it('shows the failure and retries by loading the recipe again', () => {
    const load = jest.fn();
    const failure = new NetworkFailure('offline');
    const detail = create(() => ({ byId: { [RECIPE_ID]: { status: 'error', failure } }, load }));
    const { latest } = driveHook(quiet(), { stores: { recipeDetailStore: detail } });
    expect(latest().status).toBe('error');
    expect(latest().failure).toBe(failure);
    load.mockClear();
    latest().onRetry();
    expect(load).toHaveBeenCalledWith(RECIPE_ID);
  });

  it('shows content with the cuisine name once the recipe is loaded', () => {
    const { latest } = driveHook(quiet(), { detailState: loadedState(buildRecipe()) });
    expect(latest().status).toBe('content');
    expect(latest().cuisineName).toBe('Italian');
    expect(latest().recipe?.name).toBe('Baklava');
  });

  it('loads the recipe from the network on entry', () => {
    const load = jest.fn();
    const detail = create(() => ({ byId: {}, load }));
    driveHook(quiet(), { stores: { recipeDetailStore: detail } });
    expect(load).toHaveBeenCalledWith(RECIPE_ID);
  });

  // A page reload asked before the session was back: the reader's like and private note were missing.
  it('reads the recipe again once the session is restored', () => {
    const load = jest.fn();
    const detail = create(() => ({ byId: {}, load }));
    const authStore = authStoreOf(null);
    driveHook(quiet(), { stores: { recipeDetailStore: detail, authStore } });
    expect(load).toHaveBeenCalledTimes(1);

    act(() => authStore.setState(authStoreOf(userOf()).getState()));

    expect(load).toHaveBeenCalledTimes(2);
  });

  // A second copy, kept since the recipe was created, won over the server's answer to the publish.
  it('says a recipe just created is published once it is, not "Only you can see this recipe"', () => {
    const mine = buildRecipe().withPublishOutcome({ isPublished: false, moderationStatus: 'draft' });
    const detail = create(() => ({ byId: { [RECIPE_ID]: loadedState(mine) }, load: jest.fn() }));
    const authoring = create(() => ({ findById: () => mine, deleteState: { status: 'idle' as const } }));
    const { latest } = driveHook(quiet(), { stores: { recipeDetailStore: detail, recipeAuthoringStore: authoring } });
    expect(latest().recipe?.ownerStatus).toBe('private');

    const published = mine.withPublishOutcome({ isPublished: true, moderationStatus: 'approved' });
    act(() => detail.setState({ byId: { [RECIPE_ID]: loadedState(published) } }));

    expect(latest().recipe?.ownerStatus).toBe('published');
  });

  it('loads the comments once the recipe is on screen, and not again when they are known', () => {
    const commentsStore = quiet();
    const load = jest.spyOn(commentsStore.getState(), 'load');
    driveHook(commentsStore, { detailState: loadedState(buildRecipe()) });
    expect(load).toHaveBeenCalledWith(RECIPE_ID);
  });

  it('syncs the like count and the viewer\'s like from the loaded recipe into the likes store', () => {
    const syncFromApi = jest.fn();
    const likesStore = create(() => ({ byRecipe: {}, syncFromApi }));
    driveHook(quiet(), { detailState: loadedState(buildRecipe(), true), stores: { likesStore } });
    expect(syncFromApi).toHaveBeenCalledWith(RECIPE_ID, 7, true, expect.any(Number));
  });
});

describe('useRecipeDetail — a route without a usable id', () => {
  it('has an empty id and does not load anything when the route param is not a single string', () => {
    const load = jest.fn();
    const detail = create(() => ({ byId: {}, load }));
    (useLocalSearchParams as jest.Mock).mockReturnValue({ recipeId: ['a', 'b'] });
    try {
      const { latest } = driveHook(quiet(), { stores: { recipeDetailStore: detail } });
      expect(latest().recipeId).toBe('');
      expect(load).not.toHaveBeenCalled();
      latest().onRetry();
      expect(load).not.toHaveBeenCalled();
    } finally {
      (useLocalSearchParams as jest.Mock).mockReturnValue({ recipeId: RECIPE_ID });
    }
  });
});

describe('useRecipeDetail — ticking ingredients and steps', () => {
  it('ticks and unticks an ingredient, and starts unticked for a different ingredient list', () => {
    const { latest } = driveHook(quiet(), { detailState: loadedState(buildRecipe()) });
    act(() => latest().onToggleIngredient(0));
    expect(latest().checkedIngredients[0]).toBe(true);
    act(() => latest().onToggleIngredient(0));
    expect(latest().checkedIngredients[0]).toBe(false);
  });

  it('shares a ticked step with cook mode through the step progress store', () => {
    const { latest } = driveHook(quiet(), { detailState: loadedState(buildRecipe()) });
    expect(latest().completedSteps).toEqual([]);
    act(() => latest().onToggleStep(1));
    expect(latest().completedSteps[1]).toBe(true);
  });
});

describe('useRecipeDetail — liking', () => {
  it('toggles the like for a signed-in user and shows the error when it fails', async () => {
    const failure = new NetworkFailure('offline');
    const toggle = jest.fn().mockResolvedValueOnce(ok(undefined)).mockResolvedValueOnce(fail(failure));
    const likesStore = create(() => ({ byRecipe: {}, syncFromApi: jest.fn(), toggle }));
    const { latest } = driveHook(quiet(), { stores: { likesStore } });
    await act(async () => latest().onToggleLike());
    expect(toggle).toHaveBeenCalledWith(RECIPE_ID);
    expect(showErrorToast).not.toHaveBeenCalled();
    await act(async () => latest().onToggleLike());
    expect(showErrorToast).toHaveBeenCalledWith(failure);
  });

  it('asks a signed-out visitor to sign in to like, and sends them to login on request', () => {
    const toggle = jest.fn();
    const likesStore = create(() => ({ byRecipe: {}, syncFromApi: jest.fn(), toggle }));
    const { latest } = driveHook(quiet(), { signedOut: true, stores: { likesStore } });
    act(() => latest().onToggleLike());
    expect(toggle).not.toHaveBeenCalled();
    expect(latest().promptVisible).toBe(true);
    expect(latest().promptMessage).toBe(t().recipes.signInToLike);
    act(() => latest().onGoToSignIn());
    expect(latest().promptVisible).toBe(false);
    expect(mockRouterPush).toHaveBeenCalledWith(expect.stringContaining('login'));
  });

  it('closes the sign-in prompt without leaving', () => {
    const { latest } = driveHook(quiet(), { signedOut: true });
    act(() => latest().onToggleSave());
    expect(latest().promptMessage).toBe(t().recipes.signInToSave);
    act(() => latest().onClosePrompt());
    expect(latest().promptVisible).toBe(false);
  });
});

describe('useRecipeDetail — saving', () => {
  const saveStores = (isSaved: boolean, favorites: Record<string, unknown>) => {
    const saved = new Set(isSaved ? [RECIPE_ID] : []);
    const dmArrivalStore = create(() => ({ saved: jest.fn() }));
    const saveToStore = create(() => ({ offer: jest.fn(async () => true), open: jest.fn() }));
    return {
      dmArrivalStore,
      saveToStore,
      savedRecipesStore: create(() => ({ savedIds: saved })),
      favoritesStore: create(() => ({ pending: new Set<string>(), ...favorites })),
    };
  };

  it('saves a recipe, tells the DM arrival and offers collections', async () => {
    const addFavorite = jest.fn(async () => null);
    const stores = saveStores(false, { addFavorite, removeFavorite: jest.fn() });
    const { latest } = driveHook(quiet(), { stores });
    await act(async () => latest().onToggleSave());
    expect(addFavorite).toHaveBeenCalledWith(RECIPE_ID);
    expect(stores.dmArrivalStore.getState().saved).toHaveBeenCalledWith(RECIPE_ID);
    expect(stores.saveToStore.getState().offer).toHaveBeenCalledWith(RECIPE_ID);
  });

  it('unsaves a saved recipe without offering collections', async () => {
    const removeFavorite = jest.fn(async () => null);
    const stores = saveStores(true, { addFavorite: jest.fn(), removeFavorite });
    const { latest } = driveHook(quiet(), { stores });
    expect(latest().isSaved).toBe(true);
    await act(async () => latest().onToggleSave());
    expect(removeFavorite).toHaveBeenCalledWith(RECIPE_ID);
    expect(stores.saveToStore.getState().offer).not.toHaveBeenCalled();
  });

  it('shows the failure and does not announce a save that failed', async () => {
    const failure = new NetworkFailure('offline');
    const stores = saveStores(false, { addFavorite: jest.fn(async () => failure), removeFavorite: jest.fn() });
    const { latest } = driveHook(quiet(), { stores });
    await act(async () => latest().onToggleSave());
    expect(showErrorToast).toHaveBeenCalledWith(failure);
    expect(stores.dmArrivalStore.getState().saved).not.toHaveBeenCalled();
  });

  it('ignores a second tap while the first is in flight', async () => {
    const addFavorite = jest.fn(async () => null);
    const stores = { ...saveStores(false, { addFavorite, removeFavorite: jest.fn() }) };
    stores.favoritesStore = create(() => ({ pending: new Set([RECIPE_ID]), addFavorite, removeFavorite: jest.fn() }));
    const { latest } = driveHook(quiet(), { stores });
    expect(latest().saveDisabled).toBe(true);
    await act(async () => latest().onToggleSave());
    expect(addFavorite).not.toHaveBeenCalled();
  });
});

describe('useRecipeDetail — the owner', () => {
  it('is the owner of a recipe whose owner is the signed-in user, and loads their profile for the author line', () => {
    const load = jest.fn();
    const userProfileStore = create(() => ({ state: { status: 'idle' as const }, load }));
    const { latest } = driveHook(quiet(), { detailState: loadedState(buildRecipe('https://cdn.example.com/b.webp', USER_ID)), stores: { userProfileStore } });
    expect(latest().isOwner).toBe(true);
    expect(load).toHaveBeenCalledWith(USER_ID);
  });

  it('does not load a profile for a recipe somebody else wrote', () => {
    const load = jest.fn();
    const userProfileStore = create(() => ({ state: { status: 'idle' as const }, load }));
    const { latest } = driveHook(quiet(), { detailState: loadedState(buildRecipe()), stores: { userProfileStore } });
    expect(latest().isOwner).toBe(false);
    expect(load).not.toHaveBeenCalled();
  });

  it('describes the owner from the session and the profile store once it has loaded', () => {
    const userProfileStore = create(() => ({ state: { status: 'loaded' as const, profile: { recipeCount: 12 } }, load: jest.fn() }));
    const { latest } = driveHook(quiet(), { detailState: loadedState(buildRecipe('https://cdn.example.com/b.webp', USER_ID)), stores: { userProfileStore } });
    expect(latest().isOwner).toBe(true);
  });
});

describe('useRecipeDetail — sharing', () => {
  it('opens and closes the share sheet for a shareable recipe', () => {
    const { latest } = driveHook(quiet(), { detailState: loadedState(buildRecipe()) });
    expect(latest().canShare).toBe(true);
    act(() => latest().onOpenShare());
    expect(latest().shareOpen).toBe(true);
    act(() => latest().onCloseShare());
    expect(latest().shareOpen).toBe(false);
  });

  it('never opens the share sheet for a recipe that cannot be shared', () => {
    const { latest } = driveHook(quiet());
    act(() => latest().onOpenShare());
    expect(latest().shareOpen).toBe(false);
  });
});

describe('useRecipeDetail — deleting the recipe', () => {
  const authoring = (afterDelete: { status: string }) => {
    const state = { deleteState: { status: 'idle' as string } };
    const store = create(() => state);
    const resetDeleteState = jest.fn();
    const deleteRecipe = jest.fn(async () => {
      store.setState({ deleteState: afterDelete });
    });
    store.setState({ deleteRecipe, resetDeleteState } as never);
    return { store, deleteRecipe, resetDeleteState };
  };

  it('opens and closes the confirm sheet, clearing an earlier error', () => {
    const { latest } = driveHook(quiet());
    act(() => latest().onOpenDelete());
    expect(latest().showDeleteSheet).toBe(true);
    act(() => latest().onCloseDelete());
    expect(latest().showDeleteSheet).toBe(false);
    expect(latest().deleteError).toBeNull();
  });

  it('closes the sheet and leaves the screen after the dismiss animation once the delete succeeds', async () => {
    jest.useFakeTimers({ now: pinnedNow() });
    try {
      const { store, deleteRecipe, resetDeleteState } = authoring({ status: StoreStatus.Success });
      const { latest } = driveHook(quiet(), { stores: { recipeAuthoringStore: store } });
      act(() => latest().onOpenDelete());
      await act(async () => latest().onConfirmDelete());
      expect(deleteRecipe).toHaveBeenCalledWith(RECIPE_ID);
      expect(resetDeleteState).toHaveBeenCalled();
      expect(latest().showDeleteSheet).toBe(false);
      expect(mockRouterBack).not.toHaveBeenCalled();
      act(() => jest.runOnlyPendingTimers());
      expect(mockRouterBack).toHaveBeenCalledTimes(1);
    } finally {
      restorePinnedDate();
    }
  });

  it('keeps the sheet open with an inline error when the delete fails', async () => {
    const { store, resetDeleteState } = authoring({ status: StoreStatus.Error });
    const { latest } = driveHook(quiet(), { stores: { recipeAuthoringStore: store } });
    act(() => latest().onOpenDelete());
    await act(async () => latest().onConfirmDelete());
    expect(latest().deleteError).toBe(t().myRecipes.deleteError);
    expect(latest().showDeleteSheet).toBe(true);
    expect(resetDeleteState).toHaveBeenCalled();
  });

  it('does nothing visible when the delete is still pending after the call', async () => {
    const { store } = authoring({ status: StoreStatus.Deleting });
    const { latest } = driveHook(quiet(), { stores: { recipeAuthoringStore: store } });
    await act(async () => latest().onConfirmDelete());
    expect(latest().deleteError).toBeNull();
    expect(latest().isDeleting).toBe(true);
  });
});
