import { useCallback, useEffect, useState } from 'react';
import { useStore } from 'zustand';
import { useRouter } from 'expo-router';
import { StoreStatus } from '@application/store/store-status';
import { Chars, type Failure, Numbers } from '@shared-kernel/core';
import { toPhotoNote } from '@domain/common/photo-note';
import { useAssistantPhotoNote } from '@presentation/base/hooks/assistant/actions/use-assistant-photo-note';
import { useStores } from '@presentation/bootstrap/use-stores';
import { RoutePaths } from '@presentation/base/constants';
import { useGoBackOrHome } from '@presentation/base/hooks/navigation/use-go-back-or-home';
import { askPickSource } from '@presentation/base/utils/ask-pick-source';
import type { PickSource } from '@presentation/base/utils/pick-source';
import { useTranslations } from '@presentation/i18n';
import { useFilePages } from '@presentation/app/import-recipe/hooks/file/use-file-pages';
import { usePickImportFiles } from '@presentation/app/import-recipe/hooks/file/use-pick-import-files';
import { shrinkToPages } from '@presentation/app/import-recipe/model/file/shrink-to-pages';
import { toImportPages } from '@presentation/app/import-recipe/model/file/to-import-pages';
import { useRecoveredPhotos } from '@presentation/base/hooks/photo-pick/use-recovered-photos';
import { PhotoPickPurpose } from '@presentation/base/photo-pick/photo-pick-purpose';
import { useFileDrop } from '@presentation/app/import-recipe/hooks/file/use-file-drop';
import { FILE_STAGE_KEYS } from '@presentation/app/import-recipe/model/file/file-stage-keys';
import { FILE_STAGE_TICK_MS } from '@presentation/app/import-recipe/model/file/file-reading-timing';
import type { FilePage } from '@presentation/app/import-recipe/model/file/file-page';

interface UseFileImportResult {
  pages: readonly FilePage[];
  /** Why the last pick did not all get in — shown above the grid. */
  pickFailure: Failure | null;
  isPdf: boolean;
  isFull: boolean;
  /** The optional note read with the pages ("only the second recipe"). */
  note: string;
  onChangeNote: (note: string) => void;
  /** True while a file is being dragged over the window (web). */
  isDragging: boolean;
  /** The page whose sheet is open, or null. */
  selected: number | null;
  /** True from the tap on "Read recipe" until the draft opens. */
  isReading: boolean;
  isDone: boolean;
  /** 0..stage count — how far the reading checklist has filled. */
  activeStage: number;
  /** Why the reading failed, or null. */
  failure: Failure | null;
  onPick: (source: PickSource) => void;
  /** Asks camera-or-library (the phone) and adds what comes back. */
  onAddPage: () => void;
  onSelect: (index: number) => void;
  onCloseSheet: () => void;
  onMove: (from: number, to: number) => void;
  onRemove: (index: number) => void;
  onSubmit: () => void;
  /** Back to the picker with the same pages, after a failed reading. */
  onChoosePages: () => void;
  onClose: () => void;
}

const STAGE_COUNT = FILE_STAGE_KEYS.length;

/**
 * Drives the file import: pick the pages, read them, open the draft.
 *
 * @remarks
 * - **The pages outlive a failed reading.** "Choose other pages" returns to
 *   the picker with the batch as it was, so a blurry third page is replaced
 *   rather than the whole recipe photographed again.
 * - **The checklist creeps, it does not report.** The server answers once, at
 *   the end; the list walks on a clock and stops one short of the last stage
 *   until the draft exists.
 * - **Leaving is not cancelling.** A reading the user walked away from still
 *   becomes a draft on the server; only this screen's copy of the answer is
 *   dropped, so it cannot navigate from behind whatever they opened next.
 */
export const useFileImport = (): UseFileImportResult => {
  const t = useTranslations();
  const router = useRouter();
  const goBackOrHome = useGoBackOrHome();
  const { fileImportStore } = useStores();
  const state = useStore(fileImportStore, (s) => s.state);
  const pages = useFilePages();
  const pick = usePickImportFiles();
  const isDragging = useFileDrop(pages.add);
  const [selected, setSelected] = useState<number | null>(null);
  const [note, setNote] = useState<string>(Chars.empty);
  useAssistantPhotoNote(setNote);
  // Tagged with whether a read is running: a new read starts its stages from the first.
  const [stage, setStage] = useState({ isReading: false, ticks: Numbers.zero });

  const isReading = state.status === StoreStatus.Loading;
  const draftId = state.status === StoreStatus.Loaded ? state.receipt.draftId : null;

  useEffect(() => () => fileImportStore.getState().clear(), [fileImportStore]);

  if (stage.isReading !== isReading) setStage({ isReading, ticks: Numbers.zero });
  const ticks = stage.isReading === isReading ? stage.ticks : Numbers.zero;

  useEffect(() => {
    if (!isReading) return;
    const tick = setInterval(
      () => setStage((current) => ({ ...current, ticks: current.ticks + Numbers.one })),
      FILE_STAGE_TICK_MS,
    );
    return () => clearInterval(tick);
  }, [isReading]);

  useEffect(() => {
    if (draftId === null) return;
    router.replace({ pathname: RoutePaths.createRecipe, params: { draftId } });
  }, [draftId, router]);

  const { add, remove, move, pages: held, isPdf } = pages;
  const onPick = useCallback(
    (source: PickSource): void => {
      const pageUris = isPdf ? [] : held.map((page) => page.file.uri);
      void pick(source, { pageUris, note }).then((files) => {
        if (files.length > Numbers.zero) add(files);
      });
    },
    [pick, add, held, isPdf, note],
  );
  useRecoveredPhotos(PhotoPickPurpose.ImportPages, null, ({ note: saved, photos }) => {
    setNote(saved.text);
    void shrinkToPages(photos).then((files) => add([...toImportPages(saved.keptUris), ...files]));
  });

  const onAddPage = useCallback((): void => {
    void askPickSource(t.fileImport.addSheet).then((source) => {
      if (source !== null) onPick(source);
    });
  }, [onPick, t]);

  const onRemove = useCallback(
    (index: number): void => {
      setSelected(null);
      remove(index);
    },
    [remove],
  );

  const onMove = useCallback(
    (from: number, to: number): void => {
      if (to < Numbers.zero || to >= pages.pages.length) return;
      move(from, to);
      setSelected(to);
    },
    [move, pages.pages.length],
  );

  const onSubmit = useCallback((): void => {
    if (pages.pages.length === Numbers.zero) return;
    void fileImportStore.getState().importFiles(pages.pages.map((page) => page.file), toPhotoNote(note));
  }, [fileImportStore, pages.pages, note]);

  const onChoosePages = useCallback(() => fileImportStore.getState().clear(), [fileImportStore]);

  const onClose = useCallback((): void => {
    fileImportStore.getState().clear();
    goBackOrHome();
  }, [fileImportStore, goBackOrHome]);

  const isDone = draftId !== null;
  const creeping = Math.min(STAGE_COUNT - Numbers.two, ticks);
  return {
    pages: pages.pages,
    pickFailure: pages.failure,
    isPdf: pages.isPdf,
    isFull: pages.isFull,
    note,
    onChangeNote: setNote,
    isDragging,
    selected,
    isReading,
    isDone,
    activeStage: isDone ? STAGE_COUNT : creeping,
    failure: state.status === StoreStatus.Error ? state.failure : null,
    onPick,
    onAddPage,
    onSelect: setSelected,
    onCloseSheet: () => setSelected(null),
    onMove,
    onRemove,
    onSubmit,
    onChoosePages,
    onClose,
  };
};
