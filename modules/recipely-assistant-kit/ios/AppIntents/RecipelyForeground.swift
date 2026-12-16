import AppIntents

/// Bringing the app up from an intent that first tried to answer without it.
///
/// - Note: **The request is queued before this is called, and withdrawn on "no".** The app drains
///   its queue when it turns active, so a request written afterwards would wait for the next launch.
/// - Note: **Two APIs for one step.** `continueInForeground` exists from iOS 26 and can skip the
///   confirmation; before it `requestToContinueInForeground` is the only way and always asks.
@available(iOS 17.2, *)
extension ForegroundContinuableIntent {
  func comeForward(running invocationId: String) async throws {
    do {
      if #available(iOS 26.0, *) {
        try await continueInForeground(alwaysConfirm: false)
      } else {
        try await requestToContinueInForeground()
      }
    } catch {
      RecipelyRequest.withdraw(invocationId)
      throw error
    }
    // The user said yes: only now may a running app act on the request.
    RecipelyRequest.announce(invocationId)
  }
}
