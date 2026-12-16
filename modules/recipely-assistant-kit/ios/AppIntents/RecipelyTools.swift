import AppIntents

// Siri may call these itself from iOS 27.3: one sentence that names the app, "create a lentil soup
// in Recipely", fills the parameters, where a phrase can only start an intent and ask for them.
//
// - Declared here rather than with `@AppIntent(.tool)` on each intent: the macro writes exactly
//   this extension, and the intents still have to compile without the iOS 27.3 SDK.
// - `compiler(>=6.4.4)` is Xcode 27.3. An older Xcode builds the same app without the tools, and
//   Siri falls back to the phrases.
// - `RecipelySearchIntent` is absent: a schema Siri already knows cannot also be a tool.
#if compiler(>=6.4.4)
@available(iOS 27.3, *)
extension RecipelyOpenAppIntent: ToolIntent {}
@available(iOS 27.3, *)
extension RecipelyAskIntent: ToolIntent {}
@available(iOS 27.3, *)
extension RecipelyFindRecipeIntent: ToolIntent {}
@available(iOS 27.3, *)
extension RecipelyGenerateRecipeIntent: ToolIntent {}
@available(iOS 27.3, *)
extension RecipelyImportRecipeIntent: ToolIntent {}
@available(iOS 27.3, *)
extension RecipelyOpenRecipeIntent: ToolIntent {}
@available(iOS 27.3, *)
extension RecipelySaveRecipeIntent: ToolIntent {}
@available(iOS 27.3, *)
extension RecipelyLikeRecipeIntent: ToolIntent {}
@available(iOS 27.3, *)
extension RecipelyReadIngredientsIntent: ToolIntent {}
@available(iOS 27.3, *)
extension RecipelyReadNextStepIntent: ToolIntent {}
@available(iOS 27.3, *)
extension RecipelyStartTimerIntent: ToolIntent {}
@available(iOS 27.3, *)
extension RecipelyOpenScreenIntent: ToolIntent {}
@available(iOS 27.3, *)
extension RecipelyLogMealIntent: ToolIntent {}
@available(iOS 27.3, *)
extension RecipelyAddWaterIntent: ToolIntent {}
#endif
