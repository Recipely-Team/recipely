import AppIntents

/// "Add two glasses of water in Recipely".
@available(iOS 17.2, *)
struct RecipelyAddWaterIntent: AppIntent {
  static let title = LocalizedStringResource("Add Water", table: "RecipelyIntents")
  static let description = IntentDescription(LocalizedStringResource("Adds glasses of water to your food diary.", table: "RecipelyIntents"))
  static let openAppWhenRun = true

  @Parameter(
    title: LocalizedStringResource("Glasses", table: "RecipelyIntents"),
    description: LocalizedStringResource("How many glasses, from 1 to 10.", table: "RecipelyIntents"),
    default: 1,
    inclusiveRange: (1, 10)
  )
  var glasses: Int

  init() {}

  @MainActor
  func perform() async throws -> some IntentResult {
    RecipelyRequest.enqueue(id: "addWater", action: "addWater", arg: String(glasses))
    return .result()
  }
}
