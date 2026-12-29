/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockRouter = { replace: jest.fn(), back: jest.fn(), canGoBack: jest.fn(() => true) };
const mockRequestPermissions = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
jest.mock('@presentation/base/errors/failure-reporter', () => ({ FailureReporter: { report: jest.fn(), trail: jest.fn() } }));
jest.mock('@application/notifications/get-notification-service', () => ({ getNotificationService: () => ({ requestPermissions: mockRequestPermissions }) }));
jest.mock('@application/notifications/ensure-push-registration', () => ({ ensurePushRegistration: jest.fn() }));
jest.mock('@presentation/base/feedback/show-toast', () => ({ showWarningToast: jest.fn() }));

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { NetworkFailure } from '@core/failure';
import type { ApplicationStores } from '@application/di/application-stores';
import type { ImportJobState } from '@application/recipes/import/import-job-state';
import { ImportJobStatus } from '@domain/recipes/import/import-job-status';
import { SourcePlatform } from '@domain/recipes/provenance/source-platform';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { showWarningToast } from '@presentation/base/feedback/show-toast';
import { RoutePaths } from '@presentation/base/constants';
import { en } from '@presentation/i18n/locales/en';
import { useImportRecipe } from '@presentation/app/import-recipe/hooks/use-import-recipe';

const REEL = 'https://www.instagram.com/reel/abc/';
const PAGE = 'https://www.example.com/recipes/menemen';

const job = (status: ImportJobStatus, extra: Record<string, unknown> = {}) =>
  ({ status: 'loaded', job: { id: 'job-1', status, draftId: null, errorKey: null, queuePosition: null, ...extra } }) as unknown as ImportJobState;

const setup = (url: string | undefined, initial: ImportJobState = { status: 'idle' } as ImportJobState) => {
  const startImport = jest.fn(async () => undefined);
  const importJobStore = createStore(() => ({ state: initial, startImport, refreshJob: jest.fn(async () => undefined), clear: jest.fn() }));
  const hook = renderHookIn(() => useImportRecipe(url), { importJobStore } as unknown as Partial<ApplicationStores>);
  return { hook, startImport, importJobStore };
};

describe('useImportRecipe states', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRouter.canGoBack.mockReturnValue(true);
  });

  it('retries nothing when there is no link to retry', () => {
    const { hook, startImport } = setup(undefined);
    act(() => hook.current.onRetry());
    expect(startImport).not.toHaveBeenCalled();
  });

  it('queues a pasted link and treats it as the screen link from then on', () => {
    const { hook, startImport } = setup(undefined);
    expect(hook.current.isAwaitingLink).toBe(true);
    act(() => hook.current.onSubmitLink(REEL));
    expect(startImport).toHaveBeenCalledWith(REEL);
    expect(hook.current.isAwaitingLink).toBe(false);
    act(() => hook.current.onRetry());
    expect(startImport).toHaveBeenCalledTimes(2);
  });

  it('shows a failed job through the same failure as a failed request, with the backend code', () => {
    const { hook } = setup(REEL, job(ImportJobStatus.Failed, { errorKey: 'import.unsupported' }));
    expect(hook.current.failure?.messageKey).toBe('import.unsupported');
  });

  it('shows a failed job that carries no backend code as a plain failure', () => {
    const { hook } = setup(REEL, job(ImportJobStatus.Failed));
    expect(hook.current.failure).not.toBeNull();
    expect(hook.current.failure?.messageKey).toBeUndefined();
  });

  it('shows the request failure when the job could not be queued', () => {
    const failure = new NetworkFailure();
    const { hook } = setup(REEL, { status: 'error', failure } as unknown as ImportJobState);
    expect(hook.current.failure).toBe(failure);
  });

  it('opens the draft in the editor when the finished job names one', () => {
    const { hook } = setup(REEL, job(ImportJobStatus.Done, { draftId: 'draft-9' }));
    act(() => hook.current.onPrimary());
    expect(mockRouter.replace).toHaveBeenCalledWith({ pathname: RoutePaths.createRecipe, params: { draftId: 'draft-9' } });
  });

  it('uses the web checklist and a Cancel button for a web page link', () => {
    const { hook } = setup(PAGE);
    expect(hook.current.platform).toBe(SourcePlatform.Web);
    expect(hook.current.host).toContain('example.com');
    expect(hook.current.stageCount).toBeLessThan(4);
    act(() => hook.current.onPrimary());
    expect(mockRouter.back).toHaveBeenCalledTimes(1);
  });

  it('asks to be notified for a video link instead of closing straight away', async () => {
    mockRequestPermissions.mockResolvedValue(true);
    const { hook } = setup(REEL);
    await act(async () => hook.current.onPrimary());
    expect(mockRequestPermissions).toHaveBeenCalled();
  });

  it('warns that notifications are blocked when asking for permission throws', async () => {
    mockRequestPermissions.mockRejectedValue(new Error('denied'));
    const { hook } = setup(REEL);
    await act(async () => hook.current.onNotifyMe());
    expect(showWarningToast).toHaveBeenCalledWith(en.importRecipe.notifyBlocked);
    expect(mockRouter.back).toHaveBeenCalled();
  });

  it('keeps Instagram and an empty host while the link is not a recognised one', () => {
    const { hook } = setup('not a link');
    expect(hook.current.platform).toBe(SourcePlatform.Instagram);
    expect(hook.current.host).toBe('');
  });
});
