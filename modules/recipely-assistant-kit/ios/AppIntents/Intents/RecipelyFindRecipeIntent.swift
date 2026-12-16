import AppIntents

/// "Find a recipe in Recipely" — then Siri asks which; on iOS 27.3 one sentence is enough.
///
/// - Note: **Beside `RecipelySearchIntent`, not instead of it.** That one is Apple's search
///   protocol, which the system words itself and which cannot carry a phrase of ours.
@available(iOS 17.2, *)
struct RecipelyFindRecipeIntent: AppIntent {
  static let title = LocalizedStringResource("Find a Recipe", table: "RecipelyIntents")
  static let description = IntentDescription(LocalizedStringResource("Finds recipes by dish name or ingredient.", table: "RecipelyIntents"))
  static let openAppWhenRun = true

  @Parameter(
    title: LocalizedStringResource("Query", table: "RecipelyIntents"),
    description: LocalizedStringResource("A dish or an ingredient.", table: "RecipelyIntents"),
    requestValueDialog: IntentDialog(LocalizedStringResource("What recipe are you looking for?", table: "RecipelyIntents"))
  )
  var query: String

  init() {}

  @MainActor
  func perform() async throws -> some IntentResult {
    RecipelyRequest.enqueue(id: "searchRecipes", action: "search", arg: query)
    return .result()
  }
}
