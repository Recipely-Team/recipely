import type { Container } from '@core/di/container';
import { TOKENS } from '@application/di/tokens';
import type { ApplicationStores } from '@application/di/application-stores';
import type { FeatureFlagResolver } from '@application/config/feature-flag-resolver';
import { FeatureFlagName } from '@application/config/feature-flag-name';
import { configureCookedPhotosStore } from '@application/cooked-photos/cooked-photos-store';
import { ListCookedPhotosUseCase } from '@application/cooked-photos/list-cooked-photos-use-case';
import { AddCookedPhotoUseCase } from '@application/cooked-photos/add-cooked-photo-use-case';
import { RemoveCookedPhotoUseCase } from '@application/cooked-photos/remove-cooked-photo-use-case';
import { ReportCookedPhotoUseCase } from '@application/cooked-photos/report-cooked-photo-use-case';
import type { CookedPhotoRepositoryInterface } from '@domain/cooked-photos/cooked-photo-repository-interface';

/** **Cooked photos composition** — "I cooked this" photos, gated by the `cookedPhotos` flag. */
export const registerCookedPhotos = (container: Container): Pick<ApplicationStores, 'cookedPhotosStore'> => {
  const repo = container.resolve<CookedPhotoRepositoryInterface>(TOKENS.CookedPhotoRepository);
  const featureFlags = container.resolve<FeatureFlagResolver>(TOKENS.FeatureFlagResolver);
  const cookedPhotosStore = configureCookedPhotosStore({
    isEnabled: () => featureFlags.isOn(FeatureFlagName.CookedPhotos),
    list: new ListCookedPhotosUseCase(repo),
    add: new AddCookedPhotoUseCase(repo),
    remove: new RemoveCookedPhotoUseCase(repo),
    report: new ReportCookedPhotoUseCase(repo),
  });
  return { cookedPhotosStore };
};
