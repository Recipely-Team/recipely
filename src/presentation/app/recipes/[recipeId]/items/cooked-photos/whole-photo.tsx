import { StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { durations } from '@presentation/base/theme';

export interface WholePhotoProps {
  url: string;
  accessibilityLabel: string;
}

/** A photo shown whole on the viewer's black ground, never cropped. */
export const WholePhoto = ({ url, accessibilityLabel }: WholePhotoProps): React.JSX.Element => (
  <Image
    source={{ uri: url }}
    style={StyleSheet.absoluteFill}
    contentFit="contain"
    cachePolicy="memory-disk"
    transition={durations.imageFade}
    recyclingKey={url}
    accessible
    accessibilityLabel={accessibilityLabel}
  />
);
