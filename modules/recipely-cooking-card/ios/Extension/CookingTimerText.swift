import SwiftUI
import WidgetKit

extension CookingActivityAttributes.ContentState {
  var hasTimer: Bool { timerEndsAt != nil || timerPausedMs != nil || isTimerUp }
}

/// The countdown. The system draws the running digits; `isStale` is how the card learns it reached zero.
struct CookingTimerText: View {
  let state: CookingActivityAttributes.ContentState
  let isStale: Bool
  var accent: Color = .primary
  var isCompact = false

  var body: some View {
    if state.isTimerUp || (state.timerEndsAt != nil && isStale) {
      if isCompact {
        Image(systemName: "bell.fill").accessibilityLabel(state.timeUp)
      } else {
        Text(state.timeUp).foregroundColor(accent).lineLimit(1)
      }
    } else if let end = state.timerEndsAt {
      label("clock", tint: accent) {
        // A counting text asks for all the width there is; a hidden one of the same length holds it to size.
        Text(end.timeIntervalSinceNow >= 3600 ? "0:00:00" : "00:00").monospacedDigit().hidden()
          .overlay(alignment: .trailing) {
            Text(timerInterval: min(Date.now, end)...end, countsDown: true)
              .monospacedDigit()
              .multilineTextAlignment(.trailing)
          }
      }
    } else if let ms = state.timerPausedMs {
      label("pause.fill", tint: .secondary) { Text(Self.clock(ms)).monospacedDigit() }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("\(state.paused), \(Self.clock(ms))")
    }
  }

  @ViewBuilder private func label(_ symbol: String, tint: Color, @ViewBuilder text: () -> some View) -> some View {
    HStack(spacing: 4) {
      if !isCompact { Image(systemName: symbol).foregroundColor(tint).imageScale(.small) }
      text()
    }
  }

  /// "4:12", or "1:04:12" from an hour on.
  private static func clock(_ ms: Double) -> String {
    let seconds = Int((ms / 1000).rounded(.up))
    let tail = String(format: "%02d", seconds % 60)
    return seconds >= 3600
      ? "\(seconds / 3600):\(String(format: "%02d", seconds / 60 % 60)):\(tail)"
      : "\(seconds / 60):\(tail)"
  }
}
