package net.recipely.assistantkit.functions

import android.app.PendingIntent
import androidx.annotation.RequiresApi
import androidx.appfunctions.AppFunctionSerializable

/** A screen of Recipely, ready to be opened. */
@RequiresApi(36)
@AppFunctionSerializable(isDescribedByKDoc = true)
data class RecipelyScreen(
  /** What the screen shows and what the user can do on it. */
  val description: String,
  /** Opens the screen. The request is carried out once Recipely is open. */
  val open: PendingIntent,
)

/** One recipe in a list of search results. */
@RequiresApi(36)
@AppFunctionSerializable(isDescribedByKDoc = true)
data class RecipeSummary(
  /** The ID of the recipe, used to get its details. */
  val recipeId: String,
  /** The name of the recipe. */
  val name: String,
  /** Preparation and cooking time together, in minutes. Null when unknown. */
  val totalMinutes: Int?,
  /** Calories in one serving. Null when unknown. */
  val caloriesPerServing: Int?,
  /** Opens the recipe in Recipely. */
  val open: PendingIntent,
)

/** The recipes that match a search. */
@RequiresApi(36)
@AppFunctionSerializable(isDescribedByKDoc = true)
data class RecipeSearchResult(
  /** The best matches, at most ten. Empty when Recipely has no such recipe. */
  val recipes: List<RecipeSummary>,
  /** How many recipes match in total. */
  val totalMatches: Int,
  /** Opens the same search in Recipely. */
  val openSearch: PendingIntent,
)

/** A whole recipe. */
@RequiresApi(36)
@AppFunctionSerializable(isDescribedByKDoc = true)
data class RecipeDetails(
  /** The ID of the recipe. */
  val recipeId: String,
  /** The name of the recipe. */
  val name: String,
  /** How many servings the ingredient amounts make. Null when unknown. */
  val servings: Int?,
  /** Preparation and cooking time together, in minutes. Null when unknown. */
  val totalMinutes: Int?,
  /** Calories in one serving. Null when unknown. */
  val caloriesPerServing: Int?,
  /** The ingredients with their amounts. */
  val ingredients: List<String>,
  /** The cooking steps, in order. */
  val steps: List<String>,
  /** Opens the recipe in Recipely. */
  val open: PendingIntent,
)
