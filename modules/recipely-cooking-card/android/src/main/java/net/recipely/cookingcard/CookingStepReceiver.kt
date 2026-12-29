package net.recipely.cookingcard

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** "Next step" and "Previous step" in the notification; not exported, so only our own buttons reach it. */
class CookingStepReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    CookingCardStore.move(context.applicationContext, intent.getIntExtra(EXTRA_BY, 0))
  }

  internal companion object {
    const val EXTRA_BY = "by"
  }
}
