import { readableItems } from '@infrastructure/network/paging/readable-items';
/**
 * Whatever the server answers, a repository answers with a `Result`.
 *
 * A method that throws instead leaves its store in "loading" for good: the screen shows a
 * spinner nobody can leave, and no error state or Retry. Every method of every repository is
 * found here by itself, so a new one is covered the day it is written.
 */
import fs from 'node:fs';
import path from 'node:path';
import { ok } from '@shared-kernel/core';
import { toPage } from '@infrastructure/network/paging/to-page';
import { withFailuresForThrows } from '@infrastructure/network/errors/with-failures-for-throws';

const INFRASTRUCTURE = path.join(__dirname, '../..');

const repositoryFiles = (folder: string): string[] =>
  fs.readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(folder, entry.name);
    if (entry.isDirectory()) return entry.name.startsWith('__') ? [] : repositoryFiles(full);
    return entry.name.endsWith('-repository.ts') ? [full] : [];
  });

type Repository = Record<string, (...args: unknown[]) => unknown>;
type RepositoryClass = new (...dependencies: unknown[]) => Repository;

const classesIn = (file: string): RepositoryClass[] =>
  Object.values(jest.requireActual<Record<string, unknown>>(file)).filter(
    (value): value is RepositoryClass => typeof value === 'function' && value.name.endsWith('Repository'),
  );

const REPOSITORIES = repositoryFiles(INFRASTRUCTURE).flatMap(classesIn);

/** Answers with something for any property or call, so a mapper of the ARGUMENTS never decides the outcome. */
const anything = (): unknown =>
  new Proxy(() => undefined, {
    get: (_target, key) => {
      if (key === 'then') return undefined;
      if (key === Symbol.toPrimitive || key === 'toString' || key === 'valueOf') return () => 'x';
      if (key === Symbol.iterator) return function* empty() { yield* []; };
      if (key === 'map' || key === 'filter' || key === 'flatMap') return () => [];
      if (key === 'length') return 0;
      return anything();
    },
    apply: () => anything(),
  });

const ANSWERS: readonly (readonly [string, unknown])[] = [
  ['nothing', undefined],
  ['null', null],
  ['a web page', '<html>502 Bad Gateway</html>'],
  ['an empty object', {}],
  ['an empty list', []],
  ['a page without its items', { items: null, total: null }],
  ['a page of broken items', { items: [null, 'x', {}, 7], total: 4, page: 1, pageSize: 20 }],
];

const httpAnswering = (value: unknown): unknown =>
  new Proxy({}, { get: (_target, key) => (key === 'then' ? undefined : async () => ({ ok: true, value })) });

const methodsOf = (repository: RepositoryClass): string[] =>
  Object.getOwnPropertyNames(repository.prototype).filter((name) => name !== 'constructor');

describe.each(ANSWERS)('when the server answers with %s', (_name, value) => {
  it.each(REPOSITORIES.map((repository) => [repository.name, repository] as const))('%s never throws', async (_class, repository) => {
    const threw: string[] = [];
    for (const method of methodsOf(repository)) {
      const instance = withFailuresForThrows(new repository(httpAnswering(value), anything(), anything(), anything()), () => undefined);
      try {
        await instance[method]?.(anything(), anything(), anything(), anything());
      } catch (error) {
        threw.push(`${method}: ${String(error).slice(0, 110)}`);
      }
    }
    expect(threw).toEqual([]);
  });
});

it('finds the repositories', () => expect(REPOSITORIES.length).toBeGreaterThan(25));

it('shows the readable rows of a page with broken ones', () => {
  const page = toPage({ items: [null, { name: 'Menemen' }, {}] as { name: string }[], total: 3, page: 1, pageSize: 20 }, (row) => ok(row.name.trim()));
  expect(page.items).toEqual(['Menemen']);
});

it('does not call a list empty when none of its rows could be read', () => {
  expect(() => readableItems([null, null], () => { throw new TypeError('no name'); })).toThrow('no name');
  expect(readableItems([], () => { throw new TypeError('no name'); })).toEqual([]);
});

it('reports the exception and leaves answers that do not wait alone', async () => {
  const reported: unknown[] = [];
  const broken = new TypeError('dto.items is not iterable');
  const repository = withFailuresForThrows({ size: 3, now: () => 7, read: () => Promise.reject(broken) }, (error) => reported.push(error));
  expect([repository.size, repository.now()]).toEqual([3, 7]);
  expect(await repository.read()).toMatchObject({ ok: false });
  expect(reported).toEqual([broken]);
});
