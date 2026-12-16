package net.recipely.assistantkit.functions

import android.app.PendingIntent
import android.content.Intent
import android.net.Uri
import androidx.annotation.RequiresApi
import androidx.appfunctions.AppFunctionAppUnknownException
import androidx.appfunctions.AppFunctionDeclaration
import androidx.appfunctions.AppFunctionElementNotFoundException
import androidx.appfunctions.AppFunctionIntValueConstraint
import androidx.appfunctions.AppFunctionInvalidArgumentException
import androidx.appfunctions.AppFunctionService
import androidx.appfunctions.AppFunctionServiceEntryPoint
import androidx.appfunctions.AppFunctionStringValueConstraint
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import net.recipely.assistantkit.RecipelyLinks
import net.recipely.assistantkit.RecipelyRecipeClient

// The KDoc of each function below is what Gemini reads to choose it: it describes the function for
// an agent, not for us. Why it is built this way lives here:
// - One function per action, no "ask anything". Google's Connected Apps policy forbids a generic
//   dispatcher and forwarding to another AI, and an agent picks a narrow function more reliably.
// - Reading is answered here; acting opens the app. Recipes are public, so a search needs no
//   session. Everything that changes something is a screen the user sees, through the same
//   `assistant/run` link a launcher shortcut uses, so a confirmation is never skipped.
// - Nothing destructive: no delete, no publish, no sign-out.
// - An omitted optional argument arrives as 0 or empty, never as a Kotlin default.

/** The Recipely cooking app's functions for on-device agents such as Gemini. */
@RequiresApi(36)
@AppFunctionServiceEntryPoint(
  serviceName = "RecipelyAppFunctionService",
  appFunctionXmlFileName = "recipely_app_functions",
)
abstract class RecipelyFunctionService : AppFunctionService() {
  /**
   * Opens the Recipely app on its recipe feed.
   *
   * @return The screen to open.
   */
  @AppFunctionDeclaration(isDescribedByKDoc = true)
  suspend fun openRecipely(): RecipelyScreen {
    val launch = packageManager.getLaunchIntentForPackage(packageName)
      ?: throw AppFunctionAppUnknownException("Recipely cannot be opened on this device.")
    return RecipelyScreen("The Recipely home screen.", pending(launch))
  }

  /**
   * Finds recipes by dish name or ingredient.
   *
   * @param searchQuery A dish or ingredient, such as "lentil soup" or "eggplant".
   * @return The matching recipes with their time and calories.
   */
  @AppFunctionDeclaration(isDescribedByKDoc = true)
  suspend fun searchRecipes(searchQuery: String): RecipeSearchResult {
    val query = required(searchQuery, "A dish or an ingredient to search for")
    val page = withContext(Dispatchers.IO) { RecipelyRecipeClient.search(this@RecipelyFunctionService, query) }
      ?: throw AppFunctionAppUnknownException("Recipely could not be reached. The search works again once the device is online.")
    return RecipeSearchResult(
      recipes = page.recipes.map { RecipeSummary(it.id, it.name, it.totalMinutes, it.caloriesPerServing, openRecipe(it.id)) },
      totalMatches = page.total,
      openSearch = run(RecipelyLinks.search(this, query)),
    )
  }

  /**
   * Gets the ingredients, steps, time and calories of one recipe.
   *
   * @param recipeId The ID of the recipe.
   * @return The whole recipe.
   */
  @AppFunctionDeclaration(isDescribedByKDoc = true)
  suspend fun getRecipe(recipeId: String): RecipeDetails {
    val id = required(recipeId, "A recipe ID")
    val recipe = withContext(Dispatchers.IO) { RecipelyRecipeClient.details(this@RecipelyFunctionService, id) }
      ?: throw AppFunctionElementNotFoundException("No recipe with the ID $id could be read.")
    return RecipeDetails(
      recipeId = recipe.id,
      name = recipe.name,
      servings = recipe.servings,
      totalMinutes = recipe.totalMinutes,
      caloriesPerServing = recipe.caloriesPerServing,
      ingredients = recipe.ingredients,
      steps = recipe.steps,
      open = openRecipe(recipe.id),
    )
  }

