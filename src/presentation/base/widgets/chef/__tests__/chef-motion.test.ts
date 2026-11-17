import { sampleTrack } from '@presentation/base/widgets/chef/motion/sample-track-animation';
import { toMatrix } from '@presentation/base/widgets/chef/motion/matrix-animation';
import { chefMotion } from '@presentation/base/widgets/chef/motion/chef-motion-animation';
import { track } from '@presentation/base/widgets/chef/motion/track-builders-animation';
import { ChefMood } from '@presentation/base/widgets/chef/model/chef-mood';
import { chefPoses } from '@presentation/base/widgets/chef/model/chef-poses';

const REST = { rotate: 10, tx: 0, ty: 0, sx: 1, sy: 1, opacity: 1 };
const LOOP = track(1000, [[[0, 1], { rotate: 0 }], [0.5, { rotate: 20, ty: -4 }]]);

describe('chef motion', () => {
  it('starts each loop on its first keyframe and peaks half-way', () => {
    expect(sampleTrack(LOOP, REST, 0).rotate).toBeCloseTo(0);
    expect(sampleTrack(LOOP, REST, 500)).toMatchObject({ rotate: 20, ty: -4 });
    expect(sampleTrack(LOOP, REST, 1500).rotate).toBeCloseTo(20);
  });

  it('eases between keyframes rather than moving linearly', () => {
    const quarter = sampleTrack(LOOP, REST, 250).rotate;
    expect(quarter).toBeGreaterThan(0);
    expect(quarter).toBeCloseTo(10, 0);
    expect(sampleTrack(LOOP, REST, 50).rotate).toBeLessThan(2);
  });

  it('keeps the rest value for anything a keyframe leaves out', () => {
    const scaleOnly = track(1000, [[[0, 1], { sx: 1 }], [0.5, { sx: 2 }]]);
    expect(sampleTrack(scaleOnly, REST, 500)).toMatchObject({ rotate: 10, sx: 2 });
  });

  it('plays an alternate loop backwards on every other turn', () => {
    const there = track(1000, [[0, { rotate: 0 }], [1, { rotate: 10 }]], { isAlternate: true });
    expect(sampleTrack(there, REST, 900).rotate).toBeGreaterThan(9);
    expect(sampleTrack(there, REST, 1900).rotate).toBeLessThan(1);
  });

  it('builds a matrix that turns about the pivot, leaving the pivot in place', () => {
    const [a, b, c, d, e, f] = toMatrix([10, 20], 90, 0, 0, 1, 1);
    expect(a * 10 + c * 20 + e).toBeCloseTo(10);
    expect(b * 10 + d * 20 + f).toBeCloseTo(20);
    expect(a).toBeCloseTo(0);
    expect(b).toBeCloseTo(1);
  });

  it('gives every mood its loops and rests on the pose angles', () => {
    for (const mood of Object.values(ChefMood)) {
      const { tracks, rest } = chefMotion(mood);
      expect(tracks['blink']).toBeDefined();
      expect(rest['armL']?.rotate).toBe(chefPoses[mood].a);
      expect(rest['armR']?.rotate).toBe(chefPoses[mood].b);
    }
    expect(chefMotion(ChefMood.Speaking).tracks['talk']).toBeDefined();
    expect(chefMotion(ChefMood.Idle).tracks['talk']).toBeUndefined();
  });
});
