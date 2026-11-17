import type { ChefPose } from '@presentation/base/widgets/chef/model/chef-pose';
import type { ChefMoodType } from '@presentation/base/widgets/chef/model/chef-mood';

/** Every mood's pose, from the design board's rig (direction B). */
export const chefPoses: Readonly<Record<ChefMoodType, ChefPose>> = {
  idle: { eyes: 'open', mouth: 'closed', a: 34, b: -34, cheek: 0.6 },
  listening: { eyes: 'wide', mouth: 'closed', brows: 'up', a: 40, b: -40, t: -7, h: -4, cheek: 0.65 },
  speaking: { eyes: 'open', mouth: 'talk', a: 30, b: -56, cheek: 0.65 },
  thinking: { eyes: 'look', mouth: 'hmm', brows: 'think', a: 30, b: 150, t: 6, h: 4, fx: 'dots', noItem: true, front: true, cheek: 0.5 },
  sleeping: { eyes: 'closed', mouth: 'o', a: 20, b: -20, t: 9, h: 12, fx: 'zzz', cheek: 0.45, aura: 0.32 },
  happy: { eyes: 'happy', mouth: 'smile', a: 150, b: -150, fx: 'sparkle', cheek: 0.95 },
  hello: { eyes: 'open', mouth: 'smile', a: 150, b: -34, t: -4, cheek: 0.8 },
  goodbye: { eyes: 'happy', mouth: 'closed', a: 142, b: -30, t: 5, h: 3, cheek: 0.75 },
  surprised: { eyes: 'wide', mouth: 'o', brows: 'high', a: 110, b: -110, fx: 'bang', cheek: 0.5 },
  confused: { eyes: 'look2', mouth: 'wavy', brows: 'confused', a: 30, b: -160, t: 11, h: -6, fx: 'q', noItem: true, front: true, cheek: 0.5 },
  sorry: { eyes: 'sad', mouth: 'frown', brows: 'sad', a: -18, b: 18, t: -5, h: -8, fx: 'sweat', cheek: 0.55 },
  working: { eyes: 'down', mouth: 'tongue', a: -8, b: 30, t: 3, fx: 'pot', prop: 'stir', cheek: 0.7 },
  success: { eyes: 'wink', mouth: 'smile', a: 128, b: -34, thumb: true, fx: 'heart', cheek: 0.9 },
};
