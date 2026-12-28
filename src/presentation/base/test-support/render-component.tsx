import type { ReactElement } from 'react';
import { isString } from '@core/guards/type-guards';
import { act, create, type ReactTestInstance, type ReactTestRenderer } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppThemeProvider } from '@presentation/base/theme/context/theme-context';
import { AssistantActionRegistry } from '@application/assistant/actions/assistant-action-registry';
import { StoresProvider } from '@presentation/bootstrap/stores-context';
import { configurePortionChoiceStore } from '@application/recipes/cooking/portion-choice-store';
import { freePremiumStore } from '@presentation/base/test-support/free-premium-store';
import { defaultChefStore } from '@presentation/base/test-support/default-chef-store';
import { cookedPhotosStoreOf } from '@application/__fixtures__/cooked-photos-store-of';
import { blocksStoreOf } from '@application/__fixtures__/blocks-store-of';
import { householdStoreOf } from '@application/__fixtures__/household-store-of';
import { recipeNoteStoreOf } from '@application/__fixtures__/recipe-note-store-of';
import { gamesStoreOf } from '@presentation/base/test-support/games-store-of';
import { authStoreOf } from '@presentation/base/test-support/auth-store-of';
import { createStore as createVanillaStore } from 'zustand/vanilla';
import type { ApplicationStores } from '@application/di/application-stores';
import type { RenderResult } from '@presentation/base/test-support/render-result';
import { CharConstants, ValueConstants } from '@core/constants';

/**
 * Every tree this harness mounted, unmounted after each test — the way
 * `@testing-library` cleans up.
 *
 * The theme provider reads the stored preference asynchronously. A test that
 * left its tree mounted had that read land after the file's environment was
 * torn down ("import a file after the Jest environment has been torn down"),
 * which failed a pre-commit related-tests run on a change it had nothing to do
 * with. Registered from here rather than jest.setup.js, so only files that use
 * the harness pay for it and no test's own `jest.mock` is loaded around.
 */
const mounted: ReactTestRenderer[] = [];

if (typeof afterEach === 'function') {
  afterEach(async () => {
    await act(async () => undefined);
    for (const renderer of mounted.splice(ValueConstants.zero)) act(() => renderer.unmount());
  });
}

/** Viewport the harness pretends to render into — a 320×640 phone, the
 * narrowest layout the app supports, so a test that passes here passes wider. */
const TEST_FRAME_WIDTH = 320;
const TEST_FRAME_HEIGHT = 640;

/** Fixed safe-area metrics so layout-dependent components render deterministically. */
const SAFE_AREA_METRICS = {
  frame: {
    x: ValueConstants.zero,
    y: ValueConstants.zero,
    width: TEST_FRAME_WIDTH,
    height: TEST_FRAME_HEIGHT,
  },
  insets: { top: ValueConstants.zero, left: ValueConstants.zero, right: ValueConstants.zero, bottom: ValueConstants.zero },
} as const;

/**
 * Renders a presentation component inside the providers it depends on (theme,
 * safe area and stores) using react-test-renderer wrapped in `act`.
 *
 * @remarks
 * - **Stores are provided by default because otherwise adopting an assistant
 *   hook breaks a screen's tests.** `useAssistantAction` reads `useStores`,
 *   which throws outside a provider, so every component that registered an
 *   assistant capability became unrenderable here — the reason only a handful
 *   of screens had adopted `useAssistantScrollable`. The cost of saying
 *   "the assistant can scroll this" should not be a red suite.
 * - **The bundle is a cast, not a real one.** Building the whole DI graph for
 *   a component test would drag in the HTTP client and storage; a component
 *   reads the one store it needs, so the harness supplies that one and lets a
 *   caller pass more.
 * - **A test wanting specific stores still wraps its own `StoresProvider`**
 *   inside `element` — the inner provider wins, so existing suites are
 *   unaffected. The in-memory `portionChoiceStore` is supplied too: every
 *   recipe surface reads its servings from it, and a free-account
 *   `premiumStore`, which every ad slot reads.
 */
