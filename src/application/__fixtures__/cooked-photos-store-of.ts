import type { StoreApi } from 'zustand/vanilla';
import type { CookedPhotosStore } from '@application/cooked-photos/cooked-photos-store-contract';
import { configureCookedPhotosStore } from '@application/cooked-photos/cooked-photos-store';
import { ListCookedPhotosUseCase } from '@application/cooked-photos/list-cooked-photos-use-case';
import { AddCookedPhotoUseCase } from '@application/cooked-photos/add-cooked-photo-use-case';
import { RemoveCookedPhotoUseCase } from '@application/cooked-photos/remove-cooked-photo-use-case';
import { ReportCookedPhotoUseCase } from '@application/cooked-photos/report-cooked-photo-use-case';
import type { CookedPhotoRepositoryInterface } from '@domain/cooked-photos/cooked-photo-repository-interface';

/**
 * The real cooked photos store over a repository the test supplies. Without one
 * the flag is off, which is the render harness's default: nothing is drawn.
 */
export const cookedPhotosStoreOf = (repo?: CookedPhotoRepositoryInterface): StoreApi<CookedPhotosStore> => {
  const port = repo ?? ({} as CookedPhotoRepositoryInterface);
  return configureCookedPhotosStore({
    isEnabled: async () => repo !== undefined,
    list: new ListCookedPhotosUseCase(port),
    add: new AddCookedPhotoUseCase(port),
    remove: new RemoveCookedPhotoUseCase(port),
    report: new ReportCookedPhotoUseCase(port),
  });
};
