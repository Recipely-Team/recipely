/** On Android the last word of Hindi labels vanished: "डायरी में जोड़ें" showed "डायरी में" (Pixel 3, API 37, 2026-12-30). */
import { createElement } from 'react';
import { withOverhangRoom } from '@presentation/base/widgets/text/overhang-room.android';

describe('room for overhanging letters on Android', () => {
  it('ends Hindi and Arabic text with a space that counts towards its width', () => {
    expect(withOverhangRoom('डायरी में जोड़ें')).toEqual(['डायरी में जोड़ें', '\u00A0']);
    expect(withOverhangRoom([30, ' ', 'मिनट'])).toEqual([30, ' ', 'मिनट', '\u00A0']);
    expect(withOverhangRoom('أضف إلى اليوميات')).toEqual(['أضف إلى اليوميات', '\u00A0']);
  });

  it('leaves every other text exactly as it was', () => {
    expect(withOverhangRoom('Add to diary')).toBe('Add to diary');
    expect(withOverhangRoom('記録に追加')).toBe('記録に追加');
  });

  it('sees the words of a nested text, so the outermost one ends with the space', () => {
    const name = createElement('Text', null, 'हिन्दी');
    expect(withOverhangRoom(['Language: ', name])).toHaveLength(3);
  });
});
