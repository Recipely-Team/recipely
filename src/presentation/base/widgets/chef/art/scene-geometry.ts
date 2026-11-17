import type { ChefLook } from '@domain/chef/chef-look';
import { chefColors as c } from '@presentation/base/theme/colors/palette/chef-colors';
import { chefGeometry as geo } from '@presentation/base/widgets/chef/model/chef-geometry';
import type { ChefGradient } from '@presentation/base/widgets/chef/model/chef-gradient';
import type { ChefMoodType } from '@presentation/base/widgets/chef/model/chef-mood';
import type { ChefNode } from '@presentation/base/widgets/chef/model/chef-node';
import { chefPoses } from '@presentation/base/widgets/chef/model/chef-poses';
import { chefGradients } from '@presentation/base/widgets/chef/art/gradients-geometry';
import { cheeksArt, eyesArt, mouthArt } from '@presentation/base/widgets/chef/art/face-geometry';
import { headArt } from '@presentation/base/widgets/chef/art/head-geometry';
import { hatArt } from '@presentation/base/widgets/chef/art/hat-geometry';
import { apronArt, topArt } from '@presentation/base/widgets/chef/art/outfit-geometry';
import { armArt, handItemArt } from '@presentation/base/widgets/chef/art/arm-geometry';
import { glassesArt, neckAccessoryArt } from '@presentation/base/widgets/chef/art/accessory-geometry';
import { headEffectArt, potBackArt, potFrontArt, worldEffectArt } from '@presentation/base/widgets/chef/art/effects-geometry';
import { ellipse, group, path } from '@presentation/base/widgets/chef/art/shapes-geometry';

const HAND_ACCESSORIES = new Set(['spoon', 'whisk', 'mitt']);
const NECK_ACCESSORIES = new Set(['bowtie', 'scarf']);

/** Everything the renderer needs to draw one chef. */
interface ChefScene {
  readonly gradients: readonly ChefGradient[];
  readonly root: ChefNode;
}

/**
 * Builds the whole chef — one look in one mood — as a tree of shapes.
 *
 * @remarks
 * - **Layer order** back to front: aura, floor shadow, shoes and body, top,
 *   apron, neck accessory, arms (or the pot), head with hat, world effects.
 * - **Motion groups** (`root`, `sway`, `head`, `hat`, `aura`, the arms) are where
 *   the mood's animation tracks attach; the renderer finds them by name.
 * - Ported from the design board's `ChefRig` (direction B).
 */
export const chefScene = (look: ChefLook, mood: ChefMoodType): ChefScene => {
  const pose = chefPoses[mood];
  const aura = (c.aura as Readonly<Record<string, string | undefined>>)[look.aura];
  const top = c.top[look.top];
  const isHandAccessory = HAND_ACCESSORIES.has(look.accessory);
  const item = pose.prop !== undefined ? handItemArt(pose.prop) : isHandAccessory && look.accessory !== 'mitt' && pose.noItem !== true ? handItemArt(look.accessory) : null;
  const arms = group([
    armArt({ side: 'L', angle: pose.a, sleeve: top.fill, sleeveLine: top.line, item: null, isMitt: false, isThumbUp: pose.thumb === true }),
    armArt({ side: 'R', angle: pose.b, sleeve: top.fill, sleeveLine: top.line, item, isMitt: pose.prop === undefined && look.accessory === 'mitt', isThumbUp: false }),
  ]);
  const head = group(
    [
      headArt(aura ?? c.rimWithoutAura, look.hat !== 'none'),
      cheeksArt(pose.cheek),
      eyesArt(pose.eyes, pose.brows),
      mouthArt(pose.mouth),
      group([group([hatArt(look.hat)], { motion: 'hat' })], { transform: `translate(${geo.crown[0]} ${geo.crown[1]})` }),
      look.accessory === 'glasses' ? glassesArt() : null,
      headEffectArt(pose.fx),
    ],
    { motion: 'head' },
  );
  const isPot = pose.fx === 'pot';
  const body = group([
    ellipse(101, 231, 13.5, 7.5, { fill: '@sh' }),
    ellipse(139, 231, 13.5, 7.5, { fill: '@sh' }),
    ellipse(97, 229, 4, 2, { fill: c.white, opacity: 0.35 }),
    ellipse(135, 229, 4, 2, { fill: c.white, opacity: 0.35 }),
    path(geo.bodyPath, { fill: '@sk' }),
  ]);
  const root = group([
    aura === undefined ? null : group([ellipse(geo.auraCentre[0], geo.auraCentre[1], geo.auraRadius, geo.auraRadius, { fill: '@au' })], { motion: 'aura' }),
    ellipse(120, 236, 54, 5.5, { fill: c.ink, opacity: 0.12 }),
    group(
      [
        group(
          [
            body,
            topArt(look.top),
            apronArt(look.apron),
            NECK_ACCESSORIES.has(look.accessory) ? neckAccessoryArt(look.accessory) : null,
            isPot ? potBackArt() : null,
            pose.front === true ? null : arms,
            isPot ? potFrontArt() : null,
            head,
            pose.front === true ? arms : null,
          ],
          { motion: 'sway' },
        ),
      ],
      { motion: 'root' },
    ),
    worldEffectArt(pose.fx),
  ]);
  return { gradients: chefGradients(aura ?? c.white), root };
};
