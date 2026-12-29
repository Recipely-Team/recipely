import { createElement } from 'react';
import { textOfChildren } from '@presentation/base/hooks/assistant/screen/text-of-children';

describe('textOfChildren', () => {
  it('joins strings and numbers with single spaces', () => {
    expect(textOfChildren(['Add', 2, 'eggs'], false)).toBe('Add 2 eggs');
  });

  it('skips elements and empty values when nested text is not wanted', () => {
    expect(textOfChildren(['Save', createElement('span', null, 'inner'), null, false], false)).toBe('Save');
  });

  it('reads text nested inside elements when asked to', () => {
    const icon = createElement('span', null, createElement('b', null, 'Delete'));

    expect(textOfChildren(['Row', icon], true)).toBe('Row Delete');
  });

  it('stops descending past the depth that a button label realistically needs', () => {
    const deep = createElement('a', null, createElement('b', null, createElement('c', null, createElement('d', null, createElement('e', null, 'too deep')))));

    expect(textOfChildren(deep, true)).toBe('');
  });

  it('is empty for no children', () => {
    expect(textOfChildren(undefined, true)).toBe('');
  });
});
