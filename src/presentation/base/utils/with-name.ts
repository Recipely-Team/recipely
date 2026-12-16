const NAME_SLOT = '{name}';

/** Puts a person's name into a catalogue sentence. A function replacer, so a `$&` in a name stays as typed. */
export const withName = (template: string, name: string): string => template.replace(NAME_SLOT, () => name);
