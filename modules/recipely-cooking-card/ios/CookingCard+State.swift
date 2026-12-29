import ActivityKit
import Foundation

/// The longest name and step sent to the card. It draws three lines; the state must stay under 4 KB.
private let nameLimit = 120
private let stepLimit = 400

@available(iOS 16.2, *)
extension CookingCard {
  /// The state of the card, stale from the moment its timer ends: the card then says "Time is up!"
  /// without anyone updating it.
  var content: ActivityContent<CookingActivityAttributes.ContentState> {
    ActivityContent(state: state, staleDate: timerEndsAt)
  }

  private var timerEndsAt: Date? {
    guard let timer, timer.status == "running" else { return nil }
    return Date(timeIntervalSince1970: timer.ms / 1000)
  }

  private var state: CookingActivityAttributes.ContentState {
    let step = steps.indices.contains(stepIndex) ? steps[stepIndex] : nil
    let number = String(stepIndex + 1)
    let total = String(steps.count)
    return .init(
      recipeName: String(recipeName.prefix(nameLimit)),
      stepLabel: step == nil ? nil : words.step
        .replacingOccurrences(of: "{n}", with: number)
        .replacingOccurrences(of: "{total}", with: total),
      stepShort: step == nil ? nil : "\(number)/\(total)",
      stepText: step.map { String($0.prefix(stepLimit)) },
      hasPrevious: step != nil && stepIndex > 0,
      hasNext: step != nil && stepIndex + 1 < steps.count,
      timerEndsAt: timerEndsAt,
      timerPausedMs: timer?.status == "paused" ? timer?.ms : nil,
      isTimerUp: timer?.status == "up",
      link: step == nil ? link : "\(link)?step=\(number)",
      next: words.next,
      previous: words.previous,
      paused: words.paused,
      timeUp: words.timeUp,
      accentLight: accent.light,
      onAccentLight: accent.onLight,
      accentDark: accent.dark,
      onAccentDark: accent.onDark
    )
  }
}
