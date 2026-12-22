// Central registry of bundled binary assets (sounds, images used from code).
// Consumers import these constants instead of writing require() paths; the
// `@assets/*` alias (tsconfig paths, resolved by Metro and mapped in Jest)
// keeps the paths anchored at the repo root.
export const ALARM_SOUND_ASSET: number = require('@assets/sounds/alarm.mp3') as number;
export const APP_ICON_ASSET: number = require('@assets/images/icon.png') as number;
// The web's icon fonts, cut to the glyphs the app draws by scripts/subset-icon-fonts.mjs; keyed by font family.
// eslint-disable-next-line @typescript-eslint/no-require-imports -- a Metro asset; eslint-config-expo's list lacks woff2
const IONICONS_SUBSET: number = require('@assets/fonts/icons/ionicons-subset.woff2') as number;
// eslint-disable-next-line @typescript-eslint/no-require-imports -- a Metro asset; eslint-config-expo's list lacks woff2
const MATERIAL_COMMUNITY_SUBSET: number = require('@assets/fonts/icons/material-community-subset.woff2') as number;
export const WEB_ICON_FONT_ASSETS: Readonly<Record<string, number>> = {
  ionicons: IONICONS_SUBSET,
  'material-community': MATERIAL_COMMUNITY_SUBSET,
};
