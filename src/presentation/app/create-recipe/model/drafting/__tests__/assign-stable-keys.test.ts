import { assignStableKeys } from '@presentation/app/create-recipe/model/drafting/assign-stable-keys';

const keyFrom = () => {
  let n = 0;
  return () => `n${String((n += 1))}`;
};

// Editable steps and ingredient lines were keyed by index: removing a row
// re-keyed every row below it, so focus and height jumped to a sibling.
describe('assignStableKeys', () => {
  it('keeps the remaining rows\' keys when a row is removed', () => {
    expect(assignStableKeys(['a', 'b', 'c'], ['k1', 'k2', 'k3'], ['a', 'c'], keyFrom())).toEqual(['k1', 'k3']);
  });

  it('gives only the added row a new key', () => {
    expect(assignStableKeys(['a', 'b'], ['k1', 'k2'], ['a', 'b', ''], keyFrom())).toEqual(['k1', 'k2', 'n1']);
  });

  it('keeps every key in place while one row is edited', () => {
    expect(assignStableKeys(['a', 'b'], ['k1', 'k2'], ['a', 'bx'], keyFrom())).toEqual(['k1', 'k2']);
  });

  it('moves the keys with the rows when two rows swap', () => {
    expect(assignStableKeys(['a', 'b', 'c'], ['k1', 'k2', 'k3'], ['b', 'a', 'c'], keyFrom())).toEqual(['k2', 'k1', 'k3']);
  });

  it('keeps positions for duplicate empty rows', () => {
    expect(assignStableKeys(['', '', 'x'], ['k1', 'k2', 'k3'], ['', 'x'], keyFrom())).toEqual(['k1', 'k3']);
  });
});

describe('assignStableKeys when several lines changed at once', () => {
  const fresh = (): (() => string) => {
    let n = 0;
    return () => `new-${++n}`;
  };

  it('lets a rewritten line keep its row key when nothing else claims it', () => {
    const keys = assignStableKeys(['a', 'b'], ['k0', 'k1'], ['x', 'y'], fresh());

    expect(keys).toEqual(['k0', 'k1']);
  });

  it('gives a new key to a line past the old rows, and when the old key list is shorter than the values', () => {
    const newKey = fresh();

    expect(assignStableKeys(['a', 'b'], ['k0'], ['b', 'c', 'd'], newKey)).toEqual(['new-1', 'new-2', 'new-3']);
  });
});
