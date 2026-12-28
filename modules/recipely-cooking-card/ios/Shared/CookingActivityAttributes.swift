import ActivityKit
import Foundation

/// What the lock-screen card draws, already worded and cut to one step.
///
/// - Compiled twice, in the pod and in the widget extension: ActivityKit pairs the two by type name.
/// - ActivityKit refuses a state over 4 KB, so the steps themselves stay with `CookingCardStore`.
struct CookingActivityAttributes: ActivityAttributes {
  struct ContentState: Codable, Hashable {
    var recipeName: String
    /// "Step 3 of 8"; nil when only a timer is running.
    var stepLabel: String?
    /// "3/8", for the Dynamic Island.
    var stepShort: String?
    var stepText: String?
    var hasPrevious: Bool
    var hasNext: Bool
    var timerEndsAt: Date?
    /// Milliseconds left on a paused timer.
    var timerPausedMs: Double?
    var isTimerUp: Bool
    var link: String
    var next: String
    var previous: String
    var paused: String
    var timeUp: String
    var accentLight: String
    var onAccentLight: String
    var accentDark: String
    var onAccentDark: String
  }
}
