import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

export interface LayoutDirectionProps {
  isRightToLeft: boolean;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}
