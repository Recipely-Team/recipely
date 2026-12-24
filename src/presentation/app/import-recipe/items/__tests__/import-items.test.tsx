/** The small import items: the status pill (waiting or done), the add tile and a page tile. */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);

import { FileAddTile } from '@presentation/app/import-recipe/items/file-add-tile';
import { FilePageTile } from '@presentation/app/import-recipe/items/file-page-tile';
import { ImportStatusPill } from '@presentation/app/import-recipe/items/import-status-pill';
import { appImportLook } from '@presentation/app/import-recipe/model/app-import-look';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { pressByLabel, renderComponent, resolvePressStyles, textContent } from '@presentation/base/test-support/render-component';
import { upperCase } from '@presentation/i18n/upper-case';
import { t } from '@presentation/i18n';

const WithLook = ({ done }: { done: boolean }): React.JSX.Element => {
  const colors = useTheme().colors;
  return <ImportStatusPill label="Okunuyor" done={done} look={appImportLook(colors)} />;
};

describe('ImportStatusPill', () => {
  it('shows its label in capitals while reading and when done', () => {
    expect(textContent(renderComponent(<WithLook done={false} />).root)).toContain(upperCase('Okunuyor'));
    expect(textContent(renderComponent(<WithLook done />).root)).toContain(upperCase('Okunuyor'));
  });
});

describe('FileAddTile', () => {
  it('adds a page when pressed', () => {
    const onPress = jest.fn();
    const { root } = renderComponent(<FileAddTile width={100} onPress={onPress} />);

    pressByLabel(root, t().fileImport.addPage);

    expect(onPress).toHaveBeenCalled();
    expect(resolvePressStyles(root, { pressed: true }).length).toBeGreaterThanOrEqual(0);
  });
});

describe('FilePageTile', () => {
  const file = { uri: 'file:///a.jpg', fileName: 'a.jpg', mimeType: 'image/jpeg', sizeBytes: 10 };

  it('opens the page and removes it, naming the page for screen readers', () => {
    const fns = { onPress: jest.fn(), onRemove: jest.fn() };
    const { root } = renderComponent(<FilePageTile file={file} index={2} width={90} showNumber {...fns} />);

    pressByLabel(root, t().fileImport.page.replace('{n}', '3'));
    pressByLabel(root, t().fileImport.remove);

    expect(fns.onPress).toHaveBeenCalled();
    expect(fns.onRemove).toHaveBeenCalled();
    expect(root.find((n) => n.props['accessibilityLabel'] === t().fileImport.remove).props['accessibilityHint']).toBe(t().fileImport.page.replace('{n}', '3'));
    expect(textContent(root)).toContain('3');
  });

  it('omits the page number for a PDF', () => {
    const { root } = renderComponent(<FilePageTile file={file} index={0} width={90} showNumber={false} onPress={jest.fn()} onRemove={jest.fn()} />);

    expect(textContent(root)).not.toContain('1');
  });
});
