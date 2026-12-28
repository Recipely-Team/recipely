import ActivityKit
import SwiftUI
import WidgetKit

/// The cooking step and its timer on the lock screen and in the Dynamic Island.
/// Design: the prototype's `Board · Lock Screen`.
struct CookingActivityWidget: Widget {
  var body: some WidgetConfiguration {
    ActivityConfiguration(for: CookingActivityAttributes.self) { context in
      CookingCardView(state: context.state, isStale: context.isStale)
        .padding(12)
        .widgetURL(URL(string: context.state.link))
    } dynamicIsland: { context in
      let state = context.state
      let accent = Color(hex: state.accentDark)
      return DynamicIsland {
        DynamicIslandExpandedRegion(.bottom) {
          CookingCardView(state: state, isStale: context.isStale, lines: 2)
            .environment(\.colorScheme, .dark)
        }
      } compactLeading: {
        AppMark()
      } compactTrailing: {
        CompactStatus(state: state, isStale: context.isStale, width: 48)
      } minimal: {
        CompactStatus(state: state, isStale: context.isStale, width: 32)
      }
      .keylineTint(accent)
      .widgetURL(URL(string: state.link))
    }
  }
}

/// The timer when there is one, else "3/8".
private struct CompactStatus: View {
  let state: CookingActivityAttributes.ContentState
  let isStale: Bool
  let width: CGFloat

  var body: some View {
    if state.hasTimer {
      CookingTimerText(state: state, isStale: isStale, isCompact: true)
        .font(.caption.bold())
        .minimumScaleFactor(0.6)
        .frame(maxWidth: width)
    } else {
      Text(state.stepShort ?? "").font(.caption.bold()).minimumScaleFactor(0.6)
    }
  }
}
