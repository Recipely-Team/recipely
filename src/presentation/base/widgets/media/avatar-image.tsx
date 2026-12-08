import { StyleSheet, View } from 'react-native';
import { ReadableText } from '@presentation/base/widgets/text/readable-text';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { fontWeights, durations } from '@presentation/base/theme';
import { AVATAR_INITIALS_FONT_RATIO } from '@presentation/base/widgets/media/avatar-initials-font-ratio';
import { CharConstants, ValueConstants } from '@core/constants';
import { isBlank } from '@core/guards/type-guards';

export interface AvatarImageProps {
  uri?: string | undefined;
  /** Empty for nobody in particular — a signed-out visitor — which draws the person mark. */
  name: string;
  size: number;
}

/** The icon's share of the circle, so the mark keeps its proportions at every size. */
const PERSON_ICON_RATIO = 0.55;

const initialsFor = (name: string): string => {
  const trimmed = name.trim();
  if (trimmed.length === ValueConstants.zero) return CharConstants.questionMark;
  const parts = trimmed.split(/\s+/);
  const first = parts[ValueConstants.zero]?.[ValueConstants.zero] ?? CharConstants.empty;
  const second = parts.length > ValueConstants.one ? (parts[parts.length - ValueConstants.one]?.[ValueConstants.zero] ?? CharConstants.empty) : CharConstants.empty;
  return (first + second).toUpperCase();
};

/**
 * Circular avatar: a photo, else the person's initials, else the person mark.
 *
 * @remarks
 * - **No name, no initials.** Signed out, the header used to build initials
 *   from a placeholder display name and show "RU" — which reads as an account
 *   that is signed in. Nobody's avatar is a generic mark, not somebody's
 *   letters.
 */
export const AvatarImage = ({ uri, name, size }: AvatarImageProps): React.JSX.Element => {
  const colors = useTheme().colors;
  const borderRadius = size / ValueConstants.two;

  if (uri !== undefined && uri.length > ValueConstants.zero) {
    return (
      <Image
        source={{ uri }}
        style={{ width: size, height: size, borderRadius }}
        contentFit="cover"
        // The person's name is always beside it, or on the button it sits in.
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        // Avatars repeat across a list; cache them.
        cachePolicy="memory-disk"
        transition={durations.imageFade}
        recyclingKey={uri}
      />
    );
  }

  // The fallback uses the primary gradient so it lifts off pale backgrounds.
  return (
    <LinearGradient
      colors={[colors.primaryGradientStart, colors.primaryGradientEnd]}
      start={{ x: ValueConstants.zero, y: ValueConstants.zero }}
      end={{ x: ValueConstants.one, y: ValueConstants.one }}
      style={[styles.fallback, { width: size, height: size, borderRadius }]}
    >
      <View style={styles.innerOverlay}>
        {isBlank(name) ? (
          <Ionicons name="person" size={size * PERSON_ICON_RATIO} color={colors.primaryText} />
        ) : (
          <ReadableText
            style={[
              styles.initials,
              { fontSize: size * AVATAR_INITIALS_FONT_RATIO, color: colors.primaryText },
            ]}
          >
            {initialsFor(name)}
          </ReadableText>
        )}
      </View>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  innerOverlay: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    fontWeight: fontWeights.bold,
  },
});
