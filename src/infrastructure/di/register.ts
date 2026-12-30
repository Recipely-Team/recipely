import { getLocales } from 'expo-localization';
import { Image } from 'expo-image';
import { ValueConstants } from '@core/constants';
import { ShoppingListRepository } from '@infrastructure/shopping/shopping-list-repository';
import { ShoppingOutboxRepository } from '@infrastructure/shopping/shopping-outbox-repository';
import { MealPlanRepository } from '@infrastructure/meal-plan/meal-plan-repository';
import { FridgeRepository } from '@infrastructure/fridge/fridge-repository';
import { type Container } from '@core/di/container';
import { TOKENS } from '@application/di/tokens';
import { AxiosHttpClient } from '@infrastructure/network/http/axios-http-client';
import type { AxiosHttpClientOptions } from '@infrastructure/network/http/axios-http-client-options';
import { SecureTokenStorage } from '@infrastructure/storage/secure-token-storage';
import { PreferenceStore } from '@infrastructure/storage/preference-store';
import { AuthRepository } from '@infrastructure/auth/auth-repository';
import { AccountRepository } from '@infrastructure/auth/account-repository';
import { CreatorClaimRepository } from '@infrastructure/auth/creator-claim-repository';
import { RecipeRepository } from '@infrastructure/recipes/recipe-repository';
import { TaxonomyRepository } from '@infrastructure/recipes/taxonomy/taxonomy-repository';
import { RecipeDraftRepository } from '@infrastructure/drafts/recipe-draft-repository';
import { FavoritesRepository } from '@infrastructure/favorites/favorites-repository';
import { FoodDiaryRepository } from '@infrastructure/diary/food-diary-repository';
import { FoodCatalogRepository } from '@infrastructure/diary/foods/food-catalog-repository';
import { InstagramRepository } from '@infrastructure/instagram/instagram-repository';
import { CommentRepository } from '@infrastructure/comments/comment-repository';
import { HouseholdRepository } from '@infrastructure/households/household-repository';
import { BlockRepository } from '@infrastructure/blocks/block-repository';
import { CollectionRepository } from '@infrastructure/collections/collection-repository';
import { CookedPhotoRepository } from '@infrastructure/cooked-photos/cooked-photo-repository';
import { LikeRepository } from '@infrastructure/likes/like-repository';
import { NotificationRepository } from '@infrastructure/notifications/notification-repository';
import { UserProfileRepository } from '@infrastructure/user-profile/user-profile-repository';
import { FeedbackRepository } from '@infrastructure/feedback/feedback-repository';
import { FeatureFlagRepository } from '@infrastructure/flags/feature-flag-repository';
import { AppVersionRepository } from '@infrastructure/app-version/app-version-repository';
import { LaunchCampaignRepository } from '@infrastructure/campaigns/launch-campaign-repository';
import { FeatureFlagResolver } from '@application/config/feature-flag-resolver';
import { FeatureFlagName } from '@application/config/feature-flag-name';
import { AttestationRepository } from '@infrastructure/integrity/attestation-repository';
import { createAppAttestor } from '@infrastructure/integrity/create-app-attestor';
import { IS_DEV_BUILD } from '@infrastructure/constants/app-variant';
import { kvStore } from '@infrastructure/storage/kv-store';
import { secureKvStore } from '@infrastructure/storage/secure-kv-store';
import { RecipeCopyStore } from '@infrastructure/recipes/offline/recipe-copy-store';
import { FirstPageCache } from '@infrastructure/network/paging/first-page-cache';
import { FEED_FIRST_PAGE_STORAGE_KEY, RECIPE_COPIES_STORAGE_KEY, SAVED_FIRST_PAGE_STORAGE_KEY, SHOPPING_FIRST_PAGE_STORAGE_KEY } from '@infrastructure/constants/storage';
import { NotificationService } from '@infrastructure/notifications/notification-service';
import { AlarmAudioService } from '@infrastructure/audio/alarm-audio-service';
import { AdsService } from '@infrastructure/ads/ads-service';
import { IapSubscriptionStore } from '@infrastructure/subscriptions/iap-subscription-store';
import { reactNativeIapModule } from '@infrastructure/subscriptions/react-native-iap-module';
import { SubscriptionVerifierRepository } from '@infrastructure/subscriptions/subscription-verifier-repository';
import { ChefLookRepository } from '@infrastructure/chef/chef-look-repository';
import { GameSessionRepository } from '@infrastructure/games/game-session-repository';
import { GameCatalogRepository } from '@infrastructure/games/game-catalog-repository';
import { OsAssistantBridge } from '@infrastructure/assistant/os/os-assistant-bridge';
import { CookingCardBridge } from '@infrastructure/cooking/cooking-card-bridge';
import { WindowPostureBridge } from '@infrastructure/display/window-posture-bridge';
import { AssistantMessenger } from '@infrastructure/assistant/message/assistant-messenger';
import { AssistantTokenRepository } from '@infrastructure/assistant/token/assistant-token-repository';
import { GeminiLiveSession } from '@live-assistant/gemini';
import { Microphone, PcmPlayer } from '@live-assistant/audio';
import { ExpoDeviceLocaleProvider } from '@infrastructure/i18n/expo-device-locale-provider';
import { LocaleService } from '@application/i18n/locale-service';
import { randomUUID } from 'expo-crypto';
import Constants from 'expo-constants';
import { StoredDeviceIdentity } from '@infrastructure/device/stored-device-identity';
import { DeviceRepository } from '@infrastructure/device/device-repository';
import { currentDevicePlatform } from '@infrastructure/device/current-device-platform';
import { DevicePlatform } from '@domain/notifications/device-platform';
import { API_BASE_URL } from '@infrastructure/constants/api/api-hosts';
import { isWeb } from '@infrastructure/constants/platform';
import { logCrashBreadcrumb, recordCrash } from '@infrastructure/firebase/crashlytics-service';
import type { AiUsageLimit } from '@domain/subscriptions/ai-usage-limit';

