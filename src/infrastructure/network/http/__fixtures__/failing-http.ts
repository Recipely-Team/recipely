import { fail, type Failure } from '@shared-kernel/core';
import { NetworkFailure } from '@core/failure';
import type { AxiosHttpClient } from '@infrastructure/network/http/axios-http-client';
import { withHttpVerbs } from '@infrastructure/network/http/__fixtures__/with-http-verbs';

/** An HTTP client double whose every verb answers one failure (an offline phone unless told otherwise). */
export const failingHttp = (failure: Failure = new NetworkFailure('offline')): AxiosHttpClient =>
  withHttpVerbs(() => Promise.resolve(fail(failure)));