  /**
   * Creates a new recipe from a description, using Recipely's recipe generator.
   *
   * The recipe is written as a draft on screen, and the user decides whether to publish it.
   *
   * @param dishDescription What to cook, with any wishes such as servings, diet or ingredients to use.
   * @return The screen where the recipe is created.
   */
  @AppFunctionDeclaration(isDescribedByKDoc = true)
  suspend fun createRecipe(dishDescription: String): RecipelyScreen =
    RecipelyScreen(
      "Creates the recipe as a draft for the user to check.",
      run(RecipelyLinks.generate(this, required(dishDescription, "A description of the dish"))),
    )

  /**
   * Imports a recipe from a web page or a social media video.
   *
   * @param link The address of the page or video.
   * @return The screen where the recipe is imported.
   */
  @AppFunctionDeclaration(isDescribedByKDoc = true)
  suspend fun importRecipe(link: Uri): RecipelyScreen {
    if (link.scheme != "https" && link.scheme != "http") {
      throw AppFunctionInvalidArgumentException("The link has to be a web address.")
    }
    return RecipelyScreen("Imports the recipe behind the link.", run(RecipelyLinks.import(this, link.toString())))
  }

  /**
   * Saves a recipe to the user's saved recipes.
   *
   * @param recipeId The ID of the recipe.
   * @return The recipe's screen, where it is saved.
   */
  @AppFunctionDeclaration(isDescribedByKDoc = true)
  suspend fun saveRecipe(recipeId: String): RecipelyScreen =
    RecipelyScreen("Opens the recipe and saves it.", run(RecipelyLinks.save(this, required(recipeId, "A recipe ID"))))

  /**
   * Adds a meal the user ate to the food diary.
   *
   * @param mealDescription What was eaten, such as "two slices of bread and a bowl of soup".
   * @return The screen where the user checks the amounts before they are added.
   */
  @AppFunctionDeclaration(isDescribedByKDoc = true)
  suspend fun logMeal(mealDescription: String): RecipelyScreen =
    RecipelyScreen(
      "Lists the foods for the user to check and add to the diary.",
      run(RecipelyLinks.logMeal(this, required(mealDescription, "A description of the meal"))),
    )

  /**
   * Adds glasses of water to today's food diary.
   *
   * @param glasses How many glasses were drunk. One when omitted.
   * @return The diary screen, where the water is added.
   */
  @AppFunctionDeclaration(isDescribedByKDoc = true)
  suspend fun addWater(
    @AppFunctionIntValueConstraint(enumValues = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) glasses: Int = 1,
  ): RecipelyScreen {
    val amount = if (glasses == 0) 1 else glasses
    if (amount !in 1..MAX_GLASSES) throw AppFunctionInvalidArgumentException("Between 1 and $MAX_GLASSES glasses can be added at once.")
    return RecipelyScreen("Adds $amount to the water in the diary.", run(RecipelyLinks.addWater(this, amount)))
  }

  /**
   * Opens one part of Recipely.
   *
   * @param screenName The part to open: myRecipes, saved, liked, drafts, shoppingList, diary,
   *   fridge (recipe ideas from a photo of the user's ingredients), createRecipe, importRecipe,
   *   chefs, games, notifications or profile.
   * @return The screen to open.
   */
  @AppFunctionDeclaration(isDescribedByKDoc = true)
  suspend fun openScreen(
    @AppFunctionStringValueConstraint(
      enumValues = [
        "myRecipes", "saved", "liked", "drafts", "shoppingList", "diary", "fridge",
        "createRecipe", "importRecipe", "chefs", "games", "notifications", "profile",
      ],
    )
    screenName: String,
  ): RecipelyScreen =
    RecipelyScreen("Opens $screenName in Recipely.", run(RecipelyLinks.screen(this, required(screenName, "A screen name"))))

  private fun required(value: String, what: String): String {
    val text = value.trim()
    if (text.isEmpty()) throw AppFunctionInvalidArgumentException("$what is needed.")
    return text.take(MAX_TEXT)
  }

  private fun openRecipe(id: String): PendingIntent = run(RecipelyLinks.recipe(this, Uri.encode(id)))

  private fun run(link: String): PendingIntent =
    pending(Intent(Intent.ACTION_VIEW, Uri.parse(link)).setPackage(packageName).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))

  /**
   * Immutable, so an agent can start it and nothing else. Two intents are the same to the system
   * when their data matches, and every link differs in its data, so one request code is enough.
   */
  private fun pending(intent: Intent): PendingIntent =
    PendingIntent.getActivity(this, 0, intent, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)

  private companion object {
    const val MAX_GLASSES = 10
    const val MAX_TEXT = 500
  }
}
