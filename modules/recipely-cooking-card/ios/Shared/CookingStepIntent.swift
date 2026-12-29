import AppIntents
#if canImport(RecipelyCookingCard)
internal import RecipelyCookingCard
#endif

/// "Next step" and "Previous step" on the lock screen.
///
/// - A `LiveActivityIntent` runs in the app's process, which the system wakes for it, so it can move
///   the card with no JavaScript running. The extension compiles it too, for the button, and never runs it.
/// - Not discoverable: Siri and Shortcuts have their own "read the next step".
@available(iOS 17.0, *)
struct CookingStepIntent: LiveActivityIntent {
  static let title: LocalizedStringResource = "Cooking step"
  static let isDiscoverable = false

  @Parameter(title: "By")
  var by: Int

  init() { by = 1 }
  init(by: Int) { self.by = by }

  func perform() async throws -> some IntentResult {
    #if canImport(RecipelyCookingCard)
    await CookingCardStore.shared.move(by: by)
    #endif
    return .result()
  }
}
