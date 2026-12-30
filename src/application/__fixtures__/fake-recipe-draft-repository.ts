import type { FakeRecipeDraftRepositoryConfig } from "@application/__fixtures__/fake-recipe-draft-repository-config";
import type { ListDraftsCall } from "@application/__fixtures__/list-drafts-call";
import { fail, type Failure, Numbers, ok, type Result } from '@shared-kernel/core';
import { UnknownFailure } from '@core/failure';
import type { RecipeDraft } from "@domain/drafts/recipe-draft";
import type { RecipeDraftRepositoryInterface } from "@domain/drafts/recipe-draft-repository-interface";
import type { UpsertDraftInput } from "@domain/drafts/upsert-draft-input";
import type { Page } from '@domain/common/page';

/**
 * In-memory test double for `RecipeDraftRepositoryInterface`. Returns pre-configured
 * `Result` values and records call arguments / counts so tests can assert on
 * invocation details without a spy framework.
 */
export class FakeRecipeDraftRepository implements RecipeDraftRepositoryInterface {
  lastListCall: ListDraftsCall | null = null;
  listCallCount = Numbers.zero;
  getLatestCallCount = Numbers.zero;
  lastGetDraftId: string | null = null;
  getDraftCallCount = Numbers.zero;
  lastUpsertInput: UpsertDraftInput | null = null;
  upsertCallCount = Numbers.zero;
  lastDeleteId: string | null = null;
  deleteCallCount = Numbers.zero;

  constructor(private readonly config: FakeRecipeDraftRepositoryConfig = {}) {}

  listDrafts(
    page: number,
    pageSize: number,
  ): Promise<Result<Page<RecipeDraft>, Failure>> {
    this.lastListCall = { page, pageSize };
    this.listCallCount++;
    return Promise.resolve(
      this.config.listDraftsResult ??
        fail(new UnknownFailure("not configured")),
    );
  }

  getLatestDraft(): Promise<Result<RecipeDraft | null, Failure>> {
    this.getLatestCallCount++;
    return Promise.resolve(this.config.getLatestDraftResult ?? ok(null));
  }

  getDraft(id: string): Promise<Result<RecipeDraft, Failure>> {
    this.lastGetDraftId = id;
    this.getDraftCallCount++;
    return Promise.resolve(
      this.config.getDraftResult ?? fail(new UnknownFailure("not configured")),
    );
  }

  upsertDraft(input: UpsertDraftInput): Promise<Result<RecipeDraft, Failure>> {
    this.lastUpsertInput = input;
    this.upsertCallCount++;
    return Promise.resolve(
      this.config.upsertDraftResult ??
        fail(new UnknownFailure("not configured")),
    );
  }

  deleteDraft(id: string): Promise<Result<void, Failure>> {
    this.lastDeleteId = id;
    this.deleteCallCount++;
    return Promise.resolve(this.config.deleteDraftResult ?? ok(undefined));
  }
}
