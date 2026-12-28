package net.recipely.cookingcard

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** The card's timer reached zero; not exported, so only [CookingTimerAlarm] reaches it. */
class CookingTimerReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    CookingCardStore.endTimer(context.applicationContext)
  }
}
