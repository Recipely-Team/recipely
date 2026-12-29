import { formatScreenSnapshot } from '@application/assistant/screen/format-screen-snapshot';

describe('formatScreenSnapshot', () => {
  it('says nothing for an empty screen', () => {
    expect(formatScreenSnapshot({ texts: [], controls: [] })).toBe('');
  });

  it('lists the texts and the buttons on two labelled lines', () => {
    const out = formatScreenSnapshot({ texts: ['Menemen', 'Kolay'], controls: ['Kaydet', 'Paylaş'] });

    expect(out.split('\n')).toEqual(['On screen: Menemen · Kolay', 'Buttons (pressOnScreen): Kaydet | Paylaş']);
  });

  it('lists only the buttons when the screen has no text', () => {
    expect(formatScreenSnapshot({ texts: [], controls: ['Geri'] })).toBe('Buttons (pressOnScreen): Geri');
  });

  it('lists only the texts when the screen has no buttons', () => {
    expect(formatScreenSnapshot({ texts: ['Merhaba'], controls: [] })).toBe('On screen: Merhaba');
  });

  it('cuts a long screen at a whole text and marks the cut', () => {
    const long = 'ç'.repeat(2500);

    const out = formatScreenSnapshot({ texts: [long, long, 'never read'], controls: [] });

    expect(out).toContain(long);
    expect(out).not.toContain('never read');
    expect(out.endsWith('…')).toBe(true);
  });
});
