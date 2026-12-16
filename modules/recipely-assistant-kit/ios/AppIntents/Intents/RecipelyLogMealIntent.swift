import AppIntents

/// "Log two eggs and toast in Recipely": opens the list of foods it heard.
///
/// - Note: **Nothing is logged here.** The user checks the amounts on screen and adds them.
@available(iOS 17.2, *)
struct RecipelyLogMealIntent: AppIntent {
  static let title = LocalizedStringResource("Log a Meal", table: "RecipelyIntents")
  static let description = IntentDescription(LocalizedStringResource("Adds what you ate to your food diary.", table: "RecipelyIntents"))
  static let openAppWhenRun = true

  @Parameter(
    title: LocalizedStringResource("Meal", table: "RecipelyIntents"),
    description: LocalizedStringResource("What you ate, with amounts if you know them.", table: "RecipelyIntents"),
    requestValueDialog: IntentDialog(LocalizedStringResource("What did you eat?", table: "RecipelyIntents"))
  )
  var meal: String

  init() {}

  @MainActor
  func perform() async throws -> some IntentResult {
    RecipelyRequest.enqueue(id: "logMeal", action: "logMeal", arg: meal)
    return .result()
  }
}
