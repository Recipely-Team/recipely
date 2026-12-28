package net.recipely.cookingcard

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** The card was taken down, by its timeout or a swipe. Not exported: only the card's own notification reaches it. */
class CookingTimerReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    CookingCardStore.wake(context.applicationContext)
  }
}
