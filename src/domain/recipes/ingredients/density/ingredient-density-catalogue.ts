/**
 * How each ingredient is measured: its grams per millilitre, or `null` for a
 * name that must never be weighed although it contains one that is.
 *
 * @remarks
 * - **Why it exists.** Metric mode turned "2 su bardağı un" into "400 ml un":
 *   a cook in a metric kitchen weighs flour, sugar, butter and rice. With a
 *   density, metric weighs a dry ingredient and US measures pour a weighed
 *   one into cups and spoons, the way each kitchen writes it.
 * - **Values** are the common kitchen ones (spooned flour, granulated sugar),
 *   g per US cup ÷ 240. They are estimates, so a converted amount is rounded
 *   to what a scale or a cup shows (`convertByDensity`).
 * - **Not here = poured.** Milk, water, oil, stock and anything unknown keep
 *   converting volume to volume, exactly as before.
 * - **Aliases** are lowercase, matched as whole words, longest first, so
 *   "pudra şekeri" beats "şeker" and "rice vinegar" (null) beats "rice".
 *   Turkish and English first, then the European languages the app ships in;
 *   languages written without spaces between words are not matched.
 */
export const INGREDIENT_DENSITIES: readonly { readonly gramsPerMillilitre: number | null; readonly aliases: readonly string[] }[] = [
  { gramsPerMillilitre: 0.53, aliases: ['flour', 'all-purpose flour', 'plain flour', 'un', 'unu', 'unun', 'mehl', 'farine', 'harina', 'farina', 'farinha', 'мука', 'муки'] },
  { gramsPerMillilitre: 0.45, aliases: ['breadcrumbs', 'bread crumbs', 'galeta unu', 'panko', 'paniermehl', 'chapelure', 'pan rallado'] },
  { gramsPerMillilitre: 0.7, aliases: ['semolina', 'irmik', 'grieß', 'griess', 'semoule', 'sémola'] },
  { gramsPerMillilitre: 0.53, aliases: ['cornstarch', 'corn starch', 'cornflour', 'starch', 'nişasta', 'nişastası', 'mısır nişastası', 'speisestärke', 'maïzena', 'maicena'] },
  { gramsPerMillilitre: 0.85, aliases: ['sugar', 'granulated sugar', 'caster sugar', 'şeker', 'şekeri', 'toz şeker', 'zucker', 'sucre', 'azúcar', 'zucchero', 'açúcar', 'сахар'] },
  { gramsPerMillilitre: 0.5, aliases: ['powdered sugar', 'icing sugar', 'confectioners sugar', "confectioners' sugar", 'pudra şekeri', 'puderzucker', 'sucre glace', 'azúcar glas', 'zucchero a velo'] },
  { gramsPerMillilitre: 0.9, aliases: ['brown sugar', 'esmer şeker', 'brauner zucker', 'cassonade', 'azúcar moreno', 'zucchero di canna'] },
  { gramsPerMillilitre: 0.95, aliases: ['butter', 'tereyağı', 'tereyağ', 'margarin', 'margarine', 'beurre', 'mantequilla', 'burro', 'manteiga'] },
  { gramsPerMillilitre: 0.8, aliases: ['rice', 'pirinç', 'pirinci', 'reis', 'riz', 'arroz', 'riso', 'рис'] },
  { gramsPerMillilitre: 0.75, aliases: ['bulgur', 'bulguru'] },
  { gramsPerMillilitre: 0.8, aliases: ['lentils', 'mercimek', 'linsen', 'lentilles', 'lentejas'] },
  { gramsPerMillilitre: 0.37, aliases: ['oats', 'rolled oats', 'oatmeal', 'yulaf', 'yulaf ezmesi', 'haferflocken'] },
  { gramsPerMillilitre: 0.35, aliases: ['cocoa', 'cocoa powder', 'kakao', 'kakaopulver', 'cacao'] },
  { gramsPerMillilitre: 1.2, aliases: ['salt', 'tuz', 'salz', 'sel', 'sal', 'sale'] },
  { gramsPerMillilitre: 0.8, aliases: ['baking powder', 'kabartma tozu', 'backpulver', 'levure chimique'] },
  { gramsPerMillilitre: 1.1, aliases: ['baking soda', 'bicarbonate of soda', 'karbonat', 'natron'] },
  { gramsPerMillilitre: 1.42, aliases: ['honey', 'bal', 'honig', 'miel', 'miele', 'mel'] },
  { gramsPerMillilitre: 1.03, aliases: ['yogurt', 'yoghurt', 'yoğurt', 'joghurt', 'yaourt', 'yogur'] },
  { gramsPerMillilitre: 0.5, aliases: ['walnuts', 'ceviz', 'ceviz içi', 'walnüsse', 'noix'] },
  { gramsPerMillilitre: 0.6, aliases: ['hazelnuts', 'almonds', 'fındık', 'fındık içi', 'badem', 'haselnüsse', 'mandeln'] },
  { gramsPerMillilitre: 0.4, aliases: ['ground almonds', 'almond flour', 'badem unu', 'mandelmehl'] },
  { gramsPerMillilitre: 0.35, aliases: ['shredded coconut', 'desiccated coconut', 'coconut flakes', 'hindistan cevizi', 'kokosraspeln'] },
  {
    gramsPerMillilitre: null,
    aliases: ['rice vinegar', 'rice wine', 'rice milk', 'pirinç sirkesi', 'almond milk', 'badem sütü', 'oat milk', 'yulaf sütü', 'coconut milk', 'hindistan cevizi sütü', 'kokosmilch', 'sugar snap', 'bal kabağı', 'salted water', 'butter beans'],
  },
];
