import { ListState } from '@presentation/base/hooks/assistant/args/describing/list-state';
import { listReading } from '@presentation/base/hooks/assistant/args/describing/list-reading';
import { numberedLines } from '@presentation/base/hooks/assistant/args/describing/numbered-lines';
import { recipeReading } from '@presentation/base/hooks/assistant/args/describing/recipe-reading';

describe('numberedLines', () => {
  it('says none for an empty list', () => {
    expect(numberedLines([])).toBe('none');
  });

  it('numbers the lines from one, on one line', () => {
    expect(numberedLines(['yumurta', 'süt'])).toBe('1) yumurta 2) süt');
  });
});

describe('listReading', () => {
  it('quotes the rows when there are some, whatever the state', () => {
    expect(listReading('comments', ['Ayşe: harika'], ListState.Loading)).toBe('comments: 1) Ayşe: harika');
  });

  it('says none only for a list that is ready and empty', () => {
    expect(listReading('comments', [], ListState.Ready)).toBe('comments: none');
  });

  it('says loading or failed rather than none while the rows are not known', () => {
    expect(listReading('comments', [], ListState.Loading)).toBe('comments: loading');
    expect(listReading('comments', [], ListState.Failed)).toBe('comments: failed');
  });
});

describe('recipeReading', () => {
  it('reads the title, the ingredients and the steps in order', () => {
    expect(recipeReading('Menemen', ['yumurta'], ['Kır'])).toBe('Menemen\ningredients: 1) yumurta\nsteps: 1) Kır');
  });

  it('appends the facts after the steps', () => {
    expect(recipeReading('Menemen', [], [], ['servings=2'])).toBe('Menemen\ningredients: none\nsteps: none\nservings=2');
  });
});