export const renderComponent = (element: ReactElement, stores?: Partial<ApplicationStores>): RenderResult => {
  let renderer!: ReactTestRenderer;
  const value = {
    assistantActionRegistry: new AssistantActionRegistry(),
    portionChoiceStore: configurePortionChoiceStore(),
    premiumStore: freePremiumStore(),
    chefStore: defaultChefStore(),
    gamesStore: gamesStoreOf(),
    cookedPhotosStore: cookedPhotosStoreOf(),
    blocksStore: blocksStoreOf(),
    householdStore: householdStoreOf(),
    authStore: authStoreOf(null),
    // Every recipe surface reads the viewer's private note from these two; none is loaded or written here.
    recipeDetailStore: createVanillaStore(() => ({ byId: {} })),
    recipeNoteStore: recipeNoteStoreOf(),
    // Recipe cards name their cuisine through it; empty lists fall back to the raw value.
    taxonomyStore: createVanillaStore(() => ({ cuisines: [], categories: [] })),
    // A silent assistant: a speaking chef reads its voice level for lip-sync.
    assistantSessionStore: createVanillaStore(() => ({ level: 0 })),
    ...stores,
  } as unknown as ApplicationStores;

  act(() => {
    renderer = create(
      <SafeAreaProvider initialMetrics={SAFE_AREA_METRICS}>
        <AppThemeProvider>
          <StoresProvider value={value}>{element}</StoresProvider>
        </AppThemeProvider>
      </SafeAreaProvider>,
    );
  });

  mounted.push(renderer);
  return { root: renderer.root, renderer };
};

/** The visible text of every `<Text>` node under `root` (blank nodes dropped). */
export const textContent = (root: ReactTestInstance): string[] =>
  root
    .findAllByType('Text')
    .map((node: ReactTestInstance) =>
      node.children.filter((child): child is string => isString(child)).join(CharConstants.empty),
    )
    .filter((text: string) => text.length > ValueConstants.zero);

/** The single instance whose `accessibilityRole` matches, e.g. a pressable button. */
export const byRole = (root: ReactTestInstance, role: string): ReactTestInstance =>
  root.find((node: ReactTestInstance) => node.props['accessibilityRole'] === role);

/** Every instance whose `testID` matches — for asserting presence/absence of a node. */
export const allByTestId = (root: ReactTestInstance, testID: string): ReactTestInstance[] =>
  root.findAll((node: ReactTestInstance) => node.props['testID'] === testID);

/** Whether `node` is the outermost element carrying `label` — wrappers pass the label down, so one control matches several nodes. */
const isOutermostLabelled = (node: ReactTestInstance, label: string, handler: string): boolean => {
  const carries = (candidate: ReactTestInstance | null): boolean =>
    candidate !== null && (candidate.props['accessibilityLabel'] === label || candidate.props['label'] === label || candidate.props['placeholder'] === label) && typeof candidate.props[handler] === 'function';
  return carries(node) && !carries(node.parent);
};

/** Presses the `nth` control labelled `label` (accessibility label or `label` prop); throws when absent. */
export const pressByLabel = (root: ReactTestInstance, label: string, nth: number = ValueConstants.zero): void => {
  const node = root.findAll((candidate: ReactTestInstance) => isOutermostLabelled(candidate, label, 'onPress'))[nth];
  if (node === undefined) throw new Error(`no pressable labelled ${label} (#${nth})`);
  act(() => (node.props['onPress'] as () => void)());
};

/** Types `text` into the `nth` input whose accessibility label or placeholder is `label`. */
export const typeIntoLabel = (root: ReactTestInstance, label: string, text: string, nth: number = ValueConstants.zero): void => {
  const node = root.findAll((candidate: ReactTestInstance) => isOutermostLabelled(candidate, label, 'onChangeText'))[nth];
  if (node === undefined) throw new Error(`no input labelled ${label} (#${nth})`);
  act(() => (node.props['onChangeText'] as (value: string) => void)(text));
};

/** The disabled flag of the control labelled `label`, read from its accessibility state. */
export const isLabelDisabled = (root: ReactTestInstance, label: string): boolean => {
  const node = root.find(
    (candidate: ReactTestInstance) => candidate.props['accessibilityLabel'] === label && candidate.props['accessibilityState'] !== undefined,
  );
  return (node.props['accessibilityState'] as { disabled?: boolean }).disabled === true;
};

/**
 * Resolves every function-valued `style` under `root` for the given press state
 * and returns the results, so a test can assert what a pressed or hovered
 * control looks like (and so those style branches are exercised).
 */
export const resolvePressStyles = (root: ReactTestInstance, state: { pressed?: boolean; hovered?: boolean }): unknown[] =>
  root
    .findAll((node: ReactTestInstance) => typeof node.props['style'] === 'function')
    .map((node: ReactTestInstance) => (node.props['style'] as (s: typeof state) => unknown)(state));

/** Presses the control whose visible text is `text`: the nearest pressable ancestor of that `<Text>`. */
export const pressByText = (root: ReactTestInstance, text: string, nth: number = ValueConstants.zero): void => {
  const label = root
    .findAllByType('Text')
    .filter((node: ReactTestInstance) => node.children.some((child) => child === text))[nth];
  if (label === undefined) throw new Error(`no text "${text}" (#${nth})`);
  let current: ReactTestInstance | null = label;
  while (current !== null && typeof current.props['onPress'] !== 'function') current = current.parent;
  if (current === null) throw new Error(`"${text}" is not inside a pressable`);
  const target = current;
  act(() => (target.props['onPress'] as () => void)());
};
