import { fail, type Failure, Numbers, ok, type Result } from '@shared-kernel/core';
import type { AxiosHttpClient } from '@infrastructure/network/http/axios-http-client';
import type { FeedbackRepositoryInterface } from '@domain/feedback/feedback-repository-interface';
import type { FeedbackSubmission } from '@domain/feedback/feedback-submission';
import { toFeedbackRequestDto } from '@infrastructure/feedback/feedback-mapper';
import { ApiRoutes } from '@infrastructure/constants/api/api-routes';

/**
 * Implements `FeedbackRepositoryInterface` against the Recipely backend.
 * Sends a `POST /feedback` request with the AES-encrypted envelope managed
 * by `AxiosHttpClient`. The response body is ignored on success.
 */
export class FeedbackRepository implements FeedbackRepositoryInterface {
  constructor(private readonly http: AxiosHttpClient) {}

  async submitFeedback(input: FeedbackSubmission): Promise<Result<void, Failure>> {
    const result = await this.http.post(ApiRoutes.feedback, toFeedbackRequestDto(input));

    if (!result.ok) {
      return fail(result.failure);
    }

    return ok(void Numbers.zero);
  }
}
