import AppIntents

/// The parts of the app Siri can open, by name.
///
/// The raw values are the words the app's own assistant navigates by
/// (`assistant-navigation-targets.ts`); `os-screen-names.test.ts` holds the two together.
@available(iOS 17.2, *)
enum RecipelyScreen: String, AppEnum {
  case myRecipes
  case saved
  case liked
  case drafts
  case shoppingList
  case diary
  case fridge
  case chefs
  case games
  case notifications
  case profile

  static let typeDisplayRepresentation = TypeDisplayRepresentation(name: LocalizedStringResource("Screen", table: "RecipelyIntents"))

  static let caseDisplayRepresentations: [RecipelyScreen: DisplayRepresentation] = [
    .myRecipes: DisplayRepresentation(title: LocalizedStringResource("My Recipes", table: "RecipelyIntents")),
    .saved: DisplayRepresentation(title: LocalizedStringResource("Saved Recipes", table: "RecipelyIntents")),
    .liked: DisplayRepresentation(title: LocalizedStringResource("Liked Recipes", table: "RecipelyIntents")),
    .drafts: DisplayRepresentation(title: LocalizedStringResource("Drafts", table: "RecipelyIntents")),
    .shoppingList: DisplayRepresentation(title: LocalizedStringResource("Shopping List", table: "RecipelyIntents")),
    .diary: DisplayRepresentation(title: LocalizedStringResource("Food Diary", table: "RecipelyIntents")),
    .fridge: DisplayRepresentation(title: LocalizedStringResource("Cook from My Fridge", table: "RecipelyIntents")),
    .chefs: DisplayRepresentation(title: LocalizedStringResource("Chefs", table: "RecipelyIntents")),
    .games: DisplayRepresentation(title: LocalizedStringResource("Games", table: "RecipelyIntents")),
    .notifications: DisplayRepresentation(title: LocalizedStringResource("Notifications", table: "RecipelyIntents")),
    .profile: DisplayRepresentation(title: LocalizedStringResource("Profile", table: "RecipelyIntents")),
  ]
}
