/**
 * The chef character's colours, from the Claude Design "Board · Chef" rig (direction B, "Mochi chef").
 *
 * @remarks
 * - **Fixed across themes.** The chef is an illustration with its own lighting; a
 *   dark theme changes the surface behind it, not the character.
 * - **Grouped by part.** Wardrobe colours are keyed by the catalogue ids in
 *   `@domain/chef/chef-catalogue`, so a new item is a new row here and there.
 */
export const chefColors = {
  ink: '#3A2430',
  mouth: '#7C2D3B',
  tongue: '#FF8E8E',
  cheek: '#FF8F7E',
  cheekFreckle: '#E0866A',
  skinLine: '#DE9C74',
  nose: '#EFA07C',
  orange: '#FF8A3D',
  white: '#FFFFFF',
  hairTop: '#F39C58',
  hairBottom: '#C0602D',
  hairLine: '#B4572A',
  hairShine: '#FFD2A8',
  eyeRim: '#FF9F70',
  shadowWarm: '#E39468',
  shadowBrown: '#5A2A10',
  skinStops: ['#FFFAF3', '#FFE9D4', '#F9D0AA', '#F0BB90'],
  eyeStops: ['#22121D', '#3D2130', '#6E3742'],
  hatWhiteStops: ['#FFFFFF', '#FCF7F1', '#ECE0D3'],
  hatWhiteLine: '#E4D6C7',
  shoeStops: ['#A2654B', '#6A3A2A'],
  potStops: ['#D9561A', '#FF9F5A', '#CC4D16'],
  potRim: '#B8481A',
  potShine: '#FFC08F',
  potDark: '#5A2E1E',
  potSoup: '#FFB547',
  potSoupShine: '#FFE0A0',
  woodStops: ['#E8B07A', '#B87444'],
  woodLine: '#A8673A',
  woodDark: '#C98854',
  steel: '#B9C2D3',
  steelDark: '#9AA4B6',
  sparkFill: '#FFC94A',
  sparkLine: '#F2A81D',
  zzz: '#8E7CC3',
  sweatFill: '#A8D8FF',
  sweatLine: '#6FB2EC',
  heartFill: '#FF6B81',
  heartLine: '#E04A63',
  glassTint: 'rgba(255,255,255,.22)',
  apronSeam: 'rgba(90,42,16,.12)',
  /** Aura glow behind the chef, one per catalogue aura. */
  aura: {
    sky: '#9ED3FF',
    peach: '#FFC7A6',
    mint: '#A9EBCB',
    lilac: '#CDB8FF',
    butter: '#FFE49A',
    rose: '#FFB8CB',
    coral: '#FF9E8A',
    cobalt: '#6F9BFF',
  },
  /** Tops: [fill, detail], plus the outline. */
  top: {
    jacket: { fill: '#FFFFFF', detail: '#E3D3C2', line: '#E2D2C0' },
    stripe: { fill: '#2F4BA8', detail: '#F4F7FF', line: '#22398A' },
    blazer: { fill: '#2F5BD6', detail: '#1B3C9A', line: '#183690' },
    polo: { fill: '#1FA97A', detail: '#0F7A56', line: '#0E6E4D' },
  },
  /** Aprons: [fill, trim]. */
  apron: {
    bib: { fill: '#FFF3E4', trim: '#FF8A3D' },
    denim: { fill: '#4C72D6', trim: '#F4F7FF' },
    terracotta: { fill: '#D9694A', trim: '#FFE7D6' },
    forest: { fill: '#2F7D5B', trim: '#D7F5E4' },
    plum: { fill: '#7A4A9E', trim: '#EBDDFA' },
    sunny: { fill: '#F2B233', trim: '#7A4A12' },
  },
  beret: { fill: '#2448B8', line: '#183690', shine: '#5B7FE0' },
  bandana: { fill: '#E4572E', line: '#B9401F', knot: '#D04A24' },
  capBand: '#1D2B4F',
  crown: { fill: '#FFC94A', line: '#E0A526', band: '#FFD96B', ruby: '#E5484D', sapphire: '#5B8CFF', emerald: '#3DD68C' },
  party: { fill: '#FF7AA2', line: '#E25585', pom: '#FFD166', pomLine: '#E8B23C' },
  bowtie: { fill: '#2F5BD6', line: '#1B3C9A' },
  scarf: { fill: '#E4572E', line: '#B9401F', tail: '#C94522', stripe: '#FFB59A' },
  mitt: { fill: '#FF8A65', line: '#E06A48', cuff: '#FBE3C8' },
  gold: '#FFD96B',
  /** The head's rim light when the chef wears no aura. */
  rimWithoutAura: '#FFD9B8',
} as const;
