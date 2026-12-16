import AppIntents

/// "Open my shopping list in Recipely", and every other part of the app with a name.
@available(iOS 17.2, *)
struct RecipelyOpenScreenIntent: AppIntent {
  static let title = LocalizedStringResource("Open a Screen", table: "RecipelyIntents")
  static let description = IntentDescription(LocalizedStringResource("Opens one part of Recipely, such as the shopping list or the food diary.", table: "RecipelyIntents"))
  static let openAppWhenRun = true

  @Parameter(
    title: LocalizedStringResource("Screen", table: "RecipelyIntents"),
    requestValueDialog: IntentDialog(LocalizedStringResource("Which screen should I open?", table: "RecipelyIntents"))
  )
  var screen: RecipelyScreen

  init() {}

  @MainActor
  func perform() async throws -> some IntentResult {
    RecipelyRequest.enqueue(id: "openScreen", action: "navigate", arg: screen.rawValue)
    return .result()
  }
}
