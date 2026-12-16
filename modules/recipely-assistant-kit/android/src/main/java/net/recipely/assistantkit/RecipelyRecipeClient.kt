package net.recipely.assistantkit

import android.content.Context
import android.net.Uri
import java.net.HttpURLConnection
import java.net.URL
import org.json.JSONArray
import org.json.JSONObject

/**
 * Reads recipes straight from the API, for an agent asking while the app is closed.
 *
 * - **Signed out on purpose.** The recipe list and a published recipe answer guests, so nothing of
 *   the user's is sent and there is no token to refresh. A private draft is simply not found.
 * - **Null is the only failure.** No key, no address, no network and a refused request all leave
 *   the caller with the same thing to say.
 * - **Blocking**: call it from a background dispatcher.
 */
object RecipelyRecipeClient {
  private const val TIMEOUT_MS = 10_000
  private const val PAGE_SIZE = 10

  data class Summary(val id: String, val name: String, val totalMinutes: Int?, val caloriesPerServing: Int?)

  data class Page(val recipes: List<Summary>, val total: Int)

  data class Details(
    val id: String,
    val name: String,
    val servings: Int?,
    val totalMinutes: Int?,
    val caloriesPerServing: Int?,
    val ingredients: List<String>,
    val steps: List<String>,
  )

  fun search(context: Context, query: String): Page? =
    read(context, "recipes?search=${Uri.encode(query)}&page=1&pageSize=$PAGE_SIZE")?.let(::pageFrom)

  fun details(context: Context, id: String): Details? =
    read(context, "recipes/${Uri.encode(id)}")?.let(::detailsFrom)

  internal fun pageFrom(data: JSONObject): Page {
    val items = data.optJSONArray("items") ?: JSONArray()
    val recipes = (0 until items.length()).mapNotNull { at ->
      val item = items.optJSONObject(at) ?: return@mapNotNull null
      val id = item.optString("id")
      val name = item.optString("name")
      if (id.isEmpty() || name.isEmpty()) null
      else Summary(id, name, item.positive("totalTimeMinutes"), item.positive("caloriesPerServing"))
    }
    return Page(recipes, data.optInt("total", recipes.size))
  }

  internal fun detailsFrom(data: JSONObject): Details? {
    val id = data.optString("id")
    val name = data.optString("name")
    if (id.isEmpty() || name.isEmpty()) return null
    val minutes = data.optInt("prepTimeMinutes") + data.optInt("cookTimeMinutes")
    return Details(
      id = id,
      name = name,
      servings = data.positive("servings"),
      totalMinutes = minutes.takeIf { it > 0 },
      caloriesPerServing = data.positive("caloriesPerServing"),
      ingredients = data.texts("ingredients"),
      steps = data.texts("instructions"),
    )
  }

  private fun read(context: Context, path: String): JSONObject? = runCatching {
    val base = RecipelyAssistantConfig.apiBaseUrl(context) ?: return null
    val key = Envelope.keyFromHex(RecipelyAssistantConfig.envelopeKeyHex(context) ?: return null)
    val connection = URL("$base/$path").openConnection() as HttpURLConnection
    try {
      connection.connectTimeout = TIMEOUT_MS
      connection.readTimeout = TIMEOUT_MS
      connection.setRequestProperty("Accept", "application/json")
      connection.setRequestProperty("Accept-Language", RecipelyAssistantStore.languageCode(context))
      if (connection.responseCode != HttpURLConnection.HTTP_OK) return null
      val wire = JSONObject(connection.inputStream.bufferedReader().use { it.readText() })
      JSONObject(Envelope.open(wire.getString("payload"), wire.getString("iv"), key)).optJSONObject("data")
    } finally {
      connection.disconnect()
    }
  }.getOrNull()

  /** The API says 0 or null for "unknown", and neither is a number worth repeating. */
  private fun JSONObject.positive(name: String): Int? = optInt(name).takeIf { it > 0 }

  private fun JSONObject.texts(name: String): List<String> {
    val values = optJSONArray(name) ?: return emptyList()
    return (0 until values.length()).map { values.optString(it) }.filter { it.isNotBlank() }
  }
}
