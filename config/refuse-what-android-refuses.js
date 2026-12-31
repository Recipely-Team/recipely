const fs = require('fs');
const path = require('path');

/**
 * Makes every rendered test fail on an element Android would refuse to draw.
 *
 * @remarks
 * - **Why.** One unknown `accessibilityRole` blanked the whole Android app after
 *   an AI recipe (docs/regressions.md, 2026-12-31). TypeScript accepts it, iOS
 *   ignores it, and the test renderer never asks a native view.
 * - **`check:structure` rule BK reads literals; this sees values.** A role that
 *   arrives through a prop, a table or a condition only exists once rendered.
 * - **Text straight inside a `View`** is the other half: `{count && <Row />}`
 *   puts a `0` there, which React Native refuses outside a `Text`.
 * - **The role list is read from the installed React Native**, never typed here.
 */
const DELEGATE = path.join(
  __dirname,
  '../node_modules/react-native/ReactAndroid/src/main/java/com/facebook/react/uimanager/ReactAccessibilityDelegate.kt',
);
const names = fs.readFileSync(DELEGATE, 'utf8').match(/enum class AccessibilityRole \{([^;]*);/)?.[1].match(/[A-Z_]+/g) ?? [];
const KNOWN_ROLES = new Set(names.map((name) => name.toLowerCase()));
if (!KNOWN_ROLES.has('button')) throw new Error('Cannot read AccessibilityRole from the installed React Native.');

const nameOf = (type) => (typeof type === 'string' ? type : (type?.displayName ?? type?.name ?? 'component'));
const isRawText = (child) => typeof child === 'number' || (typeof child === 'string' && child !== '');

const refuseWhatAndroidRefuses = (type, props) => {
  const role = props?.accessibilityRole;
  if (role !== undefined && role !== null && !KNOWN_ROLES.has(role)) {
    throw new Error(`<${nameOf(type)} accessibilityRole="${role}"> blanks the whole Android app: use the \`role\` prop or a role Android knows.`);
  }
  if (nameOf(type) !== 'View') return;
  const stray = [props?.children].flat(Infinity).find(isRawText);
  if (stray !== undefined) throw new Error(`<View> holds the text "${stray}" outside a <Text>: React Native refuses to draw it.`);
};

/** The JSX runtime with every element checked before it is created. */
module.exports = (runtime) => {
  const checked = (create) => (type, props, ...rest) => {
    refuseWhatAndroidRefuses(type, props);
    return create(type, props, ...rest);
  };
  const guarded = { ...runtime };
  for (const name of ['jsx', 'jsxs', 'jsxDEV']) if (runtime[name]) guarded[name] = checked(runtime[name]);
  return guarded;
};
