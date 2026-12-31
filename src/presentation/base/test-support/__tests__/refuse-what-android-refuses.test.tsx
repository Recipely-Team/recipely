/** The guard in `config/refuse-what-android-refuses.js`: a suite cannot render what blanks the Android app. */
import { Text, View } from 'react-native';
import type { AccessibilityRole } from 'react-native';
import { renderComponent } from '@presentation/base/test-support/render-component';

const Row = ({ kind }: { kind: AccessibilityRole }): React.JSX.Element => <View accessibilityRole={kind} />;

it('refuses a role Android does not know, even when it arrives through a prop', () => {
  expect(() => renderComponent(<Row kind={'listitem' as AccessibilityRole} />)).toThrow(/blanks the whole Android app/);
});

it('refuses a stray number beside the views', () => {
  const count: number = 0;
  expect(() => renderComponent(<View>{count && <Text>rows</Text>}</View>)).toThrow(/outside a <Text>/);
});

it('lets a known role and ordinary children through', () => {
  expect(() => renderComponent(<View accessibilityRole="button">{[null, false, <Text key="a">Save</Text>]}</View>)).not.toThrow();
});
