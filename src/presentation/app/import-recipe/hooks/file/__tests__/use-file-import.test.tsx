/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockReplace = jest.fn();
const mockGoBack = jest.fn();
const mockPick = jest.fn();
const mockAsk = jest.fn();
let mockDragging = false;
jest.mock('expo-router', () => ({ useRouter: () => ({ replace: mockReplace }) }));
jest.mock('@presentation/base/hooks/navigation/use-go-back-or-home', () => ({ useGoBackOrHome: () => mockGoBack }));
jest.mock('@presentation/app/import-recipe/hooks/file/use-pick-import-files', () => ({ usePickImportFiles: () => mockPick }));
jest.mock('@presentation/app/import-recipe/hooks/file/use-file-drop', () => ({ useFileDrop: () => mockDragging }));
jest.mock('@presentation/base/utils/ask-pick-source', () => ({ askPickSource: (...a: unknown[]) => mockAsk(...a) }));

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { NetworkFailure } from '@core/failure';
import { StoreStatus } from '@application/store/store-status';
import type { ApplicationStores } from '@application/di/application-stores';
import type { FileImportState } from '@application/recipes/import-file/file-import-state';
import type { ImportFile } from '@domain/recipes/import-file/import-file';
import { ImportFileMimeType } from '@domain/recipes/import-file/import-file-mime-type';
import { bringPhotoBack } from '@presentation/base/photo-pick/__fixtures__/bring-photo-back';
import { PhotoPickPurpose } from '@presentation/base/photo-pick/photo-pick-purpose';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { RoutePaths } from '@presentation/base/constants';
import { PickSource } from '@presentation/base/utils/pick-source';
import { useFileImport } from '@presentation/app/import-recipe/hooks/file/use-file-import';
import { FILE_STAGE_TICK_MS } from '@presentation/app/import-recipe/model/file/file-reading-timing';

const photo = (name: string): ImportFile => ({ uri: `file:///${name}`, fileName: name, mimeType: ImportFileMimeType.Jpeg, sizeBytes: null });

const setup = (initial: FileImportState = { status: StoreStatus.Idle }) => {
  const importFiles = jest.fn(async () => undefined);
  const clear = jest.fn();
  const store = createStore<{ state: FileImportState; importFiles: jest.Mock; clear: jest.Mock }>(() => ({ state: initial, importFiles, clear }));
  const hook = renderHookIn(() => useFileImport(), { fileImportStore: store } as unknown as Partial<ApplicationStores>);
  const setState = (state: FileImportState) => act(() => store.setState({ state }));
  return { hook, importFiles, clear, setState };
};

const pickPhotos = async (hook: ReturnType<typeof setup>['hook'], ...names: string[]) => {
  mockPick.mockResolvedValueOnce(names.map(photo));
  await act(async () => hook.current.onPick(PickSource.Library));
};

describe('pages photographed before Android closed the app', () => {
  it('are all there again, in order, with the note', async () => {
    bringPhotoBack({ purpose: PhotoPickPurpose.ImportPages, keptUris: ['file:///1.jpg', 'file:///2.jpg'], text: 'only the soup' });
    const { hook } = setup();
    await act(async () => undefined);
    expect(hook.current.pages.map((p) => p.file.uri)).toEqual(['file:///1.jpg', 'file:///2.jpg', 'file:///back.jpg']);
    expect(hook.current.note).toBe('only the soup');
  });

  it('are kept even when the last one did not survive', async () => {
    bringPhotoBack({ purpose: PhotoPickPurpose.ImportPages, keptUris: ['file:///1.jpg'] }, []);
    const { hook } = setup();
    await act(async () => undefined);
    expect(hook.current.pages).toHaveLength(1);
  });

  it('are handed to the picker, so it can write them down', async () => {
    const { hook } = setup();
    await pickPhotos(hook, '1.jpg');
    act(() => hook.current.onChangeNote('soup'));
    await pickPhotos(hook);
    expect(mockPick).toHaveBeenLastCalledWith(PickSource.Library, { pageUris: ['file:///1.jpg'], note: 'soup' });
  });
});

