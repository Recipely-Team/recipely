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
  private const val WAKE_AT = "wake-at"

  /** The timeout runs on another clock than the wall clock it is compared with. */
  private const val CLOCK_SLACK_MS = 500L

  @Volatile
  var onStep: ((recipeId: String, stepIndex: Int) -> Unit)? = null

  @Synchronized
  fun show(context: Context, card: CookingCard) = show(context, card, delivered = emptySet())

  /** Remembers when the card is to wake, which is how [wake] tells its timeout from a swipe. */
  private fun show(context: Context, card: CookingCard, delivered: Set<String>) {
    val now = System.currentTimeMillis()
    val wakeAt = listOfNotNull(card.timerEndsAt, TimerAlerts.next(context, now, delivered)).minOrNull()
    prefs(context).edit {
      putString(KEY, card.toString())
      if (wakeAt == null) remove(WAKE_AT) else putLong(WAKE_AT, wakeAt)
    }
    CookingCardNotification.post(context, card, wakeAt)
  }

  @Synchronized
  fun hide(context: Context) {
    prefs(context).edit { remove(KEY).remove(WAKE_AT) }
    CookingCardNotification.cancel(context)
  }

  @Synchronized
  fun move(context: Context, by: Int) {
    val card = held(context)?.moved(by) ?: return
    show(context, card)
    onStep?.invoke(card.recipeId, card.stepIndex)
  }

  /**
   * The card was taken down. At the moment it was to wake it brings the alerts that are due, if any
   * are left, and always comes back; taken down earlier, it was swiped away and stays away.
   */
  @Synchronized
  fun wake(context: Context) {
    val now = System.currentTimeMillis()
    val card = held(context) ?: return
    val wakeAt = prefs(context).getLong(WAKE_AT, Long.MAX_VALUE)
    if (now + CLOCK_SLACK_MS < wakeAt) return
    show(context, card.timeUp(now + CLOCK_SLACK_MS) ?: card, TimerAlerts.deliverDue(context, now))
  }

  private fun held(context: Context): CookingCard? = prefs(context).getString(KEY, null)?.let(CookingCard::parse)

  private fun prefs(context: Context) = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
}
