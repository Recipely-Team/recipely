const { applyTv } = require('../withAndroidTv');

const manifest = () => ({
  manifest: {
    'uses-feature': [{ $: { 'android:name': 'android.hardware.camera', 'android:required': 'true' } }],
    application: [{ activity: [{ $: { 'android:name': '.MainActivity' }, 'intent-filter': [{ action: [{ $: { 'android:name': 'android.intent.action.MAIN' } }], category: [{ $: { 'android:name': 'android.intent.category.LAUNCHER' } }] }] }] }],
  },
});

describe('withAndroidTv', () => {
  it('adds the TV launcher entry to the launcher activity, once', () => {
    const m = applyTv(applyTv(manifest()));
    const cats = m.manifest.application[0].activity[0]['intent-filter'][0].category.map((c) => c.$['android:name']);
    expect(cats).toEqual(['android.intent.category.LAUNCHER', 'android.intent.category.LEANBACK_LAUNCHER']);
  });

  it('makes everything a TV lacks optional (including a required camera)', () => {
    const f = applyTv(manifest()).manifest['uses-feature'];
    const req = Object.fromEntries(f.map((x) => [x.$['android:name'], x.$['android:required']]));
    expect(req['android.hardware.camera']).toBe('false');
    expect(req['android.hardware.touchscreen']).toBe('false');
    expect(req['android.software.leanback']).toBe('false');
    expect(Object.values(req).every((v) => v === 'false')).toBe(true);
  });
});
