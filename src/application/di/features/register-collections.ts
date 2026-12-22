import type { Container } from '@core/di/container';
import { ValueConstants } from '@core/constants';
import { StoreStatus } from '@application/store/store-status';
import { TOKENS } from '@application/di/tokens';
import type { ApplicationStores } from '@application/di/application-stores';
import type { CollectionRepositoryInterface } from '@domain/collections/collection-repository-interface';
import { configureCollectionsStore } from '@application/collections/list/collections-store';
import { ListCollectionsUseCase } from '@application/collections/list/list-collections-use-case';
import { CreateCollectionUseCase } from '@application/collections/edit/create-collection-use-case';
import { RenameCollectionUseCase } from '@application/collections/edit/rename-collection-use-case';
import { DeleteCollectionUseCase } from '@application/collections/edit/delete-collection-use-case';
import { configureSaveToStore } from '@application/collections/filing/save-to-store';
import { ListCollectionChoicesUseCase } from '@application/collections/filing/list-collection-choices-use-case';
import { SetRecipeFiledUseCase } from '@application/collections/filing/set-recipe-filed-use-case';
import { configureCollectionPageStore } from '@application/collections/page/collection-page-store';
import { GetCollectionUseCase } from '@application/collections/page/get-collection-use-case';
import { ListCollectionRecipesUseCase } from '@application/collections/page/list-collection-recipes-use-case';

type CollectionStores = Pick<ApplicationStores, 'collectionsStore' | 'saveToStore' | 'collectionPageStore'>;

/**
 * Collections of saved recipes: the strip, the Save to sheet and the collection page.
 *
 * @remarks
 * - **Filing saves.** A filed recipe joins the saved set, so its bookmark fills everywhere.
 * - **The three stores follow each other**: a tick refreshes the strip's counts and the open page;
 *   a rename or delete reaches the open page; an unsave anywhere refreshes both, because the
 *   server takes an unsaved recipe out of every collection.
 */
export const registerCollections = (
  container: Container,
  recipes: Pick<ApplicationStores, 'savedRecipesStore'>,
): CollectionStores => {
  const repo = container.resolve<CollectionRepositoryInterface>(TOKENS.CollectionRepository);
  const collectionPageStore = configureCollectionPageStore({
    get: new GetCollectionUseCase(repo),
    recipes: new ListCollectionRecipesUseCase(repo),
    markSaved: (recipeIds) => {
      for (const id of recipeIds) recipes.savedRecipesStore.getState().addLocal(id);
    },
  });
  const collectionsStore = configureCollectionsStore({
    list: new ListCollectionsUseCase(repo),
    create: new CreateCollectionUseCase(repo),
    rename: new RenameCollectionUseCase(repo),
    remove: new DeleteCollectionUseCase(repo),
    onChanged: (collectionId, renamed) => collectionPageStore.getState().applyChange(collectionId, renamed),
  });
  const saveToStore = configureSaveToStore({
    choices: new ListCollectionChoicesUseCase(repo),
    setFiled: new SetRecipeFiledUseCase(repo),
    create: (rawName) => collectionsStore.getState().create(rawName),
    onFiled: (recipeId, collectionId, isFiled) => {
      if (isFiled) recipes.savedRecipesStore.getState().addLocal(recipeId);
      collectionsStore.getState().refreshIfLoaded();
      if (collectionPageStore.getState().collectionId === collectionId) void collectionPageStore.getState().open(collectionId);
    },
  });
  // A sign-out's clear() empties the set with the list reset — that is not an unsave.
  recipes.savedRecipesStore.subscribe((now, before) => {
    const isCleared = now.savedIds.size === ValueConstants.zero && now.saved.status === StoreStatus.Idle;
    if (isCleared || ![...before.savedIds].some((id) => !now.savedIds.has(id))) return;
    collectionsStore.getState().refreshIfLoaded();
    const openId = collectionPageStore.getState().collectionId;
    if (openId !== null) void collectionPageStore.getState().open(openId);
  });
  return { collectionsStore, saveToStore, collectionPageStore };
};
