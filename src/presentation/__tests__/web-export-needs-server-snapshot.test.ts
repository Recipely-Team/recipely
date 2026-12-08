/**
 * The web export failed on /chef ("Missing getServerSnapshot, which is required
 * for server-rendered content"): the chef's motion group called
 * `useSyncExternalStore` with two arguments, and static rendering has no client
 * snapshot to read. Every call in `src/` must pass the third, server snapshot.
 */
import { readdirSync, readFileSync, statSync } from 'fs';
import { join, relative } from 'path';

const SRC = join(__dirname, '..', '..');
const CALL = 'useSyncExternalStore(';
const REQUIRED_ARGUMENTS = 3;

const sourceFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) return entry === '__tests__' ? [] : sourceFiles(path);
    return /\.tsx?$/.test(entry) ? [path] : [];
  });

/** The number of top-level arguments of the call whose `(` sits just before `start`. */
const argumentCount = (text: string, start: number): number => {
  let depth = 0;
  let count = 1;
  for (let at = start; at < text.length; at += 1) {
    const char = text.charAt(at);
    if ('([{'.includes(char)) depth += 1;
    else if (')]}'.includes(char)) {
      if (depth === 0) return count;
      depth -= 1;
    } else if (char === ',' && depth === 0 && text.slice(at + 1).trimStart().charAt(0) !== ')') count += 1;
  }
  return count;
};

const callsWithoutServerSnapshot = (): string[] =>
  sourceFiles(SRC).flatMap((file) => {
    const text = readFileSync(file, 'utf8');
    const found: string[] = [];
    for (let at = text.indexOf(CALL); at !== -1; at = text.indexOf(CALL, at + CALL.length)) {
      if (argumentCount(text, at + CALL.length) < REQUIRED_ARGUMENTS) found.push(relative(SRC, file));
    }
    return found;
  });

describe('the static web export can render every external store', () => {
  it('passes a server snapshot to every useSyncExternalStore call', () => {
    expect(callsWithoutServerSnapshot()).toEqual([]);
  });
});
