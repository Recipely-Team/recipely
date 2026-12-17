const fs = require('node:fs');
const path = require('node:path');
const { bundleProblems } = require('../assert-app-functions-bundle.cjs');

/**
 * 1.16.0 never reached Google Play: "App metadata xml is missing or has empty description or
 * display description". The bundle was built, signed and tagged before anything read that file.
 */
const field = (tag, text) =>
  text === '' ? Buffer.alloc(0) : Buffer.concat([Buffer.from([tag, text.length]), Buffer.from(text)]);

const compiled = (attributes) =>
  Buffer.concat(
    Object.entries(attributes).flatMap(([name, value]) => [field(0x12, name), field(0x1a, value)]),
  );

const functionsXml = (description) => `<appfunctions>
    <appfunction>
        <id>Service#searchRecipes</id>
        ${description}
        <parameters>
            <description>A dish or ingredient.</description>
        </parameters>
    </appfunction>
</appfunctions>`;

const DESCRIBED = functionsXml('<description>Finds recipes.</description>');
const COMPLETE = compiled({ instructions: 'Search first.', displayDescription: '@string/line' });

describe('a bundle Google Play would refuse', () => {
  it('is stopped when people get no description, as in 1.16.0', () => {
    expect(bundleProblems(compiled({ instructions: 'Search first.' }), DESCRIBED)).toEqual([
      expect.stringContaining('no displayDescription'),
    ]);
  });

  it('is stopped when a description is there but empty', () => {
    const empty = compiled({ instructions: '', displayDescription: '' });

    expect(bundleProblems(empty, DESCRIBED)).toHaveLength(2);
  });

  it('is stopped when a function has no description of its own', () => {
    expect(bundleProblems(COMPLETE, functionsXml(''))).toEqual([
      'Service#searchRecipes has no description',
    ]);
  });

  it('is stopped when the functions are missing altogether', () => {
    expect(bundleProblems(COMPLETE, '<appfunctions/>')).toHaveLength(1);
  });

  it('passes when everything is described', () => {
    expect(bundleProblems(COMPLETE, DESCRIBED)).toEqual([]);
  });
});

describe('the production Android job', () => {
  const workflow = fs.readFileSync(
    path.join(__dirname, '..', '..', '.github/workflows/ci.yml'),
    'utf8',
  );

  it('checks the bundle after building it and before uploading it', () => {
    const build = workflow.indexOf('./gradlew bundleRelease');
    const check = workflow.indexOf('node scripts/assert-app-functions-bundle.cjs');
    const upload = workflow.indexOf('uses: r0adkll/upload-google-play');

    expect(build).toBeGreaterThan(-1);
    expect(check).toBeGreaterThan(build);
    expect(upload).toBeGreaterThan(check);
  });
});
