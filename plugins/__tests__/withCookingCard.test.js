const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const xcode = require('xcode');

jest.mock('expo/config-plugins', () => {
  const run = (key) => (config, cb) => cb({ ...config, modRequest: config.__request, modResults: config.__mods[key] });
  return {
    withInfoPlist: run('infoPlist'),
    withXcodeProject: run('xcode'),
    withDangerousMod: (config, [, cb]) => cb({ ...config, modRequest: config.__request }),
  };
});

const withCookingCard = require('../withCookingCard');

const PROJECT_ROOT = path.join(__dirname, '..', '..');
const { INFO_KEY } = withCookingCard;

/** The smallest Xcode project the plugin works on: one app target in one group. */
const appProject = () => {
  const project = xcode.project('/nowhere/project.pbxproj');
  const list = (key, names) => ({ [key]: { isa: 'XCConfigurationList', buildConfigurations: names, defaultConfigurationName: 'Release' } });
  project.hash = {
    project: {
      rootObject: 'P',
      objects: {
        PBXProject: { P: { isa: 'PBXProject', mainGroup: 'G', buildConfigurationList: 'PL', targets: [{ value: 'A', comment: 'Recipely' }], attributes: {} } },
        PBXGroup: { G: { isa: 'PBXGroup', children: [] } },
        PBXFileReference: {},
        PBXBuildFile: {},
        PBXNativeTarget: { A: { isa: 'PBXNativeTarget', name: 'Recipely', buildConfigurationList: 'AL', buildPhases: [{ value: 'S', comment: 'Sources' }], dependencies: [], productType: '"com.apple.product-type.application"' } },
        PBXSourcesBuildPhase: { S: { isa: 'PBXSourcesBuildPhase', files: [] }, S_comment: 'Sources' },
        XCBuildConfiguration: {},
        XCConfigurationList: { ...list('PL', []), ...list('AL', []) },
      },
    },
  };
  return project;
};

const targetsOf = (project) =>
  Object.values(project.pbxNativeTargetSection()).filter((target) => target.name?.includes('CookingActivity'));

describe('withCookingCard', () => {
  let iosRoot;
  const configOf = (project) => ({
    version: '1.19.0',
    ios: { bundleIdentifier: 'net.recipely.app.dev', buildNumber: '42' },
    __request: { projectRoot: PROJECT_ROOT, platformProjectRoot: iosRoot, projectName: 'RecipelyDev' },
    __mods: { infoPlist: { [INFO_KEY]: true }, xcode: project },
  });

  beforeEach(() => {
    iosRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'cooking-card-'));
    delete process.env.RECIPELY_LIVE_ACTIVITY;
  });
  afterEach(() => fs.rmSync(iosRoot, { recursive: true, force: true }));

  it('adds nothing while it is off: an extension without a signing profile stops the release', () => {
    const project = appProject();
    const config = configOf(project);

    withCookingCard(config, { iosCard: false });

    expect(config.__mods.infoPlist).toEqual({});
    expect(targetsOf(project)).toEqual([]);
    expect(fs.readdirSync(iosRoot)).toEqual([]);
  });

  it('adds the extension with its own bundle id and the app’s version', () => {
    const project = appProject();
    const config = configOf(project);

    withCookingCard(config, { iosCard: true });

    expect(config.__mods.infoPlist[INFO_KEY]).toBe(true);
    expect(targetsOf(project)).toHaveLength(1);
    const settings = Object.values(project.pbxXCBuildConfigurationSection()).filter((c) => c.buildSettings?.PRODUCT_NAME === '"CookingActivity"');
    expect(settings).toHaveLength(2);
    for (const { buildSettings } of settings) {
      expect(buildSettings).toMatchObject({ PRODUCT_BUNDLE_IDENTIFIER: '"net.recipely.app.dev.cooking-activity"', CURRENT_PROJECT_VERSION: '"42"', MARKETING_VERSION: '"1.19.0"' });
    }
  });

  it('adds it once, however often the native project is regenerated', () => {
    const project = appProject();

    withCookingCard(configOf(project), { iosCard: true });
    withCookingCard(configOf(project), { iosCard: true });

    expect(targetsOf(project)).toHaveLength(1);
  });

  it('gives the button’s intent to both targets, which the button needs to do anything', () => {
    withCookingCard(configOf(appProject()), { iosCard: true });

    expect(fs.readdirSync(path.join(iosRoot, 'CookingActivity'))).toEqual(expect.arrayContaining(['CookingStepIntent.swift', 'CookingActivityAttributes.swift', 'Info.plist']));
    expect(fs.readdirSync(path.join(iosRoot, 'RecipelyDev', 'RecipelyCookingCard'))).toEqual(['CookingStepIntent.swift']);
  });

  it('points Xcode at the intent’s real path, with no group path in front of it', () => {
    const project = appProject();

    withCookingCard(configOf(project), { iosCard: true });

    const group = Object.values(project.hash.project.objects.PBXGroup).find((g) => g.name === 'RecipelyCookingCard');
    expect(group.path).toBeUndefined();
    const paths = Object.values(project.pbxFileReferenceSection()).map((file) => file.path);
    expect(paths).toContain('"RecipelyDev/RecipelyCookingCard/CookingStepIntent.swift"');
  });
});
