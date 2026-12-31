// Reanimated 4 initialises `react-native-worklets`, whose native TurboModule
// has no JS-only counterpart — since worklets 0.7 (Expo SDK 55) its constructor
// throws "Native part of Worklets doesn't seem to be initialized" the moment a
// component importing Reanimated is required, failing the whole suite before a
// single test runs. Both packages ship official mocks for exactly this; they
// render Animated components as plain views and turn animations into no-ops.
jest.mock('react-native-worklets', () =>
  require('react-native-worklets/src/mock'),
);

jest.mock('react-native-reanimated', () => ({
  ...require('react-native-reanimated/mock'),
  // Reanimated's mock deliberately leaves this one out ("ADD ME IF NEEDED").
  // `false` is the unreduced default, matching a device without the OS
  // reduce-motion setting — which is what the suites assert against.
  useReducedMotion: () => false,
  // Also left out of the mock: the chef's animation clock. In tests the clock
  // never ticks, so every animated group renders its first frame.
  useFrameCallback: () => ({ setActive: () => undefined, isActive: false, callbackId: -1 }),
  // The mock's `makeMutable` returns the bare initial value, so a module-level
  // shared value (the skeletons' one shimmer clock) had no `.get()`. Same
  // object as the mock's own `useSharedValue`.
  makeMutable: (init) => require('react-native-reanimated/mock').useSharedValue(init),
}));

// The ads SDK's entry point calls `TurboModuleRegistry.getEnforcing` at import
// time, so merely importing a screen that contains an ad slot throws before any
// test runs. The library ships a setup file for this, but it re-mocks
// `react-native` wholesale and would fight jest-expo's own preset — so the
// module is mocked directly, the way reanimated is above.
//
// `canRequestAds: false` is the deliberate default: it is the answer a user who
// declined consent gives, so every suite renders the feed WITHOUT ads and would
// notice a slot that appears regardless. The with-ads layout is covered purely
// by the `buildFeedRows` tests.
jest.mock('react-native-google-mobile-ads', () => ({
  __esModule: true,
  default: () => ({ initialize: async () => [] }),
  BannerAd: () => null,
  BannerAdSize: { ANCHORED_ADAPTIVE_BANNER: 'ANCHORED_ADAPTIVE_BANNER' },
  AdsConsent: {
    gatherConsent: async () => ({ canRequestAds: false }),
    // Consulted only when `gatherConsent` throws; present so the fallback path
    // is a real call rather than an `undefined is not a function`.
    getConsentInfo: async () => ({ canRequestAds: false, status: 'UNKNOWN' }),
  },
  AdsConsentStatus: {
    UNKNOWN: 'UNKNOWN',
    REQUIRED: 'REQUIRED',
    NOT_REQUIRED: 'NOT_REQUIRED',
    OBTAINED: 'OBTAINED',
  },
}));

// FlashList measures its viewport and rows through native layout, which the test
// renderer never reports, so it would render no rows. This is the measuring half
// of the package's own jestSetup.js (a 400×900 viewport, 100×100 rows); its other
// half swaps FlashList for a `RecyclerView` export 2.0.x does not have.
jest.mock('@shopify/flash-list/dist/recyclerview/utils/measureLayout', () => {
  const box = (width, height) => jest.fn(() => ({ x: 0, y: 0, width, height }));
  return {
    ...jest.requireActual('@shopify/flash-list/dist/recyclerview/utils/measureLayout'),
    measureParentSize: box(400, 900),
    measureFirstChildLayout: box(400, 900),
    measureItemLayout: box(100, 100),
  };
});

// MMKV's entry point reaches the native Nitro module at import time, before its
// own test detection can hand back the in-memory mock, so the suite would fail to
// load wherever the DI graph is imported. Its official mock, wired directly.
jest.mock('react-native-mmkv', () => {
  const { createMockMMKV } = require('react-native-mmkv/lib/createMMKV/createMockMMKV');
  return { createMMKV: (config) => createMockMMKV(config) };
});

// Every element a suite renders is one Android would draw (docs/regressions.md, 2026-12-31).
jest.mock('react/jsx-runtime', () => require('./refuse-what-android-refuses')(jest.requireActual('react/jsx-runtime')));
jest.mock('react/jsx-dev-runtime', () => require('./refuse-what-android-refuses')(jest.requireActual('react/jsx-dev-runtime')));
