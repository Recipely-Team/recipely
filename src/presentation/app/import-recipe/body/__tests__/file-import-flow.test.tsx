/**
 * The file import flow: the picker, the reading screen, the finished state and
 * a failure with a retry, depending on what the hook says.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn() }), usePathname: () => '/import-recipe' }));
let mockVm: Record<string, unknown>;
jest.mock('@presentation/app/import-recipe/hooks/file/use-file-import', () => ({ useFileImport: () => mockVm }));

import { NetworkFailure } from '@core/failure';
import { FileImportFlow } from '@presentation/app/import-recipe/body/file/file-import-flow';
import { FileReadingView } from '@presentation/app/import-recipe/body/file/file-reading-view';
import { pressByLabel, pressByText, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const page = (n: number, mimeType = 'image/jpeg') => ({ key: `p${n}`, file: { uri: `file:///p${n}`, fileName: `p${n}`, mimeType, sizeBytes: 1 } });
const vmOf = (over: Record<string, unknown> = {}) => ({
  pages: [], pickFailure: null, isPdf: false, isFull: false, note: '', onChangeNote: jest.fn(), isDragging: false, selected: null,
  isReading: false, isDone: false, activeStage: 0, failure: null, onPick: jest.fn(), onAddPage: jest.fn(), onSelect: jest.fn(),
  onCloseSheet: jest.fn(), onMove: jest.fn(), onRemove: jest.fn(), onSubmit: jest.fn(), onChoosePages: jest.fn(), onClose: jest.fn(), ...over,
});
const show = (over: Record<string, unknown> = {}) => {
  mockVm = vmOf(over);
  return { vm: mockVm as ReturnType<typeof vmOf>, ...renderComponent(<FileImportFlow />) };
};

describe('FileImportFlow', () => {
  it('starts on the picker', () => {
    const { root } = show();

    expect(textContent(root)).toContain(t().fileImport.camera);
  });

  it('shows the reading screen for a single photo, then the finished state', () => {
    const reading = show({ isReading: true, pages: [page(1)], activeStage: 1 });
    expect(textContent(reading.root).join(' ')).toContain(t().fileImport.yourPhoto);

    const done = show({ isDone: true, pages: [page(1), page(2)], activeStage: 4 });
    expect(textContent(done.root)).toContain(t().importRecipe.ready);
  });

  it('names a PDF and several photos differently while reading', () => {
    expect(textContent(show({ isReading: true, isPdf: true, pages: [page(1, 'application/pdf')] }).root).join(' ')).toContain(t().fileImport.yourPdf);
    expect(textContent(show({ isReading: true, pages: [page(1), page(2), page(3)] }).root).join(' ')).toContain(t().fileImport.yourPhotos.replace('{n}', '3'));
  });

  it('shows a failure with retry (choose pages again) and close', () => {
    const { root, vm } = show({ failure: new NetworkFailure('x') });

    pressByText(root, t().fileImport.retry);
    pressByText(root, t().common.close);

    expect(vm.onChoosePages).toHaveBeenCalled();
    expect(vm.onClose).toHaveBeenCalled();
  });

  it('opens the page sheet for the selected page', () => {
    const { root, vm } = show({ pages: [page(1), page(2)], selected: 1 });

    pressByLabel(root, t().fileImport.remove);

    expect(vm.onRemove).toHaveBeenCalled();
  });
});

describe('FileReadingView', () => {
  it('closes while reading', () => {
    const onClose = jest.fn();
    const { root } = renderComponent(<FileReadingView activeStage={1} isDone={false} subject="x" pagesLabel="2" onClose={onClose} />);

    pressByText(root, t().common.close);

    expect(onClose).toHaveBeenCalled();
  });

  it('shows the ready wording when finished', () => {
    const { root } = renderComponent(<FileReadingView activeStage={4} isDone subject="x" pagesLabel="2" onClose={jest.fn()} />);

    expect(textContent(root)).toContain(t().importRecipe.readyBody);
  });
});
