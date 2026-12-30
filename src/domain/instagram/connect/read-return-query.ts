import { Chars, Numbers } from '@shared-kernel/core';

const QUERY = Chars.questionMark;
const PAIR = Chars.ampersand;
const EQUALS = Chars.equals;
const FRAGMENT = Chars.hash;
const PLUS = Chars.plus;

/** The query of a return URL (`recipely://instagram-connected?status=…&code=…`) as name → value. */
export const readReturnQuery = (url: string): Record<string, string> => {
  const start = url.indexOf(QUERY);
  if (start < Numbers.zero) return {};
  const query = url.slice(start + QUERY.length).split(FRAGMENT)[Numbers.zero] ?? Chars.empty;
  const params: Record<string, string> = {};
  for (const pair of query.split(PAIR)) {
    const [name, value = Chars.empty] = pair.split(EQUALS);
    if (name !== undefined && name.length > Numbers.zero) params[decodeURIComponent(name)] = decodeURIComponent(value.split(PLUS).join(Chars.space));
  }
  return params;
};
