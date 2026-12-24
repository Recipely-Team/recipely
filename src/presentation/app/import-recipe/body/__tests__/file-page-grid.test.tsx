/**
 * The grid of picked pages: tiles appear once the grid is measured, a full
 * grid offers no more slots, and a PDF reads as one document, not pages.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);
let mockIsWeb = false;
jest.mock('@infrastructure/constants/platform', () => ({ ...jest.requireActual<object>('@infrastructure/constants/platform'), isWeb: () => mockIsWeb }));

import { act } from 'react-test-renderer';
import { ImportFileLimits } from '@domain/recipes/import-file/import-file-limits';
import { FilePageGrid, type FilePageGridProps } from '@presentation/app/import-recipe/body/file/file-page-grid';
import { inLayout } from '@presentation/base/test-support/in-layout';
import { pressByLabel, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { upperCase } from '@presentation/i18n/upper-case';
import { t } from '@presentation/i18n';

const pageOf = (n: number) => ({ key: `p${n}`, file: { uri: `file:///p${n}.jpg`, fileName: `p${n}.jpg`, mimeType: 'image/jpeg', sizeBytes: 1000 } });

const mount = (over: Partial<FilePageGridProps> = {}, wide = false) => {
  const fns = { onSelect: jest.fn(), onRemove: jest.fn(), onAdd: jest.fn() };
  const props: FilePageGridProps = { pages: [pageOf(1), pageOf(2)], isPdf: false, isFull: false, isDragging: false, ...fns, ...over };
  const element = <FilePageGrid {...props} />;
  const rendered = renderComponent(wide ? inLayout(element) : element);
  const measure = (): void => {
    const host = rendered.root.find((n) => typeof n.props['onLayout'] === 'function');
    act(() => (host.props['onLayout'] as (e: unknown) => void)({ nativeEvent: { layout: { width: 300, height: 200, x: 0, y: 0 } } }));
  };
  return { fns, measure, ...rendered };
};

describe('FilePageGrid', () => {
  beforeEach(() => {
    mockIsWeb = false;
  });

  it('draws no tiles until the grid has a width', () => {
    const { root } = mount();

    expect(root.findAll((n) => n.props['accessibilityLabel'] === t().fileImport.remove)).toHaveLength(0);
  });

  it('shows the pages with their count once measured, and selects or removes one', () => {
    const { root, fns, measure } = mount();
    measure();

    expect(textContent(root)).toContain(t().fileImport.pageCount.replace('{n}', '2').replace('{max}', String(ImportFileLimits.maxImages)));
    pressByLabel(root, t().fileImport.page.replace('{n}', '2'));
    pressByLabel(root, t().fileImport.remove, 0);

    expect(fns.onSelect).toHaveBeenCalledWith(1);
    expect(fns.onRemove).toHaveBeenCalledWith(0);
  });

  it('offers another page slot until the grid is full', () => {
    const open = mount();
    open.measure();
    const full = mount({ isFull: true });
    full.measure();

    const addButtons = (root: typeof open.root) => root.findAll((n) => n.props['accessibilityRole'] === 'button' && typeof n.props['onPress'] === 'function').length;
    expect(addButtons(full.root)).toBeLessThan(addButtons(open.root));
  });

  it('adds a page from the add tile', () => {
    const { root, fns, measure } = mount();
    measure();
    const add = root.findAll((n) => n.props['accessibilityRole'] === 'button' && typeof n.props['onPress'] === 'function' && typeof n.props['accessibilityLabel'] === 'string' && n.props['accessibilityLabel'] !== t().fileImport.remove && !String(n.props['accessibilityLabel']).startsWith(t().fileImport.page.split('{n}')[0] as string));

    act(() => (add[0]?.props['onPress'] as () => void)());

    expect(fns.onAdd).toHaveBeenCalled();
  });

  it('calls a PDF a document, not numbered pages, and drops the order hint', () => {
    const { root, measure } = mount({ isPdf: true, pages: [pageOf(1)] });
    measure();

    expect(textContent(root)).toContain(t().fileImport.pdfLabel);
    expect(textContent(root)).not.toContain(t().fileImport.order);
  });

  it('shows the order hint only when there are several images', () => {
    expect(textContent(mount({ pages: [pageOf(1), pageOf(2)] }).root)).toContain(t().fileImport.order);
    expect(textContent(mount({ pages: [pageOf(1)] }).root)).not.toContain(t().fileImport.order);
  });

  it('shows the drop hint on the web only while there is room', () => {
    mockIsWeb = true;
    expect(textContent(mount().root).join(' ')).toContain(t().fileImport.drop);
    expect(textContent(mount({ isFull: true }).root).join(' ')).not.toContain(t().fileImport.drop);
  });

  it('highlights the grid while a file is dragged over it, on a wide window with five columns', () => {
    const { root, measure } = mount({ isDragging: true }, true);
    measure();

    expect(textContent(root)).toContain(upperCase(t().fileImport.pages));
  });
});
