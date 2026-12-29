/**
 * Choosing files to import: the source options on a phone, the drop zone on the
 * web, the thumbnails (image, broken image, PDF) and the page sheet.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);
let mockIsWeb = false;
jest.mock('@infrastructure/constants/platform', () => ({ ...jest.requireActual<object>('@infrastructure/constants/platform'), isWeb: () => mockIsWeb }));

import { act } from 'react-test-renderer';
import { NetworkFailure } from '@core/failure';
import { FileDropZone } from '@presentation/app/import-recipe/body/file/file-drop-zone';
import { FilePickerView, type FilePickerViewProps } from '@presentation/app/import-recipe/body/file/file-picker-view';
import { FilePageThumb } from '@presentation/app/import-recipe/items/file-page-thumb';
import { FilePageSheet } from '@presentation/app/import-recipe/sheets/file-page-sheet';
import { PickSource } from '@presentation/base/utils/pick-source';
import { pressByLabel, pressByText, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const file = (name: string, mimeType = 'image/jpeg') => ({ uri: `file:///${name}`, fileName: name, mimeType, sizeBytes: 1000 });
const page = (n: number, mimeType?: string) => ({ key: `p${n}`, file: file(`p${n}.${mimeType === 'application/pdf' ? 'pdf' : 'jpg'}`, mimeType) });

describe('FilePickerView', () => {
  beforeEach(() => {
    mockIsWeb = false;
  });
  const mount = (over: Partial<FilePickerViewProps> = {}) => {
    const fns = { onChangeNote: jest.fn(), onPick: jest.fn(), onAddPage: jest.fn(), onSelect: jest.fn(), onRemove: jest.fn(), onSubmit: jest.fn(), onClose: jest.fn() };
    const props: FilePickerViewProps = { pages: [], pickFailure: null, isPdf: false, isFull: false, isDragging: false, note: '', ...fns, ...over };
    return { fns, ...renderComponent(<FilePickerView {...props} />) };
  };

  it('offers camera, library and PDF on a phone, and picks from each', () => {
    const { root, fns } = mount();

    pressByText(root, t().fileImport.camera);
    pressByText(root, t().fileImport.library);
    pressByText(root, t().fileImport.pdf);

    expect(fns.onPick.mock.calls.map((call) => call[0])).toEqual([PickSource.Camera, PickSource.Library, PickSource.File]);
  });

  it('shows the drop zone instead on the web', () => {
    mockIsWeb = true;
    const { root, fns } = mount();

    pressByLabel(root, t().fileImport.choose);

    expect(fns.onAddPage).toHaveBeenCalled();
  });

  it('cannot read before a page is picked, and reads once there is one', () => {
    const empty = mount();
    expect(empty.root.find((n) => n.props['accessibilityLabel'] === t().fileImport.submit && n.props['disabled'] !== undefined).props['disabled']).toBe(true);

    const some = mount({ pages: [page(1)] });
    pressByLabel(some.root, t().fileImport.submit);
    expect(some.fns.onSubmit).toHaveBeenCalled();
  });

  it('shows the picked pages with the note field instead of the sources', () => {
    const { root, fns } = mount({ pages: [page(1)] });

    expect(textContent(root)).not.toContain(t().fileImport.camera);
    const note = root.find((n) => n.props['placeholder'] === t().photoNote.importPlaceholder && typeof n.props['onChangeText'] === 'function');
    act(() => (note.props['onChangeText'] as (v: string) => void)('kuru fasulye'));
    expect(fns.onChangeNote).toHaveBeenCalledWith('kuru fasulye');
  });

  it('shows why a pick failed', () => {
    const { root } = mount({ pickFailure: new NetworkFailure('x') });

    expect(root.findAll((n) => typeof n.props['message'] === 'string' && n.props['message'].length > 0).length).toBeGreaterThan(0);
  });

  it('closes from the cancel button', () => {
    const { root, fns } = mount();

    pressByLabel(root, t().common.cancel);

    expect(fns.onClose).toHaveBeenCalled();
  });
});

describe('FileDropZone', () => {
  it('invites a drop, and changes its wording while a file is over it', () => {
    const idle = renderComponent(<FileDropZone isDragging={false} onChoose={jest.fn()} />);
    const over = renderComponent(<FileDropZone isDragging onChoose={jest.fn()} />);

    expect(textContent(idle.root)).toContain(t().fileImport.drop);
    expect(textContent(over.root)).toContain(t().fileImport.dropNow);
  });
});

describe('FilePageThumb', () => {
  it('shows an image, and falls back to a placeholder when it fails to load', () => {
    const { root } = renderComponent(<FilePageThumb file={file('a.jpg')} />);
    const image = root.find((n) => typeof n.props['onError'] === 'function');

    act(() => (image.props['onError'] as () => void)());

    expect(root.findAll((n) => typeof n.props['onError'] === 'function')).toHaveLength(0);
    expect(textContent(root)).toContain('a.jpg');
  });

  it('shows the large placeholder for a large broken image', () => {
    const { root } = renderComponent(<FilePageThumb file={file('b.jpg')} large />);

    act(() => (root.find((n) => typeof n.props['onError'] === 'function').props['onError'] as () => void)());

    expect(textContent(root)).toContain('b.jpg');
  });

  it('shows a PDF badge, large or small', () => {
    const small = renderComponent(<FilePageThumb file={file('menu.pdf', 'application/pdf')} />);
    const large = renderComponent(<FilePageThumb file={file('menu.pdf', 'application/pdf')} large />);

    expect(textContent(small.root)).toContain(t().fileImport.pdfLabel);
    expect(textContent(large.root)).toContain(t().fileImport.pdfLabel);
  });
});

describe('FilePageSheet', () => {
  const mount = (over: Partial<React.ComponentProps<typeof FilePageSheet>> = {}) => {
    const fns = { onMove: jest.fn(), onRemove: jest.fn(), onClose: jest.fn() };
    return { fns, ...renderComponent(<FilePageSheet pages={[page(1), page(2), page(3)]} index={1} isPdf={false} {...fns} {...over} />) };
  };

  it('moves the page earlier or later and removes it', () => {
    const { root, fns } = mount();

    pressByLabel(root, t().fileImport.moveEarlier);
    pressByLabel(root, t().fileImport.moveLater);
    pressByLabel(root, t().fileImport.remove);

    expect(fns.onMove).toHaveBeenNthCalledWith(1, 1, 0);
    expect(fns.onMove).toHaveBeenNthCalledWith(2, 1, 2);
    expect(fns.onRemove).toHaveBeenCalledWith(1);
  });

  it('cannot move the first page earlier or the last later', () => {
    const first = mount({ index: 0 });
    const last = mount({ index: 2 });

    const stateOf = (root: typeof first.root, label: string) => root.find((n) => n.props['accessibilityLabel'] === label && n.props['accessibilityState'] !== undefined).props['accessibilityState'];
    expect(stateOf(first.root, t().fileImport.moveEarlier)).toEqual({ disabled: true });
    expect(stateOf(last.root, t().fileImport.moveLater)).toEqual({ disabled: true });
  });

  it('titles a PDF by its file name and offers no reordering', () => {
    const { root } = mount({ pages: [page(1, 'application/pdf')], index: 0, isPdf: true });

    expect(textContent(root)).toContain('p1.pdf');
    expect(root.findAll((n) => n.props['accessibilityLabel'] === t().fileImport.moveEarlier)).toHaveLength(0);
  });

  it('stays closed with no page selected, and closes with Done', () => {
    const closed = mount({ index: null });
    expect(closed.root.findAll((n) => n.props['accessibilityLabel'] === t().fileImport.remove)).toHaveLength(0);

    const open = mount();
    pressByLabel(open.root, t().fileImport.done);
    expect(open.fns.onClose).toHaveBeenCalled();
  });

  it('offers no reordering for a single image', () => {
    const { root } = mount({ pages: [page(1)], index: 0 });

    expect(root.findAll((n) => n.props['accessibilityLabel'] === t().fileImport.moveLater)).toHaveLength(0);
  });
});
