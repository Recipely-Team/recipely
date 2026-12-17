import { StyleSheet, View } from 'react-native';
import { ActivityLevel } from '@domain/diary/goals/activity-level';
import type { BodyFieldType } from '@domain/diary/goals/body-field';
import { BodySex } from '@domain/diary/goals/body-sex';
import { GoalAim } from '@domain/diary/goals/goal-aim';
import { UnitSystem, type UnitSystemType } from '@domain/recipes/ingredients/unit-system';
import { SegmentedTabs } from '@presentation/base/widgets/diary/segmented-tabs';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { fontSizes, fontWeights, lineHeights, spacing } from '@presentation/base/theme';
import { ActivityOptionRow } from '@presentation/app/diary/items/goals/activity-option-row';
import { BodyNumberField } from '@presentation/app/diary/items/goals/body-number-field';
import { bodyRangeText } from '@presentation/app/diary/model/goals/body-range-text';
import type { BodyFormFieldType } from '@presentation/app/diary/model/goals/body-form-field';
import type { GoalsWorkOut } from '@presentation/app/diary/model/goals/goals-work-out';
import { useLocale, useTranslations } from '@presentation/i18n';

export interface WorkOutFormProps {
  workOut: GoalsWorkOut;
}

/** The questions behind "Work out my goals" (design board → Work out my goals). */
export const WorkOutForm = ({ workOut }: WorkOutFormProps): React.JSX.Element => {
  const t = useTranslations();
  const locale = useLocale();
  const strings = t.diary.workOut;
  const { form } = workOut;
  const box = (field: BodyFormFieldType, unit: string) => ({
    unit,
    value: form.values[field],
    onChange: (value: string) => workOut.type(field, value),
  });
  const errorOf = (field: BodyFieldType): string | null =>
    workOut.wrongFields.includes(field) ? bodyRangeText(t, locale, field, form.isImperial) : null;
  const units: UnitSystemType = form.isImperial ? UnitSystem.Imperial : UnitSystem.Metric;

  return (
    <View style={styles.stack}>
      <View style={styles.group}>
        <Question text={strings.aim} />
        <SegmentedTabs
          options={Object.values(GoalAim).map((key) => ({ key, label: strings.aims[key] }))}
          value={form.aim}
          onChange={(aim) => workOut.change({ aim })}
        />
      </View>
      <View style={styles.group}>
        <SegmentedTabs
          options={[
            { key: UnitSystem.Metric, label: strings.metric },
            { key: UnitSystem.Imperial, label: strings.imperial },
          ]}
          value={units}
          onChange={(key) => workOut.setImperial(key === UnitSystem.Imperial)}
        />
        <View style={styles.fields}>
          <BodyNumberField
            label={strings.height}
            boxes={form.isImperial ? [box('feet', strings.units.feet), box('inches', strings.units.inches)] : [box('cm', strings.units.cm)]}
            error={errorOf('heightCm')}
          />
          <BodyNumberField
            label={strings.weight}
            boxes={[form.isImperial ? box('pounds', strings.units.pounds) : box('kg', strings.units.kg)]}
            error={errorOf('weightKg')}
          />
        </View>
        <View style={styles.fields}>
          <BodyNumberField label={strings.age} boxes={[box('age', strings.units.years)]} error={errorOf('ageYears')} />
        </View>
      </View>
      <View style={styles.group}>
        <Question text={strings.sex} />
        <SegmentedTabs
          options={Object.values(BodySex).map((key) => ({ key, label: strings.sexes[key] }))}
          value={form.sex}
          onChange={(sex) => workOut.change({ sex })}
        />
        <SizedText size={fontSizes.small} muted>
          {strings.sexHint}
        </SizedText>
      </View>
      <View style={styles.group}>
        <Question text={strings.activity} />
        <View accessibilityRole="radiogroup" style={styles.group}>
          {Object.values(ActivityLevel).map((level) => (
            <ActivityOptionRow
              key={level}
              label={strings.activities[level]}
              hint={strings.activityHints[level]}
              isSelected={form.activity === level}
              onPress={() => workOut.change({ activity: level })}
            />
          ))}
        </View>
      </View>
      <SizedText size={fontSizes.small} muted ratio={lineHeights.normal}>
        {strings.note}
      </SizedText>
    </View>
  );
};

const Question = ({ text }: { text: string }): React.JSX.Element => (
  <SizedText size={fontSizes.caption} weight={fontWeights.semibold} muted>
    {text}
  </SizedText>
);

const styles = StyleSheet.create({
  stack: { gap: spacing.lg2 },
  group: { gap: spacing.sm },
  fields: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
});
