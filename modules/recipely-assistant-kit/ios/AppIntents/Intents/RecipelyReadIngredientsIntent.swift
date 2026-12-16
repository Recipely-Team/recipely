import AppIntents
internal import RecipelyAssistantKit

/// "Read the ingredients for köfte in Recipely."
///
/// - Note: **Distinct from ticking them off, deliberately.** Asked once to READ
///   the ingredients, the in-app assistant found only the toggle and checked all
///   eleven, leaving the cook to undo a list by hand. The vocabulary has carried
///   `readIngredients` as its own word ever since, and this is that word.
@available(iOS 17.2, *)
struct RecipelyReadIngredientsIntent: AppIntent, ForegroundContinuableIntent {
  static let title = LocalizedStringResource("Read Ingredients", table: "RecipelyIntents")
  static let description = IntentDescription(LocalizedStringResource("Reads a recipe's ingredients aloud.", table: "RecipelyIntents"))
  /// False: Siri says the ingredients itself. Opened from here, the app showed the recipe in silence.
  static let openAppWhenRun = false

  @available(iOS 26.0, *)
  static var supportedModes: IntentModes { [.background, .foreground(.dynamic)] }

  @Parameter(title: LocalizedStringResource("Recipe", table: "RecipelyIntents"))
  var recipe: RecipeAppEntity

  init() {}

  init(recipe: RecipeAppEntity) {
    self.recipe = recipe
  }

  func perform() async throws -> some IntentResult & ProvidesDialog {
    if let ingredients = await RecipelyRecipeClient.ingredients(ofRecipe: recipe.id) {
      return .result(dialog: IntentDialog(stringLiteral: ingredients.joined(separator: ", ")))
    }
    try await comeForward(
      running: RecipelyRequest.enqueue(id: "readIngredients", action: "readIngredients", arg: recipe.id, announce: false)
    )
    return .result(dialog: IntentDialog(LocalizedStringResource("Opening Recipely.", table: "RecipelyIntents")))
  }
}
