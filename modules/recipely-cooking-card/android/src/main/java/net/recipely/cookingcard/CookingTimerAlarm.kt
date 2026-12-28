package net.recipely.cookingcard

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build

/**
 * Wakes the card when its timer ends, so it says "Time's up" even after Android has ended the app;
 * the system's countdown would run on below zero.
 */
internal object CookingTimerAlarm {
  fun follow(context: Context, card: CookingCard) {
    val endsAt = card.timerEndsAt ?: return cancel(context)
    val alarms = context.getSystemService(AlarmManager::class.java)
    val canBeExact = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarms.canScheduleExactAlarms()
    if (canBeExact) {
      alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, endsAt, intent(context))
    } else {
      alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, endsAt, intent(context))
    }
  }

  fun cancel(context: Context) = context.getSystemService(AlarmManager::class.java).cancel(intent(context))

  private fun intent(context: Context): PendingIntent =
    PendingIntent.getBroadcast(
      context,
      0,
      Intent(context, CookingTimerReceiver::class.java),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
}
