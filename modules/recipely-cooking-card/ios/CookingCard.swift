import Foundation

/// The card as JavaScript describes it (`src/domain/cooking/cooking-card.ts`), kept whole so the
/// steps can move without the app.
struct CookingCard: Codable {
  struct Timer: Codable {
    let status: String
    let ms: Double
  }

  struct Words: Codable {
    let step, next, previous, paused, timeUp: String
  }

  struct Accent: Codable {
    let light, onLight, dark, onDark: String
  }

  let recipeId: String
  let recipeName: String
  let steps: [String]
  var stepIndex: Int
  let timer: Timer?
  let link: String
  let words: Words
  let accent: Accent
}
