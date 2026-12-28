import ActivityKit
import Foundation

/// Owns the one Live Activity, and the card behind it.
///
/// - An actor: a button on the lock screen and the app can both move the card at the same moment.
/// - The card is saved, so a button still works after the system has ended the app.
/// - Quiet on refusal: Live Activities switched off, or a card started from the background, shows nothing.
public actor CookingCardStore {
  public static let shared = CookingCardStore()

  private static let key = "recipely.cookingCard"
  private var onStep: (@Sendable (String, Int) -> Void)?

  func listen(_ listener: (@Sendable (String, Int) -> Void)?) {
    onStep = listener
  }

  func show(_ json: String) async {
    guard let data = json.data(using: .utf8), let card = try? JSONDecoder().decode(CookingCard.self, from: data) else { return }
    await present(card)
  }

  func hide() async {
    UserDefaults.standard.removeObject(forKey: Self.key)
    guard #available(iOS 16.2, *) else { return }
    for activity in Activity<CookingActivityAttributes>.activities {
      await activity.end(nil, dismissalPolicy: .immediate)
    }
  }

  /// Moves the card `by` steps, inside the steps there are, and tells the app when it is running.
  public func move(by: Int) async {
    guard let data = UserDefaults.standard.data(forKey: Self.key),
          var card = try? JSONDecoder().decode(CookingCard.self, from: data) else { return }
    let target = card.stepIndex + by
    guard card.steps.indices.contains(target) else { return }
    card.stepIndex = target
    await present(card)
    onStep?(card.recipeId, target)
  }

  private func present(_ card: CookingCard) async {
    UserDefaults.standard.set(try? JSONEncoder().encode(card), forKey: Self.key)
    guard #available(iOS 16.2, *), Self.isInBuild else { return }
    let running = Activity<CookingActivityAttributes>.activities.first { $0.activityState == .active || $0.activityState == .stale }
    if let running {
      await running.update(card.content)
    } else if ActivityAuthorizationInfo().areActivitiesEnabled {
      _ = try? Activity.request(attributes: CookingActivityAttributes(), content: card.content)
    }
  }

  /// False in a build made without the widget extension: there is nothing to draw the card.
  private static let isInBuild = Bundle.main.object(forInfoDictionaryKey: "NSSupportsLiveActivities") as? Bool ?? false
}
