import { decodeJwtPayload } from '@infrastructure/network/jwt/decode-jwt';
import { ValidationFailure } from '@core/failure';

const b64url = (text: string): string =>
  Buffer.from(text, 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const tokenOf = (payload: string): string => `${b64url('{"alg":"HS256"}')}.${payload}.sig`;

describe('decodeJwtPayload', () => {
  it('reads the claims of a well-formed token', () => {
    const result = decodeJwtPayload(tokenOf(b64url('{"sub":"u1","exp":1900000000}')));

    expect(result).toEqual({ ok: true, value: { sub: 'u1', exp: 1900000000 } });
  });

  it('decodes non-ASCII claims such as a Turkish display name', () => {
    const result = decodeJwtPayload(tokenOf(b64url('{"name":"Çiğdem Şahin"}')));

    expect(result.ok && result.value).toEqual({ name: 'Çiğdem Şahin' });
  });

  it('accepts base64url characters and missing padding', () => {
    // "??>>" encodes with both '+' and '/' in plain base64, so '-' and '_' appear in base64url.
    const result = decodeJwtPayload(tokenOf(b64url('{"a":"??>>~~"}')));

    expect(result.ok && result.value).toEqual({ a: '??>>~~' });
  });

  it.each([
    ['an empty string', ''],
    ['one segment', 'abc'],
    ['two segments', 'a.b'],
    ['four segments', 'a.b.c.d'],
  ])('fails for %s', (_label, token) => {
    const result = decodeJwtPayload(token);

    expect(!result.ok && result.failure).toBeInstanceOf(ValidationFailure);
  });

  it('fails when the payload segment is empty', () => {
    const result = decodeJwtPayload('a..c');

    expect(result.ok).toBe(false);
  });

  it('fails when the payload is not valid base64', () => {
    const result = decodeJwtPayload('a.!!!.c');

    expect(result.ok).toBe(false);
  });

  it('fails when the payload is not JSON', () => {
    const result = decodeJwtPayload(tokenOf(b64url('not json')));

    expect(result.ok).toBe(false);
  });

  it.each([['a number', '42'], ['null', 'null'], ['a string', '"x"']])('fails when the payload is %s, not an object', (_label, json) => {
    const result = decodeJwtPayload(tokenOf(b64url(json)));

    expect(result.ok).toBe(false);
  });
});
