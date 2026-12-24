import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useStableKeys } from '@presentation/app/create-recipe/hooks/use-stable-keys';

const mount = (initial: readonly string[]) => {
  let values = initial;
  const hook = renderHookIn(() => useStableKeys(values));
  return {
    hook,
    set: (next: readonly string[]): void => {
      values = next;
      hook.rerender();
    },
  };
};

describe('useStableKeys', () => {
  it('gives every row of a new list its own key', () => {
    const { hook } = mount(['Boil water', 'Add pasta']);

    expect(new Set(hook.current).size).toBe(2);
  });

  it('keeps a row on its key when a step is added after it, so the text field keeps its focus', () => {
    const { hook, set } = mount(['Boil water', 'Add pasta']);
    const before = [...hook.current];

    set(['Boil water', 'Add pasta', 'Drain']);

    expect(hook.current.slice(0, 2)).toEqual(before);
    expect(hook.current).toHaveLength(3);
  });

  it('keeps the other rows on their keys when one is removed', () => {
    const { hook, set } = mount(['a', 'b', 'c']);
    const [first, , third] = hook.current;

    set(['a', 'c']);

    expect(hook.current).toEqual([first, third]);
  });

  it('never reuses a key it handed out before, even after the last row was removed and another added', () => {
    const { hook, set } = mount(['a', 'b']);
    const issuedBefore = [...hook.current];

    set(['a']);
    set(['a', 'z']);

    expect(issuedBefore).not.toContain(hook.current[1]);
  });

  it('answers the same keys for the same list without recomputing', () => {
    const { hook } = mount(['a']);
    const first = hook.current;

    hook.rerender();

    expect(hook.current).toBe(first);
  });

  it('starts from nothing for an empty list', () => {
    expect(mount([]).hook.current).toEqual([]);
  });
});
