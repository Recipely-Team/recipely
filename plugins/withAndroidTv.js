const { withAndroidManifest } = require('expo/config-plugins');

/**
 * Lets the app install and appear on Android TV (owner, 2026-11-24: "user should be able to use
 * remote controller easily").
 *
 * - **Leanback launcher**: the main activity also lists itself for the TV home screen.
 * - **Nothing a TV lacks is required**: touchscreen, camera, microphone, GPS and Wi-Fi become
 *   optional features, so Play and the TV installer do not reject the app; the app already
 *   degrades (no camera → no fridge scan) where a feature is missing.
 * - `android.software.leanback` is optional too: the same APK serves phones and TVs.
 * - Idempotent; `android/` is regenerated on every prebuild, so this must be a plugin.
 */
const OPTIONAL_FEATURES = [
  'android.software.leanback',
  'android.hardware.touchscreen',
  'android.hardware.camera',
  'android.hardware.camera.autofocus',
  'android.hardware.microphone',
  'android.hardware.location.gps',
  'android.hardware.wifi',
];
const LAUNCHER = 'android.intent.category.LAUNCHER';
const LEANBACK = 'android.intent.category.LEANBACK_LAUNCHER';

/** Applies the TV changes to a parsed AndroidManifest (the object `withAndroidManifest` gives). */
const applyTv = (androidManifest) => {
  const m = androidManifest.manifest;
  const features = m['uses-feature'] ?? [];
  for (const name of OPTIONAL_FEATURES) {
    const found = features.find((f) => f.$['android:name'] === name);
    if (found) found.$['android:required'] = 'false';
    else features.push({ $: { 'android:name': name, 'android:required': 'false' } });
  }
  m['uses-feature'] = features;
  for (const activity of m.application?.[0]?.activity ?? []) {
    for (const filter of activity['intent-filter'] ?? []) {
      const cats = filter.category ?? [];
      if (cats.some((c) => c.$['android:name'] === LAUNCHER) && !cats.some((c) => c.$['android:name'] === LEANBACK)) cats.push({ $: { 'android:name': LEANBACK } });
    }
  }
  return androidManifest;
};

const withAndroidTv = (config) => withAndroidManifest(config, (c) => {
  c.modResults = applyTv(c.modResults);
  return c;
});

module.exports = withAndroidTv;
module.exports.applyTv = applyTv;
