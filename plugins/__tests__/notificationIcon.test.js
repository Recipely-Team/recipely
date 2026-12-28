const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const PROJECT_ROOT = path.join(__dirname, '..', '..');
const RGBA_COLOUR_TYPE = 6;
const OPAQUE = 255;
const { plugins } = require('../../app.json').expo;

/** Alpha of the top left pixel (no row filter changes the first pixel of the first row), 255 in a file without any. */
const cornerAlpha = (file) => {
  const png = fs.readFileSync(file);
  if (png[25] !== RGBA_COLOUR_TYPE) return OPAQUE;
  const data = [];
  for (let at = 8; at < png.length; at += png.readUInt32BE(at) + 12) {
    if (png.toString('latin1', at + 4, at + 8) === 'IDAT') data.push(png.subarray(at + 8, at + 8 + png.readUInt32BE(at)));
  }
  return zlib.inflateSync(Buffer.concat(data))[4];
};

describe('the notification icon', () => {
  it('has a clear background: Android paints every opaque pixel, so a full picture shows as a black square', () => {
    const [, options] = plugins.find((plugin) => plugin[0] === 'expo-notifications');

    expect(cornerAlpha(path.join(PROJECT_ROOT, options.icon))).toBe(0);
  });

  it('would catch the app icon, which has no clear pixel', () => {
    expect(cornerAlpha(path.join(PROJECT_ROOT, 'assets/images/icon.png'))).toBe(OPAQUE);
  });
});
