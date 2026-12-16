import Foundation

/// Reads recipes from an intent, with no app running.
///
/// - Note: **Signed out on purpose.** The recipe list and a published recipe answer guests, so no
///   token is sent. A private draft is simply not found.
/// - Note: **Absence is an answer**, as in `RecipelyAssistantClient`: no key, no address, no
///   network and no such recipe are all `nil` or empty.
@available(iOS 16.0, *)
public enum RecipelyRecipeClient {
  private static let timeout: TimeInterval = 10
  private static let pageSize = 10

  public static func ingredients(ofRecipe id: String) async -> [String]? {
    guard let recipe = await read("recipes/\(id)"),
          let ingredients = recipe["ingredients"] as? [String], !ingredients.isEmpty
    else { return nil }
    return ingredients
  }

  /// One recipe as a catalogue row, the shape the app publishes its own recipes in.
  public static func row(ofRecipe id: String) async -> [String: Any]? {
    await read("recipes/\(id)").flatMap(row)
  }

  /// The recipes a spoken name finds, as catalogue rows; with no name, the top of the feed.
  public static func rows(matching name: String? = nil) async -> [[String: Any]] {
    let search = name.map { [URLQueryItem(name: "search", value: $0)] } ?? []
    let page = await read("recipes", query: search + [
      URLQueryItem(name: "page", value: "1"),
      URLQueryItem(name: "pageSize", value: String(pageSize)),
    ])
    return (page?["items"] as? [[String: Any]] ?? []).compactMap(row)
  }

  private static func row(_ recipe: [String: Any]) -> [String: Any]? {
    guard let id = recipe["id"] as? String, let name = recipe["name"] as? String else { return nil }
    // No subtitle: the API's cuisine is a code ("MIDDLE_EASTERN") that only the app can translate.
    return ["id": id, "title": name]
  }

  private static func read(_ path: String, query: [URLQueryItem] = []) async -> [String: Any]? {
    guard let base = RecipelyAssistantStore.apiBaseUrl,
          let keyHex = RecipelyAssistantStore.envelopeKeyHex,
          let key = try? Envelope.key(fromHex: keyHex)
    else { return nil }

    var address = base.appendingPathComponent(path)
    if !query.isEmpty { address.append(queryItems: query) }
    var request = URLRequest(url: address)
    request.timeoutInterval = timeout
    request.setValue(RecipelyAssistantStore.languageCode, forHTTPHeaderField: "Accept-Language")

    guard let (data, response) = try? await URLSession.shared.data(for: request),
          (response as? HTTPURLResponse)?.statusCode == 200,
          let wire = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
          let payload = wire["payload"] as? String,
          let iv = wire["iv"] as? String,
          let plain = try? Envelope.open(payload: payload, iv: iv, key: key),
          let root = try? JSONSerialization.jsonObject(with: Data(plain.utf8)) as? [String: Any]
    else { return nil }
    return root["data"] as? [String: Any]
  }
}
