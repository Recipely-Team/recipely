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
    val card = held(context)?.moved(by) ?: return
    show(context, card)
    onStep?.invoke(card.recipeId, card.stepIndex)
  }

  /**
   * The card was taken down. At a timer's moment it brings that moment's alert and comes back;
   * after a swipe there is nothing due, and it stays away.
   */
  @Synchronized
  fun wake(context: Context) {
    val now = System.currentTimeMillis()
    val hasAlerted = TimerAlerts.deliverDue(context, now)
    val card = held(context) ?: return
    val ended = card.timeUp(now)
    if (ended != null || hasAlerted) show(context, ended ?: card)
  }

  private fun held(context: Context): CookingCard? = prefs(context).getString(KEY, null)?.let(CookingCard::parse)

  private fun prefs(context: Context) = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
}
