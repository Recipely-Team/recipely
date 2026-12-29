/**
 * The web half runs here against a hand-written window: the repo's web Jest
 * project is an allow-list, and a window event bus is all the hook needs.
 */
import { act } from 'react-test-renderer';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useFileDrop } from '@presentation/app/import-recipe/hooks/file/use-file-drop.web';
import type { ImportFile } from '@domain/recipes/import-file/import-file';

type Listener = (event: FakeEvent) => void;
interface FakeEvent {
  type: string;
  defaultPrevented: boolean;
  preventDefault: () => void;
  dataTransfer?: { types: string[]; files?: unknown[] };
}

const listeners = new Map<string, Set<Listener>>();
const target = globalThis as unknown as { addEventListener?: unknown; removeEventListener?: unknown };
const original = { add: target.addEventListener, remove: target.removeEventListener };
const originalCreateObjectUrl = URL.createObjectURL;

beforeAll(() => {
  target.addEventListener = (type: string, fn: Listener) => {
    const set = listeners.get(type) ?? new Set<Listener>();
    set.add(fn);
    listeners.set(type, set);
  };
  target.removeEventListener = (type: string, fn: Listener) => void listeners.get(type)?.delete(fn);
  URL.createObjectURL = jest.fn(() => 'blob:fake');
});
afterAll(() => {
  target.addEventListener = original.add;
  target.removeEventListener = original.remove;
  URL.createObjectURL = originalCreateObjectUrl;
});
beforeEach(() => listeners.clear());

const fileEvent = (type: string, files: unknown[] = [], dataTypes: string[] = ['Files']): FakeEvent => {
  const event: FakeEvent = { type, defaultPrevented: false, preventDefault: () => void (event.defaultPrevented = true), dataTransfer: { types: dataTypes, files } };
  return event;
};
const dispatch = (event: FakeEvent): void => {
  act(() => {
    listeners.get(event.type)?.forEach((fn) => fn(event));
  });
};
const file = (name: string, type: string, size = 1): unknown => ({ name, type, size });

const mount = (onFiles: (files: ImportFile[]) => void) => {
  const hook = renderHookIn(() => useFileDrop(onFiles));
  return { isOver: () => hook.current };
};

describe('useFileDrop (web)', () => {
  it('is not over until a file is dragged onto the window', () => {
    const view = mount(jest.fn());
    expect(view.isOver()).toBe(false);
    dispatch(fileEvent('dragenter'));
    expect(view.isOver()).toBe(true);
  });

  it('ignores a drag of text, which is not a file', () => {
    const onFiles = jest.fn();
    const view = mount(onFiles);
    const enter = fileEvent('dragenter', [], ['text/plain']);
    dispatch(enter);
    expect(view.isOver()).toBe(false);
    expect(enter.defaultPrevented).toBe(false);
    const over = fileEvent('dragover', [], ['text/plain']);
    dispatch(over);
    expect(over.defaultPrevented).toBe(false);
    dispatch(fileEvent('dragleave', [], ['text/plain']));
    dispatch(fileEvent('drop', [], ['text/plain']));
    expect(onFiles).not.toHaveBeenCalled();
  });

  it('lets a file be dropped by cancelling dragover', () => {
    mount(jest.fn());
    const over = fileEvent('dragover');
    dispatch(over);
    expect(over.defaultPrevented).toBe(true);
  });

  it('stays highlighted while the pointer crosses child elements and clears on the last leave', () => {
    const view = mount(jest.fn());
    dispatch(fileEvent('dragenter'));
    dispatch(fileEvent('dragenter'));
    dispatch(fileEvent('dragleave'));
    expect(view.isOver()).toBe(true);
    dispatch(fileEvent('dragleave'));
    expect(view.isOver()).toBe(false);
    dispatch(fileEvent('dragleave'));
    expect(view.isOver()).toBe(false);
  });

  it('hands the dropped files over as pages and clears the highlight', () => {
    const onFiles = jest.fn();
    const view = mount(onFiles);
    dispatch(fileEvent('dragenter'));
    const drop = fileEvent('drop', [file('tarif.HEIC', ''), file('a.pdf', 'application/pdf')]);
    dispatch(drop);
    expect(drop.defaultPrevented).toBe(true);
    expect(view.isOver()).toBe(false);
    const files = onFiles.mock.calls[0]?.[0] as ImportFile[];
    expect(files.map((f) => [f.fileName, f.mimeType])).toEqual([['tarif.HEIC', 'image/heic'], ['a.pdf', 'application/pdf']]);
  });

  it('hands over an empty list when a drop carries no files object', () => {
    const onFiles = jest.fn();
    mount(onFiles);
    const drop = fileEvent('drop');
    if (drop.dataTransfer) delete drop.dataTransfer.files;
    dispatch(drop);
    expect(onFiles).toHaveBeenCalledWith([]);
  });

  it('treats an event with no dataTransfer as not a file drag', () => {
    const view = mount(jest.fn());
    const bare = fileEvent('dragenter');
    delete bare.dataTransfer;
    dispatch(bare);
    expect(view.isOver()).toBe(false);
  });
});