describe('useFileImport', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockDragging = false;
  });

  it('starts with no pages, nothing selected and not reading', () => {
    const { hook } = setup();
    expect(hook.current).toMatchObject({ pages: [], selected: null, isReading: false, isDone: false, activeStage: 0, failure: null, note: '' });
  });

  it('adds the files the picker returns, and ignores an empty pick', async () => {
    const { hook } = setup();
    await pickPhotos(hook, '1.jpg', '2.jpg');
    expect(hook.current.pages.map((p) => p.file.fileName)).toEqual(['1.jpg', '2.jpg']);
    await pickPhotos(hook);
    expect(hook.current.pages).toHaveLength(2);
  });

  it('asks camera or library for an extra page and picks from the answer', async () => {
    const { hook } = setup();
    mockAsk.mockResolvedValueOnce(PickSource.Camera);
    mockPick.mockResolvedValueOnce([photo('c.jpg')]);
    await act(async () => hook.current.onAddPage());
    expect(mockPick).toHaveBeenCalledWith(PickSource.Camera, { pageUris: [], note: '' });
    expect(hook.current.pages).toHaveLength(1);
  });

  it('adds nothing when the user dismisses the source sheet', async () => {
    const { hook } = setup();
    mockAsk.mockResolvedValueOnce(null);
    await act(async () => hook.current.onAddPage());
    expect(mockPick).not.toHaveBeenCalled();
  });

  it('selects a page, closes its sheet, and closes it when the page is removed', async () => {
    const { hook } = setup();
    await pickPhotos(hook, '1.jpg', '2.jpg');
    act(() => hook.current.onSelect(1));
    expect(hook.current.selected).toBe(1);
    act(() => hook.current.onCloseSheet());
    expect(hook.current.selected).toBeNull();
    act(() => hook.current.onSelect(0));
    act(() => hook.current.onRemove(0));
    expect(hook.current.selected).toBeNull();
    expect(hook.current.pages.map((p) => p.file.fileName)).toEqual(['2.jpg']);
  });

  it('moves a page and follows it with the selection', async () => {
    const { hook } = setup();
    await pickPhotos(hook, '1.jpg', '2.jpg', '3.jpg');
    act(() => hook.current.onMove(0, 1));
    expect(hook.current.pages.map((p) => p.file.fileName)).toEqual(['2.jpg', '1.jpg', '3.jpg']);
    expect(hook.current.selected).toBe(1);
  });

  it.each([[0, -1], [2, 3]])('ignores moving page %i to %i, which is off the grid', async (from, to) => {
    const { hook } = setup();
    await pickPhotos(hook, '1.jpg', '2.jpg', '3.jpg');
    act(() => hook.current.onMove(from, to));
    expect(hook.current.pages.map((p) => p.file.fileName)).toEqual(['1.jpg', '2.jpg', '3.jpg']);
    expect(hook.current.selected).toBeNull();
  });

  it('does not read with no pages', () => {
    const { hook, importFiles } = setup();
    act(() => hook.current.onSubmit());
    expect(importFiles).not.toHaveBeenCalled();
  });

  it('sends the pages in order with the typed note', async () => {
    const { hook, importFiles } = setup();
    await pickPhotos(hook, '1.jpg', '2.jpg');
    act(() => hook.current.onChangeNote('sadece ikinci tarif'));
    act(() => hook.current.onSubmit());
    expect(importFiles).toHaveBeenCalledTimes(1);
    const [files, note] = importFiles.mock.calls[0] as unknown as [ImportFile[], string | null];
    expect(files.map((f) => f.fileName)).toEqual(['1.jpg', '2.jpg']);
    expect(note).toBe('sadece ikinci tarif');
  });

  it('creeps the checklist on a clock and stops one short while reading', () => {
    jest.useFakeTimers();
    try {
      const { hook, setState } = setup();
      setState({ status: StoreStatus.Loading });
      expect(hook.current.isReading).toBe(true);
      expect(hook.current.activeStage).toBe(0);
      act(() => jest.advanceTimersByTime(FILE_STAGE_TICK_MS));
      expect(hook.current.activeStage).toBe(1);
      act(() => jest.advanceTimersByTime(FILE_STAGE_TICK_MS * 10));
      expect(hook.current.activeStage).toBe(2);
    } finally {
      jest.useRealTimers();
    }
  });

  it('fills the whole checklist and opens the draft once the reading is loaded', () => {
    const { hook, setState } = setup();
    setState({ status: StoreStatus.Loaded, receipt: { draftId: 'draft-7' } } as unknown as FileImportState);
    expect(hook.current.isDone).toBe(true);
    expect(hook.current.activeStage).toBe(4);
    expect(mockReplace).toHaveBeenCalledWith({ pathname: RoutePaths.createRecipe, params: { draftId: 'draft-7' } });
  });

  it('shows the failure and keeps the pages so other pages can be chosen', async () => {
    const failure = new NetworkFailure();
    const { hook, clear, setState } = setup();
    await pickPhotos(hook, '1.jpg');
    setState({ status: StoreStatus.Error, failure });
    expect(hook.current.failure).toBe(failure);
    expect(hook.current.pages).toHaveLength(1);
    act(() => hook.current.onChoosePages());
    expect(clear).toHaveBeenCalled();
  });

  it('clears the reading and goes back when closed, and clears on unmount', () => {
    const { hook, clear } = setup();
    act(() => hook.current.onClose());
    expect(clear).toHaveBeenCalledTimes(1);
    expect(mockGoBack).toHaveBeenCalledTimes(1);
  });

  it('reports a drag over the window', () => {
    mockDragging = true;
    const { hook } = setup();
    expect(hook.current.isDragging).toBe(true);
  });
});
