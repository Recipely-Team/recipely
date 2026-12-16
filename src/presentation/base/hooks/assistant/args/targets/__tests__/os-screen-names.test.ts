import fs from 'node:fs';
import path from 'node:path';
import { ASSISTANT_NAVIGATION_TARGETS } from '@presentation/base/hooks/assistant/args/targets/assistant-navigation-targets';

const KIT = path.join(process.cwd(), 'modules/recipely-assistant-kit');
const read = (file: string): string => fs.readFileSync(path.join(KIT, file), 'utf8');

/**
 * Siri and Gemini offer screens by name from lists written in Swift and Kotlin,
 * which cannot import the app's own. A name the app does not know would open
 * Recipely and then do nothing.
 */
describe('the screens Siri and Gemini offer', () => {
  const swift = [...read('ios/AppIntents/Entities/RecipelyScreen.swift').matchAll(/^ {2}case (\w+)$/gm)].map((m) => m[1]!);
  const service = read('android/src/main/java/net/recipely/assistantkit/functions/RecipelyFunctionService.kt');
  const allowed = /AppFunctionStringValueConstraint\(\s*enumValues = \[([^\]]*)\]/.exec(service)?.[1] ?? '';
  const kotlin = [...allowed.matchAll(/"(\w+)"/g)].map((m) => m[1]!);

  it.each([
    ['iOS', swift],
    ['Android', kotlin],
  ])('are all screens the app can navigate to on %s', (_platform, names) => {
    expect(names.length).toBeGreaterThan(5);
    expect(names.filter((name) => !(name in ASSISTANT_NAVIGATION_TARGETS))).toEqual([]);
  });

  it('are described to Gemini one by one', () => {
    const description = /@param screenName([\s\S]*?)@return/.exec(service)?.[1] ?? '';
    expect(kotlin.filter((name) => !description.includes(name))).toEqual([]);
  });
});
