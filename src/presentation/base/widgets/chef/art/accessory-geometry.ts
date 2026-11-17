import { chefColors as c } from '@presentation/base/theme/colors/palette/chef-colors';
import { chefGeometry as geo } from '@presentation/base/widgets/chef/model/chef-geometry';
import type { ChefNode } from '@presentation/base/widgets/chef/model/chef-node';
import { ellipse, group, path, rect } from '@presentation/base/widgets/chef/art/shapes-geometry';

/** A bow tie or scarf at the neck; any other accessory is not worn here. */
export const neckAccessoryArt = (id: string): ChefNode | null => {
  const [nx, ny] = geo.neck;
  if (id === 'bowtie') {
    const wing = (dir: number): ChefNode =>
      path(`M${nx} ${ny}L${nx + 20 * dir} ${ny - 10}Q${nx + 24 * dir} ${ny} ${nx + 20 * dir} ${ny + 10}Z`, {
        fill: c.bowtie.fill,
        stroke: c.bowtie.line,
        strokeWidth: 1.6,
        strokeLinejoin: 'round',
      });
    return group([wing(-1), wing(1), rect(nx - 5, ny - 5.5, 10, 11, 3.5, { fill: c.bowtie.line })]);
  }
  if (id === 'scarf') {
    return group([
      path(`M${nx - 44} ${ny - 14}Q${nx} ${ny + 12} ${nx + 44} ${ny - 14}L${nx + 46} ${ny - 2}Q${nx} ${ny + 26} ${nx - 46} ${ny - 2}Z`, {
        fill: c.scarf.fill,
        stroke: c.scarf.line,
        strokeWidth: 1.6,
      }),
      path(`M${nx + 12} ${ny + 4}L${nx + 22} ${ny + 38}L${nx + 38} ${ny + 32}L${nx + 28} ${ny}Z`, { fill: c.scarf.tail }),
      path(`M${nx + 16} ${ny + 30}L${nx + 34} ${ny + 26}`, { stroke: c.scarf.stripe, strokeWidth: 2 }),
    ]);
  }
  return null;
};

/** Round glasses over both eyes, joined by a little bridge. */
export const glassesArt = (): ChefNode => {
  const [left, right] = geo.eyes;
  return group(
    [
      ...geo.eyes.map(([x, y, s]) => ellipse(x, y, 17 * s, 16, { fill: c.glassTint })),
      path(`M${left[0] + 17 * left[2]} ${left[1] - 3}Q${(left[0] + right[0]) / 2} ${left[1] - 9} ${right[0] - 17 * right[2]} ${right[1] - 3}`),
    ],
    { fill: 'none', stroke: c.ink, strokeWidth: 3, strokeLinecap: 'round' },
  );
};
