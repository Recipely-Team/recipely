import { Nutrients } from '@domain/diary/nutrition/nutrients';

const n = (calories: number, protein: number | null, carbs: number | null = null, fat: number | null = null, fiber: number | null = null) => {
  const created = Nutrients.create({ calories, protein, carbs, fat, fiber });
  if (!created.ok) throw new Error(created.failure.message);
  return created.value;
};

describe('Nutrients', () => {
  it('sums ignoring nulls — a calories-only entry adds kcal but invents no macros', () => {
    const total = Nutrients.sum([n(300, null), n(200, 10, 20, 5, null)]);
    expect(total.calories).toBe(500);
    expect(total.protein).toBe(10);
    expect(total.carbs).toBe(20);
    expect(total.fiber).toBeNull();
  });

  it('keeps a field null only while every addend is null', () => {
    const total = Nutrients.sum([n(100, null), n(200, null)]);
    expect(total.protein).toBeNull();
    expect(total.hasMacros).toBe(false);
  });

  it('sums an empty list to zero kcal', () => {
    expect(Nutrients.sum([]).calories).toBe(0);
  });

  it('scales every known figure and leaves nulls alone', () => {
    const scaled = n(300, 20, null, 10, 4).scale(1.5);
    expect(scaled.equals(n(450, 30, null, 15, 6))).toBe(true);
  });

  it('refuses negative or non-finite figures', () => {
    expect(Nutrients.create({ calories: -1, protein: null, carbs: null, fat: null, fiber: null }).ok).toBe(false);
    expect(Nutrients.create({ calories: 1, protein: Number.NaN, carbs: null, fat: null, fiber: null }).ok).toBe(false);
  });

  it('prices the known macros at 4 / 4 / 9 kcal per gram', () => {
    expect(n(0, 10, 20, 5).macroCalories).toBe(165);
  });
});

describe('Nutrients entry caps', () => {
  const make = (v: { calories: number; protein?: number | null; carbs?: number | null; fat?: number | null; fiber?: number | null }) => {
    const r = Nutrients.create({ protein: null, carbs: null, fat: null, fiber: null, ...v });
    if (!r.ok) throw new Error('nutrients');
    return r.value;
  };

  it('accepts a normal entry', () => {
    const food = make({ calories: 500, protein: 30 });

    expect(food.isWithinEntryCaps).toBe(true);
    expect(food.requireWithinEntryCaps()).toEqual({ ok: true, value: food });
  });

  it('accepts the cap itself', () => {
    expect(make({ calories: 20000, fat: 2000 }).isWithinEntryCaps).toBe(true);
  });

  it('returns ValidationFailure for a typo in calories (extra zero)', () => {
    const result = make({ calories: 200000 }).requireWithinEntryCaps();

    expect(!result.ok && result.failure.field).toBe('calories');
  });

  it.each([['protein'], ['carbs'], ['fat'], ['fiber']] as const)('is out of caps when %s is above the macro cap', (macro) => {
    expect(make({ calories: 100, [macro]: 2001 }).isWithinEntryCaps).toBe(false);
  });

  it('sums unknown macros as unknown only when both are unknown', () => {
    const total = make({ calories: 100, protein: 5 }).plus(make({ calories: 50 }));

    expect(total.calories).toBe(150);
    expect(total.protein).toBe(5);
    expect(total.carbs).toBeNull();
    expect(make({ calories: 1, protein: 2 }).plus(make({ calories: 1, protein: 3 })).protein).toBe(5);
    expect(make({ calories: 1 }).plus(make({ calories: 1, protein: 3 })).protein).toBe(3);
  });
});

describe('Nutrients.macroCalories with unknown macros', () => {
  it('counts a macro nobody reported as zero rather than as missing', () => {
    expect(n(100, 10).macroCalories).toBe(40);
  });
});

describe('Nutrients.macroCalories when only one macro is known', () => {
  it('weighs each known macro by its own factor, whichever one it is', () => {
    expect(n(100, null, 10, null).macroCalories).toBe(40);
    expect(n(100, null, null, 10).macroCalories).toBe(90);
  });
});
