package net.recipely.cookingcard

import android.content.Context
import androidx.core.content.edit

/**
 * Keeps the card so a step taken in the notification shade works after Android has ended the app,
 * and tells the app when it is running.
 */
internal object CookingCardStore {
  private const val PREFS = "recipely.cooking-card"
  private const val KEY = "card"

  @Volatile
  var onStep: ((recipeId: String, stepIndex: Int) -> Unit)? = null

  @Synchronized
  fun show(context: Context, card: CookingCard) {
    prefs(context).edit { putString(KEY, card.toString()) }
    CookingCardNotification.post(context, card)
  }

  @Synchronized
  fun hide(context: Context) {
    prefs(context).edit { remove(KEY) }
    CookingCardNotification.cancel(context)
  }

  @Synchronized
  fun move(context: Context, by: Int) {
    val card = prefs(context).getString(KEY, null)?.let(CookingCard::parse)?.moved(by) ?: return
    show(context, card)
    onStep?.invoke(card.recipeId, card.stepIndex)
  }

  private fun prefs(context: Context) = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
}
