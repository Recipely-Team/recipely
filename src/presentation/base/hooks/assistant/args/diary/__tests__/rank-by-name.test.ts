import { rankByName } from '@presentation/base/hooks/assistant/args/diary/rank-by-name';

const names = (items: readonly string[], query: string): string[] => rankByName(items, (item) => item, query);

describe('rankByName', () => {
  it('answers nothing for an empty or blank query rather than every item', () => {
    expect(names(['Menemen', 'Çorba'], '')).toEqual([]);
    expect(names(['Menemen', 'Çorba'], '   ')).toEqual([]);
  });

  it('prefers the exact name over a longer one that merely starts with it', () => {
    expect(names(['Menemen omleti', 'Menemen'], 'menemen')).toEqual(['Menemen']);
  });

  it('prefers a name that starts with the query over one that only contains it', () => {
    expect(names(['Tavuk çorbası', 'Çorba'], 'çorba')).toEqual(['Çorba']);
    expect(names(['Mercimek çorbası', 'Çorbalı pilav'], 'çorba')).toEqual(['Çorbalı pilav']);
  });

  it('finds a Turkish name typed without diacritics, and one typed in capitals', () => {
    expect(names(['Çılbır'], 'cilbir')).toEqual(['Çılbır']);
    expect(names(['Irmak helvası'], 'IRMAK')).toEqual(['Irmak helvası']);
  });

  it('matches several words spoken in another order, as the weakest reading', () => {
    expect(names(['Domatesli menemen'], 'menemen domatesli')).toEqual(['Domatesli menemen']);
  });

  it('keeps every item of the best tier in the order given, so the caller breaks ties', () => {
    expect(names(['Süt kreması', 'Süt tozu', 'Kuru süt'], 'süt')).toEqual(['Süt kreması', 'Süt tozu']);
  });

  it('answers nothing when no name answers the query', () => {
    expect(names(['Menemen'], 'baklava')).toEqual([]);
  });
});
