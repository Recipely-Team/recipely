#!/usr/bin/env node
/**
 * Refuses an Android bundle Google Play would refuse for its Gemini functions.
 *
 * @remarks
 * - **Why the bundle:** Play reads the compiled file, after Gradle has merged and linked it, so
 *   this reads the same one. The source is held by `generated-os-artifacts.test.js`.
 * - **What it demands:** text for agents, text for people, and a description on every function.
 *
 * Usage: node scripts/assert-app-functions-bundle.cjs <app-release.aab>
 */
const { execFileSync } = require('node:child_process');

const METADATA = 'base/res/xml/recipely_app_metadata.xml';
const FUNCTIONS = '*recipely_app_functions.xml';
const REQUIRED = ['instructions', 'displayDescription'];
const NAME_FIELD = 0x12;
const VALUE_FIELD = 0x1a;

/**
 * Whether a compiled (protobuf) XML file gives this attribute a value. The name field is followed
 * by the value field, and protobuf leaves an empty value out altogether.
 */
const hasValue = (compiledXml, attribute) => {
  const name = Buffer.concat([
    Buffer.from([NAME_FIELD, attribute.length]),
    Buffer.from(attribute, 'utf8'),
  ]);
  const at = compiledXml.indexOf(name);
  if (at === -1) return false;
  const value = at + name.length;
  return compiledXml[value] === VALUE_FIELD && compiledXml[value + 1] > 0;
};

/** Every reason Play would refuse these two files; empty when there is none. */
const bundleProblems = (compiledMetadata, functionsXml) => {
  const problems = REQUIRED.filter((name) => !hasValue(compiledMetadata, name)).map(
    (name) => `${METADATA} has no ${name}`,
  );
  const functions = [...functionsXml.matchAll(/<appfunction>([\s\S]*?)<\/appfunction>/g)];
  if (functions.length === 0) problems.push('the bundle lists no functions');
  for (const [, body] of functions) {
    // A function's own description sits directly under it, at one level of indentation.
    if (/^ {8}<description>\s*[^<\s][^<]*<\/description>/m.test(body)) continue;
    problems.push(`${/<id>([^<]+)<\/id>/.exec(body)?.[1] ?? 'a function'} has no description`);
  }
  return problems;
};

const entry = (bundle, name) => execFileSync('unzip', ['-p', bundle, name]);

if (require.main === module) {
  const bundle = process.argv[2];
  if (bundle === undefined) throw new Error('Usage: assert-app-functions-bundle.cjs <bundle.aab>');
  const problems = bundleProblems(entry(bundle, METADATA), entry(bundle, FUNCTIONS).toString('utf8'));
  for (const problem of problems) console.error(`::error::Google Play would refuse this: ${problem}`);
  if (problems.length > 0) process.exit(1);
  console.log("Gemini's functions are described, for agents and for people.");
}

module.exports = { bundleProblems };
