import { StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { ValueConstants } from '@core/constants';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { borderWidths, controlSizes, fontSizes, fontWeights, opacities, radii, spacing } from '@presentation/base/theme';
import { GamesMetrics as M } from '@presentation/app/games/model/games-metrics';

export interface GameCardProps {
  name: string;
  kind: string;
  blurb: string;
  play: string;
  /** The game's cover, served from the game's own origin so it updates with the game. */
  cover: string;
  onPress: () => void;
}

/** One game in the hub: its cover (a real frame of the game), the kind, name, a line about it and Play. */
export const GameCard = ({ name, kind, blurb, play, cover, onPress }: GameCardProps): React.JSX.Element => {
  const colors = useTheme().colors;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${play}: ${name}. ${blurb}`}
      style={({ pressed }) => [styles.card, { backgroundColor: colors.cardBackground, borderColor: colors.cardBorder, opacity: pressed ? opacities.pressed : opacities.full }]}
    >
      <Image source={{ uri: cover }} style={[styles.art, { backgroundColor: colors.primaryLight }]} contentFit="cover" transition={M.coverFadeMs} accessibilityIgnoresInvertColors />
      <View style={styles.body}>
        <SizedText size={fontSizes.small} weight={fontWeights.bold} color={colors.primary}>
          {kind}
        </SizedText>
        <SizedText size={fontSizes.heading} weight={fontWeights.bold}>
          {name}
        </SizedText>
        <SizedText size={fontSizes.small} color={colors.textSubtle}>
          {blurb}
        </SizedText>
        <View style={[styles.play, { backgroundColor: colors.primary }]}>
          <Ionicons name="play" size={fontSizes.medium} color={colors.primaryText} />
          <SizedText size={fontSizes.medium} weight={fontWeights.bold} color={colors.primaryText}>
            {play}
          </SizedText>
        </View>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: { flex: ValueConstants.one, borderRadius: radii.xl, borderWidth: borderWidths.hairline, overflow: 'hidden' },
  art: { width: '100%', aspectRatio: M.artAspect },
  body: { padding: spacing.lg, gap: spacing.xs },
  play: { flexDirection: 'row', alignSelf: 'flex-start', alignItems: 'center', gap: spacing.xs, minHeight: controlSizes.button, paddingHorizontal: spacing.xl, borderRadius: radii.round, marginTop: spacing.sm },
});