/** Host-app callbacks and providers injected into the infrastructure wiring. */
interface InfrastructureOptions {
  /**
   * Invoked on every backend 401. Wired into the HTTP client so the app can
   * clear the session and route to login; the auth store gates the actual
   * logout (a 401 outside an authenticated session is a no-op).
   */
  onUnauthorized?: () => void;
  /** Invoked on every 426 from the backend's version gate; the app re-checks and shows its update gate. */
  onUpgradeRequired?: () => void;
  /** Invoked when the free plan's AI cap refuses a request; the app shows its limit dialog. */
  onAiLimitReached?: (limit: AiUsageLimit) => void;
}

/**
 * **Infrastructure composition** — binds every port the application resolves to its adapter.
 *
 * @remarks
 * - **Tokens:** only for what application or presentation resolve; the HTTP client, the
 *   device-locale provider and the feature-flag repository are local values here.
 * - **Use cases:** none — the application registrars build them over these ports.
 */
export const registerInfrastructure = (container: Container, opts?: InfrastructureOptions): void => {
  // Web keeps tokens in memory and the refresh token in the API's HttpOnly cookie.
  const isCookieSession = isWeb();
  const devicePlatform = currentDevicePlatform();
  const installedVersion = Constants.expoConfig?.version ?? null;
  // Store builds only: the web build is always current and is never version-gated.
  const appBuild =
    devicePlatform !== DevicePlatform.Web && installedVersion !== null
      ? { platform: devicePlatform, version: installedVersion }
      : null;
  const storage = new SecureTokenStorage(!isCookieSession);
  const deviceIdentity = new StoredDeviceIdentity(
    secureKvStore,
    randomUUID,
    devicePlatform,
    installedVersion,
  );

  // Secrets (session, device id, attestation key) take secureKvStore; everything else kvStore (MMKV).
  const preferenceStore = new PreferenceStore(kvStore);
  container.register(TOKENS.KeyValueStore, () => kvStore);
  container.register(TOKENS.PreferenceStore, () => preferenceStore);
  container.register(TOKENS.DeviceIdentity, () => deviceIdentity);
  // The single source of the active language.
  container.register(TOKENS.LocaleService, () => new LocaleService(preferenceStore, new ExpoDeviceLocaleProvider()));
  container.register(TOKENS.NotificationService, () => new NotificationService());
  container.register(TOKENS.CrashReporter, () => ({ record: recordCrash }));
  container.register(TOKENS.AlarmAudioService, () => new AlarmAudioService());
  container.register(TOKENS.AdsService, () => new AdsService());
  container.register(TOKENS.SubscriptionStore, () => new IapSubscriptionStore(reactNativeIapModule));
  container.register(TOKENS.AssistantSession, () => new GeminiLiveSession());
  container.register(TOKENS.AssistantMicrophone, () => new Microphone());
  container.register(TOKENS.AssistantPlayer, () => new PcmPlayer());
  // OS assistant integrations behind a port; the web half reports unavailable.
  container.register(TOKENS.OsAssistant, () => new OsAssistantBridge());
  // Fold and hinge posture; the web half reads the Viewport Segments API.
  container.register(TOKENS.WindowPosture, () => new WindowPostureBridge());
  // The cooking step and timer on the lock screen; nothing on the web.
  container.register(TOKENS.CookingCard, () => new CookingCardBridge());

  const httpClientOptions: AxiosHttpClientOptions = {
    baseUrl: API_BASE_URL,
    tokenProvider: async () => {
      const result = await storage.loadSession();
      if (!result.ok || result.value === null) {
        return null;
      }
      return result.value.accessToken;
    },
    // Resolved per request; awaiting hydrate() stops startup requests racing the saved language.
    localeProvider: async () => {
      const localeService = container.resolve<LocaleService>(TOKENS.LocaleService);
      await localeService.hydrate();
      return localeService.getLocale();
    },
    enableLogging: __DEV__,
    cookieSession: isCookieSession,
    // Read at call time: the repository is built after the client it renews for.
    refreshSession: () => authRepository.refreshSession(),
    requestIdProvider: randomUUID,
    // Read at call time, like refreshSession: both are built over the client below.
    attestationProvider: async (binding) =>
      attestor !== null && (await featureFlags.isOn(FeatureFlagName.AppAttestation)) ? attestor.headersFor(binding) : null,
    onRequestFailed: logCrashBreadcrumb,
  };
  if (opts?.onUnauthorized) {
    httpClientOptions.onUnauthorized = opts.onUnauthorized;
  }
  if (appBuild !== null) {
    httpClientOptions.appBuild = appBuild;
  }
  if (opts?.onUpgradeRequired) {
    httpClientOptions.onUpgradeRequired = opts.onUpgradeRequired;
  }
  if (opts?.onAiLimitReached) {
    httpClientOptions.onAiLimitReached = opts.onAiLimitReached;
  }
  const http = new AxiosHttpClient(httpClientOptions);
  const authRepository = new AuthRepository(http, storage, deviceIdentity, isCookieSession);
  const featureFlags = new FeatureFlagResolver(new FeatureFlagRepository(http), IS_DEV_BUILD);
  const attestor = createAppAttestor(secureKvStore, new AttestationRepository(http));

  container.register(TOKENS.AuthRepository, () => authRepository);
  container.register(TOKENS.AccountRepository, () => new AccountRepository(http, storage));
  container.register(TOKENS.CreatorClaimRepository, () => new CreatorClaimRepository(http, storage));
  container.register(TOKENS.DeviceRepository, () => new DeviceRepository(http));
  // Not on the web: the page itself needs a connection, and a shared browser should keep no recipes.
  const recipeCopies = devicePlatform === DevicePlatform.Web ? undefined : new RecipeCopyStore(kvStore, RECIPE_COPIES_STORAGE_KEY, storage, () => container.resolve<LocaleService>(TOKENS.LocaleService).getLocale());
  container.register(TOKENS.RecipeRepository, () => new RecipeRepository(http, new FirstPageCache(kvStore, FEED_FIRST_PAGE_STORAGE_KEY, storage), recipeCopies));
  container.register(TOKENS.TaxonomyRepository, () => new TaxonomyRepository(http));
  container.register(TOKENS.RecipeDraftRepository, () => new RecipeDraftRepository(http));
  container.register(TOKENS.FavoritesRepository, () => new FavoritesRepository(http, new FirstPageCache(kvStore, SAVED_FIRST_PAGE_STORAGE_KEY, storage)));
  container.register(TOKENS.FoodDiaryRepository, () => new FoodDiaryRepository(http));
  container.register(TOKENS.FoodCatalogRepository, () => new FoodCatalogRepository(http));
  container.register(TOKENS.InstagramRepository, () => new InstagramRepository(http));
  container.register(TOKENS.CommentRepository, () => new CommentRepository(http));
  container.register(TOKENS.CookedPhotoRepository, () => new CookedPhotoRepository(http));
  container.register(TOKENS.HouseholdRepository, () => new HouseholdRepository(http));
  container.register(TOKENS.BlockRepository, () => new BlockRepository(http));
  container.register(TOKENS.CollectionRepository, () => new CollectionRepository(http));
  container.register(TOKENS.LikeRepository, () => new LikeRepository(http));
  container.register(TOKENS.NotificationRepository, () => new NotificationRepository(http));
  container.register(TOKENS.ShoppingListRepository, () => new ShoppingListRepository(http, new FirstPageCache(kvStore, SHOPPING_FIRST_PAGE_STORAGE_KEY, storage)));
  container.register(TOKENS.ShoppingOutboxRepository, () => new ShoppingOutboxRepository(kvStore));
  container.register(TOKENS.MealPlanRepository, () => new MealPlanRepository(http));
  container.register(TOKENS.FridgeRepository, () => new FridgeRepository(http));
  container.register(TOKENS.SubscriptionVerifier, () => new SubscriptionVerifierRepository(http));
  container.register(TOKENS.ChefLookRepository, () => new ChefLookRepository(http));
  container.register(TOKENS.GameSessionRepository, () => new GameSessionRepository(http));
  container.register(TOKENS.GameCatalogRepository, () => new GameCatalogRepository(http));
  container.register(TOKENS.RandomId, () => randomUUID);
  container.register(TOKENS.UserProfileRepository, () => new UserProfileRepository(http));
  container.register(TOKENS.FeedbackRepository, () => new FeedbackRepository(http));
  container.register(TOKENS.AppVersionRepository, () => new AppVersionRepository(http, appBuild));
  container.register(
    TOKENS.LaunchCampaignRepository,
    () =>
      new LaunchCampaignRepository(
        http,
        kvStore,
        appBuild === null ? null : { platform: appBuild.platform, region: getLocales()[ValueConstants.zero]?.regionCode ?? null },
        (urls) => void Image.prefetch(urls),
      ),
  );
  container.register(TOKENS.AssistantTokenRepository, () => new AssistantTokenRepository(http));
  container.register(TOKENS.AssistantMessenger, () => new AssistantMessenger(http));
  container.register(TOKENS.FeatureFlagResolver, () => featureFlags);
};
