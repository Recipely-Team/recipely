import { ActivityLevel } from '@domain/diary/goals/activity-level';
import { BodySex } from '@domain/diary/goals/body-sex';
import { GoalAim } from '@domain/diary/goals/goal-aim';
import { en } from '@presentation/i18n/locales/en';
import type { BodyForm } from '@presentation/app/diary/model/goals/body-form';
import { bodyRangeText } from '@presentation/app/diary/model/goals/body-range-text';
import { readBodyForm } from '@presentation/app/diary/model/goals/read-body-form';
import { switchBodyUnits } from '@presentation/app/diary/model/goals/switch-body-units';

const metric: BodyForm = {
  aim: GoalAim.Keep,
  isImperial: false,
  sex: BodySex.Female,
  activity: ActivityLevel.Light,
  values: { age: '30', cm: '170', kg: '65', feet: '', inches: '', pounds: '' },
};
const imperial: BodyForm = { ...metric, isImperial: true, values: { age: '30', cm: '', kg: '', feet: '5', inches: '7', pounds: '143' } };

describe('readBodyForm', () => {
  it('reads metric boxes as they are', () => {
    expect(readBodyForm(metric)).toEqual({ ageYears: 30, heightCm: 170, weightKg: 65, sex: BodySex.Female });
  });

  it('converts feet, inches and pounds to centimetres and kilograms', () => {
    const body = readBodyForm(imperial);
    expect(body.heightCm).toBeCloseTo(170.18, 1);
    expect(body.weightKg).toBeCloseTo(64.86, 1);
  });

  it('reads a decimal comma typed on a Turkish keyboard', () => {
    expect(readBodyForm({ ...metric, values: { ...metric.values, kg: '65,5' } }).weightKg).toBe(65.5);
  });

  it('treats empty inches as zero inches, since "5 ft" is a height', () => {
    expect(readBodyForm({ ...imperial, values: { ...imperial.values, inches: '' } }).heightCm).toBeCloseTo(152.4, 1);
  });

  it('reads an empty box as NaN so the domain refuses the form', () => {
    expect(readBodyForm({ ...metric, values: { ...metric.values, age: '' } }).ageYears).toBeNaN();
    expect(readBodyForm({ ...imperial, values: { ...imperial.values, feet: '' } }).heightCm).toBeNaN();
  });
});

describe('switchBodyUnits', () => {
  it('returns the same form when the units do not change', () => {
    expect(switchBodyUnits(metric, false)).toBe(metric);
  });

  it('carries the metric answers into feet, inches and pounds', () => {
    const switched = switchBodyUnits(metric, true);
    expect(switched.isImperial).toBe(true);
    expect(switched.values).toMatchObject({ feet: '5', inches: '7', pounds: '143' });
    expect(switched.values.age).toBe('30');
  });

  it('carries the imperial answers back into centimetres and kilograms', () => {
    const switched = switchBodyUnits(imperial, false);
    expect(switched.isImperial).toBe(false);
    expect(switched.values).toMatchObject({ cm: '170', kg: '65' });
  });

  it('leaves the converted boxes empty when the old ones were not filled in', () => {
    const blank: BodyForm = { ...metric, values: { ...metric.values, cm: '', kg: '' } };
    expect(switchBodyUnits(blank, true).values).toMatchObject({ feet: '', inches: '', pounds: '' });
  });
});

describe('bodyRangeText', () => {
  it('says adults only for the age box', () => {
    expect(bodyRangeText(en, 'en', 'ageYears', false)).toBe(en.diary.workOut.adultsOnly);
  });

  it('gives the metric height and weight ranges', () => {
    expect(bodyRangeText(en, 'en', 'heightCm', false)).toBe('Enter 120 to 230 cm.');
    expect(bodyRangeText(en, 'en', 'weightKg', false)).toBe('Enter 35 to 300 kg.');
  });

  it('gives the imperial ranges in feet and pounds', () => {
    expect(bodyRangeText(en, 'en', 'heightCm', true)).toMatch(/^Enter \d+ to \d+ ft\.$/);
    expect(bodyRangeText(en, 'en', 'weightKg', true)).toBe('Enter 78 to 661 lb.');
  });
});
