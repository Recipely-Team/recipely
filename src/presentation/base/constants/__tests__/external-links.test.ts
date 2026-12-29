import { mailtoShareUrl, smsShareUrl, tiktokProfileUrl, instagramProfileUrl, whatsappShareUrl } from '@presentation/base/constants/external-links';

describe('external share links', () => {
  it('builds profile addresses with the platform spelling of the handle', () => {
    expect(instagramProfileUrl('ayse.mutfakta')).toBe('https://instagram.com/ayse.mutfakta');
    expect(tiktokProfileUrl('ayse')).toBe('https://www.tiktok.com/@ayse');
  });

  it('encodes Turkish text and reserved characters in a WhatsApp share', () => {
    expect(whatsappShareUrl('Çorba & ekmek? 100%')).toBe('https://wa.me/?text=%C3%87orba%20%26%20ekmek%3F%20100%25');
  });

  it('encodes the body of an SMS share so a newline or ampersand does not end it early', () => {
    expect(smsShareUrl('a&b\nğ')).toBe('sms:?body=a%26b%0A%C4%9F');
  });

  it('encodes subject and body separately in a mail share', () => {
    expect(mailtoShareUrl('Tarif & ipucu', 'İyi=güzel')).toBe('mailto:?subject=Tarif%20%26%20ipucu&body=%C4%B0yi%3Dg%C3%BCzel');
  });
});
