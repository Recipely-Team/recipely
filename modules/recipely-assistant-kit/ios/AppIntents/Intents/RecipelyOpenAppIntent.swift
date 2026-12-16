import AppIntents

/// "Open Recipely".
///
/// - Note: **The system opens apps by itself, and that was not enough.** It matches the app's
///   display name against what it heard, and a made-up name said in another language rarely
///   matches. An App Shortcut phrase is matched against the alternative names as well.
/// - Note: **Nothing is queued.** The app opens where the user left it; a request would move them.
@available(iOS 17.2, *)
struct RecipelyOpenAppIntent: AppIntent {
  static let title = LocalizedStringResource("Open Recipely", table: "RecipelyIntents")
  static let description = IntentDescription(LocalizedStringResource("Opens the Recipely app.", table: "RecipelyIntents"))
  static let openAppWhenRun = true

  init() {}

  @MainActor
  func perform() async throws -> some IntentResult {
    .result()
  }
}
