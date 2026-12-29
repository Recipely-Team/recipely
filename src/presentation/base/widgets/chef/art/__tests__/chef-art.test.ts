import { neckAccessoryArt, glassesArt } from '@presentation/base/widgets/chef/art/accessory-geometry';
import { eyesArt, mouthArt } from '@presentation/base/widgets/chef/art/face-geometry';
import { hatArt } from '@presentation/base/widgets/chef/art/hat-geometry';

describe('the chef art', () => {
  it.each(['toque', 'beret', 'bandana', 'cap', 'crown', 'party'])('draws the %s hat', (id) => {
    expect(hatArt(id)).toMatchObject({ kind: 'group' });
  });

  it('draws no hat for a name it does not know, so a stale saved look never crashes the chef', () => {
    expect(hatArt('sombrero')).toBeNull();
  });

  it.each(['bowtie', 'scarf'])('draws the %s', (id) => {
    expect(neckAccessoryArt(id)).toMatchObject({ kind: 'group' });
  });

  it('draws nothing at the neck for an unknown accessory, and always draws glasses', () => {
    expect(neckAccessoryArt('necklace')).toBeNull();
    expect(glassesArt()).toMatchObject({ kind: 'group' });
  });

  it.each(['closed', 'small', 'wide', 'smile', 'o', 'frown', 'wavy', 'hmm', 'tongue', 'talk'])('draws the %s mouth', (kind) => {
    const mouth = mouthArt(kind);

    expect(mouth.kind === 'group' && mouth.children.length).toBeGreaterThan(0);
  });

  it('falls back to the closed mouth for an expression it does not know', () => {
    expect(mouthArt('whistle')).toEqual(mouthArt('closed'));
  });

  it('draws eyes for every gaze and mood without brows, and with each brow', () => {
    for (const kind of ['look', 'look2', 'down', 'happy', 'closed', 'sad', 'big']) expect(eyesArt(kind)).toMatchObject({ kind: 'group' });
    for (const brows of ['up', 'high', 'think', 'confused', 'sad', 'unknown-brow']) expect(eyesArt('look', brows)).toMatchObject({ kind: 'group' });
  });
});
