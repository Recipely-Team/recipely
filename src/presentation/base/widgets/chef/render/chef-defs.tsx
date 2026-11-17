import { ClipPath, Defs, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';
import { ValueConstants } from '@core/constants';
import type { ChefGradient } from '@presentation/base/widgets/chef/model/chef-gradient';
import { chefGeometry } from '@presentation/base/widgets/chef/model/chef-geometry';

const DIRECTION = chefGeometry.gradientDirection;
const MID = chefGeometry.gradientMid;

export interface ChefDefsProps {
  gradients: readonly ChefGradient[];
  /** This chef's id prefix, so two chefs never share a gradient. */
  prefix: string;
}

/** The gradients and clip paths of one chef, as SVG `<defs>`. */
export const ChefDefs = ({ gradients, prefix }: ChefDefsProps): React.JSX.Element => (
  <Defs>
    {gradients.map((g) => {
      const id = `${prefix}${g.key}`;
      if (g.kind === 'clip') {
        return (
          <ClipPath key={id} id={id}>
            <Path d={g.d} />
          </ClipPath>
        );
      }
      const stops = g.stops.map(([offset, color, opacity], i) => <Stop key={i} offset={offset} stopColor={color} stopOpacity={opacity ?? ValueConstants.one} />);
      if (g.kind === 'radial') {
        return (
          <RadialGradient key={id} id={id} cx={g.cx ?? MID} cy={g.cy ?? MID} r={g.r ?? MID}>
            {stops}
          </RadialGradient>
        );
      }
      const [x1, y1, x2, y2] = DIRECTION[g.direction ?? 'down'];
      return (
        <LinearGradient key={id} id={id} x1={x1} y1={y1} x2={x2} y2={y2}>
          {stops}
        </LinearGradient>
      );
    })}
  </Defs>
);
