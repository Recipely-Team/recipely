import { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { CharConstants, ValueConstants } from '@core/constants';
import type { SharedValue } from 'react-native-reanimated';
import type { ChefNode } from '@presentation/base/widgets/chef/model/chef-node';
import type { ChefKeyframe } from '@presentation/base/widgets/chef/motion/chef-keyframe';
import type { ChefTrack } from '@presentation/base/widgets/chef/motion/chef-track';
import { chefOrigins } from '@presentation/base/widgets/chef/motion/origins-geometry';
import { poseTransform, restPose } from '@presentation/base/widgets/chef/motion/rest-pose-animation';
import { ChefMotionGroup } from '@presentation/base/widgets/chef/render/chef-motion-group';
import { ChefVoiceMouth } from '@presentation/base/widgets/chef/render/chef-voice-mouth';

/** What every node of one chef shares while it is drawn. */
interface ChefDrawContext {
  readonly prefix: string;
  /** Null for a still chef: its groups are plain SVG at their rest pose, with nothing animated. */
  readonly clock: SharedValue<number> | null;
  /** The live voice level while the chef speaks; the mouth follows it instead of its loop. */
  readonly voice: SharedValue<number> | null;
  readonly tracks: Readonly<Record<string, ChefTrack>> | null;
  readonly rest: Readonly<Record<string, Omit<ChefKeyframe, 'at'>>>;
}

export interface ChefNodeViewProps {
  node: ChefNode;
  context: ChefDrawContext;
}

/** The props with an `undefined` value left out — react-native-svg takes no explicit `undefined`. */
/** The mouth group the speaking mood animates (`face-geometry.ts`). */
const TALK_MOTION = 'talk';

const definedOnly = <T extends Record<string, unknown>>(props: T): { [K in keyof T]?: Exclude<T[K], undefined> } =>
  Object.fromEntries(Object.entries(props).filter(([, value]) => value !== undefined)) as { [K in keyof T]?: Exclude<T[K], undefined> };

/** `@sk` → `url(#<prefix>sk)`; any other value passes through. */
const paint = (value: string | undefined, prefix: string): string | undefined =>
  value?.startsWith(CharConstants.at) === true ? `url(#${prefix}${value.slice(ValueConstants.one)})` : value;

/**
 * Draws one node of the chef and, for a group, everything inside it.
 *
 * @remarks
 * - **A named motion group** of a moving chef becomes an animated group following
 *   its track; in a still chef it is a plain group at its rest pose, so a grid of
 *   still chefs mounts no animated component at all.
 */
export const ChefNodeView = ({ node, context }: ChefNodeViewProps): React.JSX.Element => {
  const { prefix } = context;
  const common = definedOnly({
    fill: paint(node.fill, prefix),
    stroke: paint(node.stroke, prefix),
    strokeWidth: node.strokeWidth,
    opacity: node.opacity,
    strokeLinecap: node.strokeLinecap,
    strokeLinejoin: node.strokeLinejoin,
    transform: node.transform,
    clipPath: paint(node.clipPath, prefix),
  });
  switch (node.kind) {
    case 'path':
      return <Path {...common} d={node.d} />;
    case 'ellipse':
      return <Ellipse {...common} cx={node.cx ?? ValueConstants.zero} cy={node.cy ?? ValueConstants.zero} rx={node.rx} ry={node.ry} />;
    case 'circle':
      return <Circle {...common} cx={node.cx ?? ValueConstants.zero} cy={node.cy ?? ValueConstants.zero} r={node.r} />;
    case 'rect':
      return <Rect {...common} x={node.x} y={node.y} width={node.width} height={node.height} rx={node.rx ?? ValueConstants.zero} />;
    case 'group': {
      const children = node.children.map((child, i) => <ChefNodeView key={i} node={child} context={context} />);
      const motion = node.motion;
      const plain = <G {...common}>{children}</G>;
      if (motion === undefined) return plain;
      const rest = context.rest[motion] ?? context.rest[motion.replace(/\d+$/, CharConstants.empty)];
      if (context.clock === null) {
        const pose = restPose(rest);
        return (
          <G {...common}>
            <G transform={poseTransform(chefOrigins[motion], pose)} opacity={pose.opacity}>
              {children}
            </G>
          </G>
        );
      }
      const group = { clock: context.clock, track: context.tracks?.[motion], rest, origin: chefOrigins[motion] };
      return (
        <G {...common}>
          {motion === TALK_MOTION && context.voice !== null ? (
            <ChefVoiceMouth {...group} voice={context.voice}>
              {children}
            </ChefVoiceMouth>
          ) : (
            <ChefMotionGroup {...group}>{children}</ChefMotionGroup>
          )}
        </G>
      );
    }
  }
};
