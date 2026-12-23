/** The import route: the file flow for source=file, the link flow otherwise (with a shared link only when it is text). */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
let mockParams: Record<string, unknown> = {};
jest.mock('expo-router', () => ({ useLocalSearchParams: () => mockParams }));
const mockLink = jest.fn((props: object) => jest.requireActual<typeof import('react')>('react').createElement('mock-link', props));
jest.mock('@presentation/app/import-recipe/body/link-import-flow', () => ({ LinkImportFlow: (props: object) => mockLink(props) }));
jest.mock('@presentation/app/import-recipe/body/file/file-import-flow', () => ({ FileImportFlow: () => jest.requireActual<typeof import('react')>('react').createElement('mock-file') }));

import { ImportSource } from '@presentation/base/constants';
import ImportRecipeScreen from '@presentation/app/import-recipe';
import { renderComponent } from '@presentation/base/test-support/render-component';

describe('ImportRecipeScreen', () => {
  beforeEach(() => mockLink.mockClear());

  it('opens the file flow for source=file', () => {
    mockParams = { source: ImportSource.File };

    const { root } = renderComponent(<ImportRecipeScreen />);

    expect(root.findAllByType('mock-file' as never)).toHaveLength(1);
  });

  it('opens the link flow with a shared link', () => {
    mockParams = { importUrl: 'https://youtu.be/abc' };

    renderComponent(<ImportRecipeScreen />);

    expect(mockLink).toHaveBeenCalledWith({ importUrl: 'https://youtu.be/abc' });
  });

  it('ignores a link that is not a single string', () => {
    mockParams = { importUrl: ['a', 'b'] };

    renderComponent(<ImportRecipeScreen />);

    expect(mockLink).toHaveBeenCalledWith({ importUrl: undefined });
  });
});
