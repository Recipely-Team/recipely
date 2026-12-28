import { CharConstants, ValueConstants } from '@core/constants';
import { isObject, isString } from '@core/guards/type-guards';
import { BaseValueObject } from '@core/value-object/base-value-object';
import { ContentKind, type ContentKindType } from '@domain/recipes/contents/content-kind';
import type { IngredientContent } from '@domain/recipes/contents/ingredient-content';
import { AVOIDABLE_KINDS, type AvoidableKindType } from '@domain/diet/avoidable-kinds';
import { Diet, type DietType } from '@domain/diet/diet';
import type { DietCheck } from '@domain/diet/diet-check';
import { DietCheckStatus } from '@domain/diet/diet-check-status';
import type { DietFinding } from '@domain/diet/diet-finding';
import { swapsFor } from '@domain/diet/swaps/swaps-for';

interface DietChoices {
  readonly diet: DietType;
  readonly avoids: readonly AvoidableKindType[];
}

const LEFT_OUT_BY_DIET: Readonly<Record<DietType, readonly ContentKindType[]>> = {
  [Diet.None]: [],
  [Diet.Vegetarian]: [ContentKind.Meat, ContentKind.Pork, ContentKind.Fish, ContentKind.Shellfish],
  [Diet.Pescatarian]: [ContentKind.Meat, ContentKind.Pork],
  [Diet.Vegan]: [ContentKind.Meat, ContentKind.Pork, ContentKind.Fish, ContentKind.Shellfish, ContentKind.Milk, ContentKind.Eggs, ContentKind.Honey],
};

const DIETS = Object.values(Diet);

/**
 * How somebody eats and what they avoid.
 *
 * @remarks
 * - **It never says a recipe is fine.** The server reads ingredient names and can miss one, so
 *   the best answer `check` gives is "nothing found".
 * - **A swap is offered only when it holds nothing this person avoids**, their other choices included.
 */
export class DietProfile extends BaseValueObject<DietChoices> {
  static readonly empty = new DietProfile({ diet: Diet.None, avoids: [] });

  private constructor(choices: DietChoices) {
    super(choices);
  }

  /** Reads back what `value` stored; anything unknown is dropped rather than refused. */
  static restore(stored: unknown): DietProfile {
    if (!isObject(stored)) return DietProfile.empty;
    const avoids = Array.isArray(stored['avoids']) ? stored['avoids'].filter(isString) : [];
    return new DietProfile({
      diet: DIETS.find((diet) => diet === stored['diet']) ?? Diet.None,
      avoids: AVOIDABLE_KINDS.filter((kind) => avoids.includes(kind)),
    });
  }

  get diet(): DietType {
    return this._value.diet;
  }

  get avoids(): readonly AvoidableKindType[] {
    return this._value.avoids;
  }

  isEmpty(): boolean {
    return this.leftOut().size === ValueConstants.zero;
  }

  withDiet(diet: DietType): DietProfile {
    return new DietProfile({ ...this._value, diet });
  }

  withAvoided(kind: AvoidableKindType, isAvoided: boolean): DietProfile {
    return new DietProfile({
      ...this._value,
      avoids: AVOIDABLE_KINDS.filter((each) => (each === kind ? isAvoided : this._value.avoids.includes(each))),
    });
  }

  /** Everything this person leaves out: by diet and one by one. */
  leftOut(): ReadonlySet<ContentKindType> {
    return new Set<ContentKindType>([...LEFT_OUT_BY_DIET[this._value.diet], ...this._value.avoids]);
  }

  /** Reads a recipe's contents against this diet; `null` contents were never read by the server. */
  check(contents: readonly IngredientContent[] | null): DietCheck {
    const avoided = this.leftOut();
    if (avoided.size === ValueConstants.zero) return { status: DietCheckStatus.NotAsked };
    if (contents === null) return { status: DietCheckStatus.Unread };
    const byLine = new Map<number, DietFinding>();
    for (const { line, food, kinds } of contents) {
      const hit = kinds.filter((kind) => avoided.has(kind));
      if (hit.length === ValueConstants.zero) continue;
      const before = byLine.get(line);
      byLine.set(line, {
        line,
        kinds: [...new Set([...(before?.kinds ?? []), ...hit])],
        swaps: [...new Set([...(before?.swaps ?? []), ...swapsFor(food, avoided)])],
      });
    }
    const findings = [...byLine.values()].sort((a, b) => a.line - b.line);
    if (findings.length === ValueConstants.zero) return { status: DietCheckStatus.NothingFound };
    return { status: DietCheckStatus.Found, kinds: [...new Set(findings.flatMap(({ kinds }) => kinds))], findings };
  }

  /** The request with this diet behind it, for the AI only: the person never sees this sentence. */
  addTo(prompt: string): string {
    if (this.isEmpty()) return prompt;
    const diet = this._value.diet === Diet.None ? CharConstants.empty : `The recipe must be ${this._value.diet}. `;
    return `${prompt}\n\n${diet}Do not use any ingredient that contains: ${this.named()}.`;
  }

  /** The same for a change to a recipe on screen: nothing new may break the diet, and what the cook left in stays. */
  addToChange(instruction: string): string {
    return this.isEmpty() ? instruction : `${instruction}\n\nDo not add any ingredient that contains: ${this.named()}.`;
  }

  private named(): string {
    return [...this.leftOut()].join(CharConstants.commaSpace);
  }
}
