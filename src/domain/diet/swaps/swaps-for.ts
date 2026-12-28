import { ContentKind, type ContentKindType } from '@domain/recipes/contents/content-kind';
import { SwapKey, type SwapKeyType } from '@domain/diet/swaps/swap-key';

/** What a swap itself holds; a swap not listed holds nothing on the list. */
const SWAP_HOLDS: Readonly<Partial<Record<SwapKeyType, readonly ContentKindType[]>>> = {
  [SwapKey.SoyDrink]: [ContentKind.Soy],
  [SwapKey.OilPastry]: [ContentKind.Gluten],
  [SwapKey.Tamari]: [ContentKind.Soy],
  [SwapKey.Tofu]: [ContentKind.Soy],
  [SwapKey.Chicken]: [ContentKind.Meat],
  [SwapKey.VegetableStock]: [ContentKind.Celery],
  // Only the celery is promised gone: it may well be a meat stock.
  [SwapKey.CeleryFreeStock]: [ContentKind.Meat],
};

/** Swaps for each food the server names, best first. A food it adds later simply has none here. */
const SWAPS_BY_FOOD: ReadonlyMap<string, readonly SwapKeyType[]> = new Map<string, readonly SwapKeyType[]>([
  ['butter', [SwapKey.OliveOil]],
  ['milk', [SwapKey.RiceDrink, SwapKey.SoyDrink]],
  ['cream', [SwapKey.CoconutCream]],
  ['yogurt', [SwapKey.CoconutYogurt]],
  ['cheese', [SwapKey.NutritionalYeast, SwapKey.Tofu]],
  ['chocolate', [SwapKey.CocoaPowder]],
  ['hazelnutSpread', [SwapKey.SeedButter]],
  ['egg', [SwapKey.FlaxEgg]],
  ['mayonnaise', [SwapKey.MashedAvocado]],
  ['flour', [SwapKey.RiceFlour]],
  ['bread', [SwapKey.CornTortillas]],
  ['pasta', [SwapKey.RicePasta]],
  ['eggNoodle', [SwapKey.RiceNoodles]],
  ['pastry', [SwapKey.OilPastry, SwapKey.RicePaper]],
  ['phyllo', [SwapKey.RicePaper]],
  ['oats', [SwapKey.Quinoa]],
  ['soySauce', [SwapKey.Tamari, SwapKey.CoconutAminos]],
  ['oysterSauce', [SwapKey.CoconutAminos]],
  ['worcestershire', [SwapKey.BalsamicVinegar]],
  ['soy', [SwapKey.Chickpeas]],
  ['peanut', [SwapKey.SunflowerSeeds]],
  ['treeNut', [SwapKey.SunflowerSeeds]],
  ['pesto', [SwapKey.BasilOil]],
  ['fish', [SwapKey.Tofu, SwapKey.Mushrooms]],
  ['fishSauce', [SwapKey.Tamari, SwapKey.CoconutAminos]],
  ['shellfish', [SwapKey.Mushrooms]],
  ['sesame', [SwapKey.SunflowerSeeds]],
  ['mustard', [SwapKey.BalsamicVinegar]],
  ['celery', [SwapKey.Courgette]],
  ['stock', [SwapKey.CeleryFreeStock]],
  ['meatStock', [SwapKey.VegetableStock, SwapKey.CeleryFreeStock]],
  ['meat', [SwapKey.Mushrooms, SwapKey.Chickpeas]],
  ['pork', [SwapKey.Chicken, SwapKey.Mushrooms]],
  ['gelatin', [SwapKey.Agar]],
  ['wine', [SwapKey.GrapeJuice]],
  ['beer', [SwapKey.SparklingWater]],
  ['spirits', [SwapKey.OrangeJuice]],
  ['honey', [SwapKey.MapleSyrup]],
]);

/** What to use instead of `food`, leaving out any swap that holds something in `avoided`. */
export const swapsFor = (food: string, avoided: ReadonlySet<ContentKindType>): readonly SwapKeyType[] =>
  (SWAPS_BY_FOOD.get(food) ?? []).filter((swap) => !(SWAP_HOLDS[swap] ?? []).some((kind) => avoided.has(kind)));
