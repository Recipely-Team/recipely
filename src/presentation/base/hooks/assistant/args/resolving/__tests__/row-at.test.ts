import { rowAt, rowNumberOf } from '@presentation/base/hooks/assistant/args/resolving/row-at';

const ROWS = ['200 g full-fat yoghurt', 'Süt', 'Irmak 2 eggs'];

describe('rowNumberOf', () => {
  it('reads a whole-argument number as a position', () => {
    expect(rowNumberOf(' 2 ')).toBe(2);
  });

  it('does not read "2 eggs" as row two', () => {
    expect(rowNumberOf('2 eggs')).toBeNull();
  });

  it.each([[undefined], ['']])('is null for an empty argument (%s)', (arg) => {
    expect(rowNumberOf(arg)).toBeNull();
  });
});

describe('rowAt', () => {
  it.each([[undefined], ['']])('finds nothing for an empty argument (%s)', (arg) => {
    expect(rowAt(ROWS, arg)).toBeNull();
  });

  it('resolves "2" to the second row (index 1)', () => {
    expect(rowAt(ROWS, '2')).toBe(1);
  });

  it('finds nothing for a position past the end or before the start', () => {
    expect(rowAt(ROWS, '4')).toBeNull();
    expect(rowAt(ROWS, '0')).toBeNull();
  });

  it('matches a name by substring, ignoring case', () => {
    expect(rowAt(ROWS, 'YOGHURT')).toBe(0);
  });

  it('matches Turkish İ and ı by folding, not by the device locale', () => {
    expect(rowAt(['Irmak helvası', 'İçli köfte'], 'içli')).toBe(1);
  });

  it('acts on the first of two matching rows', () => {
    expect(rowAt(['süt', 'süt kreması'], 'süt')).toBe(0);
  });

  it('finds nothing for a name no row contains, never the nearest row', () => {
    expect(rowAt(ROWS, 'honey')).toBeNull();
  });

  it('does not read "2 eggs" as a position but as a name', () => {
    expect(rowAt(ROWS, '2 eggs')).toBe(2);
  });
});
