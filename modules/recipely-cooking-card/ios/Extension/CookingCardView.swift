import SwiftUI
import WidgetKit

/// The card itself. iOS cuts it at 160 points: 12 + 20 + 4 + three lines of 14 + 8 + 44 + 12.
/// The step's text is the part that gives way when the text size grows.
struct CookingCardView: View {
  let state: CookingActivityAttributes.ContentState
  let isStale: Bool
  var lines = 3
  @Environment(\.colorScheme) private var scheme

  private var accent: Color { Color(hex: scheme == .dark ? state.accentDark : state.accentLight) }
  private var onAccent: Color { Color(hex: scheme == .dark ? state.onAccentDark : state.onAccentLight) }

  var body: some View {
    VStack(alignment: .leading, spacing: 0) {
      HStack(spacing: 8) {
        AppMark()
        title.font(.footnote.weight(.semibold)).lineLimit(1).frame(maxWidth: .infinity, alignment: .leading)
        CookingTimerText(state: state, isStale: isStale, accent: accent)
          .font(state.stepText == nil ? .title2.bold() : .headline)
          .layoutPriority(1)
      }
      if let text = state.stepText {
        Text(text).font(.system(size: 14)).lineLimit(lines).padding(.top, 4)
          .frame(maxWidth: .infinity, alignment: .leading)
        buttons.layoutPriority(1)
      }
    }
    .dynamicTypeSize(...DynamicTypeSize.xxLarge)
  }

  private var title: Text {
    let name = Text(state.recipeName).foregroundColor(.secondary)
    guard let label = state.stepLabel else { return name }
    return Text(label).bold().foregroundColor(accent) + Text(" · ").foregroundColor(.secondary) + name
  }

  /// Buttons in a Live Activity came with iOS 17; before it the card only shows the step.
  @ViewBuilder private var buttons: some View {
    if #available(iOS 17.0, *), state.hasPrevious || state.hasNext {
      HStack(spacing: 8) {
        if state.hasPrevious {
          Button(intent: CookingStepIntent(by: -1)) {
            Image(systemName: "chevron.backward").font(.body.weight(.semibold))
              .frame(width: 56, height: 44).background(.quaternary, in: Capsule())
          }
          .accessibilityLabel(state.previous)
        }
        if state.hasNext {
          Button(intent: CookingStepIntent(by: 1)) {
            Text(state.next).font(.subheadline.weight(.semibold)).lineLimit(1).minimumScaleFactor(0.7)
              .frame(maxWidth: .infinity, minHeight: 44).foregroundStyle(onAccent).background(accent, in: Capsule())
          }
        }
      }
      .buttonStyle(.plain)
      .padding(.top, 8)
    }
  }
}

/// The app's mark, drawn small: the utensils on the brand's orange.
struct AppMark: View {
  var body: some View {
    Image(systemName: "fork.knife").font(.system(size: 11, weight: .semibold)).foregroundColor(.white)
      .frame(width: 20, height: 20)
      .background(Color(hex: "#EE8941"), in: RoundedRectangle(cornerRadius: 5))
      .accessibilityHidden(true)
  }
}

extension Color {
  /// `#RRGGBB`; black for anything else.
  init(hex: String) {
    let value = UInt32(hex.dropFirst(), radix: 16) ?? 0
    self.init(red: Double(value >> 16 & 0xFF) / 255, green: Double(value >> 8 & 0xFF) / 255, blue: Double(value & 0xFF) / 255)
  }
}
