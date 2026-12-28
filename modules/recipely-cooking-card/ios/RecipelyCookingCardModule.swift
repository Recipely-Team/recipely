import ExpoModulesCore

private let stepEvent = "onStep"

/// The iOS half of `modules/recipely-cooking-card`: hands the card to `CookingCardStore` and passes
/// steps taken on the lock screen back to JavaScript.
public final class RecipelyCookingCardModule: Module {
  /// Calls are chained, so a `hide` right after a `show` cannot overtake it.
  private var last: Task<Void, Never>?

  public func definition() -> ModuleDefinition {
    Name("RecipelyCookingCard")

    Events(stepEvent)

    OnCreate {
      self.enqueue { [weak self] in
        await CookingCardStore.shared.listen { recipeId, stepIndex in
          self?.sendEvent(stepEvent, ["recipeId": recipeId, "stepIndex": stepIndex])
        }
      }
    }

    Function("show") { (card: String) in
      self.enqueue { await CookingCardStore.shared.show(card) }
    }

    Function("hide") {
      self.enqueue { await CookingCardStore.shared.hide() }
    }

    OnDestroy {
      self.enqueue { await CookingCardStore.shared.listen(nil) }
    }
  }

  private func enqueue(_ work: @escaping @Sendable () async -> Void) {
    let previous = last
    last = Task {
      await previous?.value
      await work()
    }
  }
}
