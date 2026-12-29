import { NetworkFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import { PageSizes } from '@application/config/page-sizes';
import { RenameCollectionUseCase } from '@application/collections/edit/rename-collection-use-case';
import { ListInstagramMediaUseCase } from '@application/instagram/rules/list-instagram-media-use-case';
import { BuildPlanShoppingListUseCase } from '@application/meal-plan/read/build-plan-shopping-list-use-case';
import { AddMealPlanEntryUseCase } from '@application/meal-plan/write/add-meal-plan-entry-use-case';
import { ListNotificationsUseCase } from '@application/notifications/list/list-notifications-use-case';
import { readRemindersChoice } from '@application/notifications/reminders/read-reminders-choice';
import { RemoveRecipeMediaUseCase } from '@application/recipes/photos/remove-recipe-media-use-case';
import type { RemoveRecipeCoverUseCase } from '@application/recipes/photos/remove-recipe-cover-use-case';
import type { RemoveRecipePhotoUseCase } from '@application/recipes/photos/remove-recipe-photo-use-case';
import { AddShoppingItemUseCase } from '@application/shopping/write/add-shopping-item-use-case';
import { FakePreferenceStore } from '@application/__fixtures__/fake-preference-store';
import type { CollectionRepositoryInterface } from '@domain/collections/collection-repository-interface';
import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import { Servings } from '@domain/diary/entry/servings';
import { MealSlot } from '@domain/diary/meal-slot';
import type { InstagramRepositoryInterface } from '@domain/instagram/instagram-repository-interface';
import type { MealPlanRepositoryInterface } from '@domain/meal-plan/meal-plan-repository-interface';
import type { NotificationRepositoryInterface } from '@domain/notifications/notification-repository-interface';
import { RemindersChoice } from '@domain/notifications/reminders/reminders-choice';
import { MediaType } from '@domain/recipes/media/media-type';
import type { ShoppingListRepositoryInterface } from '@domain/shopping/shopping-list-repository-interface';
import type { PreferenceStoreInterface } from '@domain/storage/preference-store-interface';
import { PreferenceSlot } from '@domain/storage/preference-slot';

/** Hand-written repositories that record what they were asked and answer what the test says. */
const recording = <T extends object>(methods: Partial<Record<keyof T, (...args: never[]) => unknown>>) => {
  const calls: { method: string; args: unknown[] }[] = [];
  const repo = new Proxy({}, {
    get: (_target, method: string) => (...args: unknown[]) => {
      calls.push({ method, args });
      const answer = (methods as Record<string, (...a: unknown[]) => unknown>)[method];
      if (answer === undefined) throw new Error(`unexpected call to ${method}`);
      return Promise.resolve(answer(...args));
    },
  }) as T;
  return { repo, calls };
};

const offline = new NetworkFailure('offline');

describe('RenameCollectionUseCase', () => {
  it('refuses a blank name before bothering the server', async () => {
    const { repo, calls } = recording<CollectionRepositoryInterface>({});

    const result = await new RenameCollectionUseCase(repo).execute('c1', '   ');

    expect(result.ok).toBe(false);
    expect(calls).toEqual([]);
  });
});

describe('ListInstagramMediaUseCase', () => {
  const pageOf = (page: number, hasMore: boolean) => ok({ items: [], total: 40, page, pageSize: PageSizes.instagramMedia, hasMore });

  it('passes a failed page through untouched', async () => {
    const { repo } = recording<InstagramRepositoryInterface>({ listMedia: () => fail(offline) });

    expect(await new ListInstagramMediaUseCase(repo).execute(1)).toEqual(fail(offline));
  });

  it('keeps asking for more while the server has more and the cap is not reached', async () => {
    const { repo } = recording<InstagramRepositoryInterface>({ listMedia: () => pageOf(1, true) });

    const result = await new ListInstagramMediaUseCase(repo).execute(1);

    expect(result.ok && result.value.hasMore).toBe(true);
  });

  it('says the last page the server serves is the last, whatever it claims', async () => {
    const { repo } = recording<InstagramRepositoryInterface>({ listMedia: () => pageOf(20, true) });

    const result = await new ListInstagramMediaUseCase(repo).execute(20);

    expect(result.ok && result.value.hasMore).toBe(false);
  });
});

describe('BuildPlanShoppingListUseCase', () => {
  it('passes a failed read of the week through', async () => {
    const { repo } = recording<MealPlanRepositoryInterface>({ ingredients: () => fail(offline) });

    expect(await new BuildPlanShoppingListUseCase(repo).execute(CalendarDate.of(2026, 12, 24))).toEqual(fail(offline));
  });

  it('merges the same ingredient from two planned recipes into one line', async () => {
    const planned = (recipeId: string) => ({ recipeId, recipeName: recipeId, plannedServings: 2, recipeServings: 2, ingredients: ['2 eggs'] });
    const { repo } = recording<MealPlanRepositoryInterface>({ ingredients: () => ok([planned('a'), planned('b')]) });

    const result = await new BuildPlanShoppingListUseCase(repo).execute(CalendarDate.of(2026, 12, 24));

    expect(result.ok && result.value.linesFor(1).length).toBe(1);
  });
});

describe('AddMealPlanEntryUseCase', () => {
  const entry = (date: CalendarDate) => ({ date, meal: MealSlot.Dinner, recipeId: 'r1', servings: Servings.one() });

  it('refuses a day that has already passed without asking the server', async () => {
    const { repo, calls } = recording<MealPlanRepositoryInterface>({});

    const result = await new AddMealPlanEntryUseCase(repo).execute(entry(CalendarDate.of(2026, 12, 23)), CalendarDate.of(2026, 12, 24));

    expect(result.ok).toBe(false);
    expect(calls).toEqual([]);
  });

  it('plans today and any later day', async () => {
    const { repo, calls } = recording<MealPlanRepositoryInterface>({ add: () => fail(offline) });

    await new AddMealPlanEntryUseCase(repo).execute(entry(CalendarDate.of(2026, 12, 24)), CalendarDate.of(2026, 12, 24));

    expect(calls.map((c) => c.method)).toEqual(['add']);
  });
});

describe('ListNotificationsUseCase', () => {
  const emptyList = ok({ items: [], total: 0, page: 1, pageSize: PageSizes.notifications, hasMore: false, unreadCount: 0 });

  it.each([
    ['the first page when none is named', undefined, 1],
    ['the page it is given', { page: 3 }, 3],
  ])('asks for %s, at the feed page size', async (_name, input, page) => {
    const { repo, calls } = recording<NotificationRepositoryInterface>({ list: () => emptyList });

    await (input === undefined ? new ListNotificationsUseCase(repo).execute() : new ListNotificationsUseCase(repo).execute(input));

    expect(calls[0]?.args).toEqual([page, PageSizes.notifications]);
  });
});

describe('readRemindersChoice', () => {
  it('reads the stored yes and no', async () => {
    const prefs = new FakePreferenceStore();
    prefs.seed(PreferenceSlot.RemindersChoice, RemindersChoice.On);
    expect(await readRemindersChoice(prefs)).toBe(RemindersChoice.On);

    prefs.seed(PreferenceSlot.RemindersChoice, RemindersChoice.Off);
    expect(await readRemindersChoice(prefs)).toBe(RemindersChoice.Off);
  });

  it.each([['never asked', null], ['a value this build does not know', 'maybe']])('reads %s as no answer', async (_name, stored) => {
    const prefs = new FakePreferenceStore();
    if (stored !== null) prefs.seed(PreferenceSlot.RemindersChoice, stored);

    expect(await readRemindersChoice(prefs)).toBeNull();
  });

  it('reads an unreadable store as no answer rather than a refusal', async () => {
    const broken: PreferenceStoreInterface = { get: async () => fail(offline), set: async () => ok(undefined) };

    expect(await readRemindersChoice(broken)).toBeNull();
  });
});

describe('RemoveRecipeMediaUseCase when the photo cannot be removed', () => {
  it('hands the failure back so the screen can say so', async () => {
    const removePhoto = { execute: async () => fail(offline) } as unknown as RemoveRecipePhotoUseCase;
    const removeCover = { execute: async () => ok({ image: '', removedMediaIds: [] }) } as unknown as RemoveRecipeCoverUseCase;

    const result = await new RemoveRecipeMediaUseCase(removePhoto, removeCover).execute('r1', null, { id: 'm1', type: MediaType.Image, url: 'https://x.test/p.jpg' });

    expect(result).toEqual(fail(offline));
  });
});

describe('AddShoppingItemUseCase', () => {
  it('adds a line that reads as a heading as written, rather than dropping it', async () => {
    const { repo, calls } = recording<ShoppingListRepositoryInterface>({ add: () => ok({ items: [], added: 1, merged: 0 }) });

    await new AddShoppingItemUseCase(repo).execute('  Sos için:  ');

    expect(calls[0]?.args).toEqual([[{ label: 'Sos için:', quantity: null, unit: null, recipeId: null, recipeName: null }]]);
  });
});
