const fs = require('node:fs');
const path = require('node:path');
const { withDangerousMod, withInfoPlist, withXcodeProject } = require('expo/config-plugins');

/**
 * Adds the widget extension that draws the cooking card on the iPhone lock screen
 * (`modules/recipely-cooking-card`). Android needs none of this.
 *
 * - **Off until it can be signed.** The extension is an app of its own to Apple: an App ID
 *   (`<bundle id>.cooking-activity`) and a provisioning profile per variant, which only the account owner
 *   can make. `iosCard: true` in app.json turns it on for every build; `RECIPELY_LIVE_ACTIVITY=1` turns it on
 *   for one local prebuild. The option lives in app.json, not in a CI variable, because it changes the native
 *   fingerprint and the update publisher has to compute the same one.
 * - **`NSSupportsLiveActivities` goes with the extension.** The module reads it and starts no Live Activity
 *   without it, so a build without the extension behaves as if the feature did not exist.
 * - **The button's intent is compiled in both targets.** The extension needs the type for the button, the
 *   app runs it; and App Intents metadata is not read out of a static pod (see withAssistantKit).
 */
const TARGET = 'CookingActivity';
const BUNDLE_ID_SUFFIX = 'cooking-activity';
const APP_GROUP_NAME = 'RecipelyCookingCard';
const INTENT = 'CookingStepIntent.swift';
const INFO_PLIST = 'Info.plist';
const INFO_KEY = 'NSSupportsLiveActivities';
const SOURCE_DIR = path.join('modules', 'recipely-cooking-card', 'ios');

const extensionSources = (projectRoot) =>
  ['Shared', 'Extension'].flatMap((folder) =>
    fs
      .readdirSync(path.join(projectRoot, SOURCE_DIR, folder))
      .filter((name) => name.endsWith('.swift'))
      .map((name) => path.join(folder, name)),
  );

const withInfoKey = (config, isOn) =>
  withInfoPlist(config, (mod) => {
    if (isOn) mod.modResults[INFO_KEY] = true;
    else delete mod.modResults[INFO_KEY];
    return mod;
  });

const withCopiedSources = (config) =>
  withDangerousMod(config, [
    'ios',
    (mod) => {
      const { projectRoot, platformProjectRoot, projectName } = mod.modRequest;
      const from = path.join(projectRoot, SOURCE_DIR);
      const extension = path.join(platformProjectRoot, TARGET);
      fs.rmSync(extension, { recursive: true, force: true });
      fs.mkdirSync(extension, { recursive: true });
      for (const file of extensionSources(projectRoot)) {
        fs.copyFileSync(path.join(from, file), path.join(extension, path.basename(file)));
      }
      fs.copyFileSync(path.join(from, 'Extension', INFO_PLIST), path.join(extension, INFO_PLIST));

      const app = path.join(platformProjectRoot, projectName, APP_GROUP_NAME);
      fs.mkdirSync(app, { recursive: true });
      fs.copyFileSync(path.join(from, 'Shared', INTENT), path.join(app, INTENT));
      return mod;
    },
  ]);

/** Hangs a group on the project's root group, the only one with neither a name nor a path. */
const addToRootGroup = (project, uuid) => {
  const groups = project.hash.project.objects.PBXGroup;
  for (const key of Object.keys(groups)) {
    if (typeof groups[key] === 'object' && groups[key].name === undefined && groups[key].path === undefined) {
      project.addToPbxGroup(uuid, key);
    }
  }
};

const configureTarget = (project, { bundleId, buildNumber, version }) => {
  for (const configuration of Object.values(project.pbxXCBuildConfigurationSection())) {
    const settings = configuration.buildSettings;
    if (settings?.PRODUCT_NAME !== `"${TARGET}"`) continue;
    Object.assign(settings, {
      APPLICATION_EXTENSION_API_ONLY: 'YES',
      CODE_SIGN_STYLE: 'Automatic',
      CURRENT_PROJECT_VERSION: `"${buildNumber}"`,
      GENERATE_INFOPLIST_FILE: 'YES',
      INFOPLIST_FILE: `"${TARGET}/${INFO_PLIST}"`,
      INFOPLIST_KEY_CFBundleDisplayName: 'Recipely',
      MARKETING_VERSION: `"${version}"`,
      PRODUCT_BUNDLE_IDENTIFIER: `"${bundleId}.${BUNDLE_ID_SUFFIX}"`,
      SWIFT_VERSION: '5.0',
      TARGETED_DEVICE_FAMILY: '"1,2"',
    });
  }
};

/** Read by name, quotes off: `pbxTargetByName` compares comments and misses a target added by `addTarget`. */
const hasTarget = (project) =>
  Object.values(project.pbxNativeTargetSection()).some((target) => target.name?.replace(/"/g, '') === TARGET);

const withExtensionTarget = (config) =>
  withXcodeProject(config, (mod) => {
    const project = mod.modResults;
    if (hasTarget(project)) return mod;
    const { projectRoot, projectName } = mod.modRequest;
    const app = project.getFirstTarget().uuid;
    const sources = extensionSources(projectRoot).map((file) => path.basename(file));

    const group = project.addPbxGroup([...sources, INFO_PLIST], TARGET, TARGET);
    addToRootGroup(project, group.uuid);

    // The `xcode` library writes the embed step only when these sections exist.
    const { objects } = project.hash.project;
    objects.PBXTargetDependency = objects.PBXTargetDependency ?? {};
    objects.PBXContainerItemProxy = objects.PBXContainerItemProxy ?? {};
    const target = project.addTarget(TARGET, 'app_extension', TARGET);
    project.addBuildPhase(sources, 'PBXSourcesBuildPhase', 'Sources', target.uuid);
    project.addBuildPhase([], 'PBXResourcesBuildPhase', 'Resources', target.uuid);
    project.addBuildPhase([], 'PBXFrameworksBuildPhase', 'Frameworks', target.uuid);
    configureTarget(project, {
      bundleId: mod.ios?.bundleIdentifier,
      buildNumber: mod.ios?.buildNumber ?? '1',
      version: mod.version,
    });

    // A group without a path: one with a path would be put in front of the file's own.
    const appGroup = project.pbxCreateGroup(APP_GROUP_NAME);
    addToRootGroup(project, appGroup);
    project.addSourceFile(`${projectName}/${APP_GROUP_NAME}/${INTENT}`, { target: app }, appGroup);
    return mod;
  });

const withCookingCard = (config, options = {}) => {
  const isOn = options.iosCard === true || process.env.RECIPELY_LIVE_ACTIVITY === '1';
  const next = withInfoKey(config, isOn);
  return isOn ? withExtensionTarget(withCopiedSources(next)) : next;
};

module.exports = withCookingCard;
module.exports.INFO_KEY = INFO_KEY;
