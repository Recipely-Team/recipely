package net.recipely.cookingcard

import android.annotation.SuppressLint
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.net.Uri
import androidx.core.app.NotificationChannelCompat
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.graphics.toColorInt
import java.util.Locale
import kotlin.math.max

/**
 * Draws the card as an ongoing notification.
 *
 * - The system's own template, on purpose: Android 16 promotes only those to a Live Update.
 * - No sound, normal importance: Android leaves a low or "silent" notification off the lock screen.
 *   The timer's alarm and heads-ups are separate notifications with their own sound.
 * - Taken down by itself after [TIMEOUT_MS] without a change, in case the app was ended for good.
 * - With a timer running it is taken down at the timer's next moment, and [CookingTimerReceiver] puts it
 *   back: with "Time's up" at the end, where the system's countdown would run on below zero, and with
 *   the alert that is due ([TimerAlerts]). This timeout is exact; an alarm needs a permission to be.
 */
internal object CookingCardNotification {
  private const val CHANNEL = "cooking-steps"
  private const val ID = 0x0C00
  private const val TIMEOUT_MS = 4 * 60 * 60 * 1000L
  private const val ICON_META_DATA = "expo.modules.notifications.default_notification_icon"
  private const val MS_PER_SECOND = 1000L
  private const val SECONDS_PER_MINUTE = 60L

  @SuppressLint("MissingPermission") // areNotificationsEnabled is the check, below API 33 too.
  fun post(context: Context, card: CookingCard) {
    val manager = NotificationManagerCompat.from(context)
    if (!manager.areNotificationsEnabled()) return
    manager.createNotificationChannel(
      NotificationChannelCompat.Builder(CHANNEL, NotificationManagerCompat.IMPORTANCE_DEFAULT)
        .setName(card.channel)
        .setSound(null, null)
        .setVibrationEnabled(false)
        .build(),
    )
    manager.notify(ID, build(context, card))
  }

  fun cancel(context: Context) = NotificationManagerCompat.from(context).cancel(ID)

  private fun build(context: Context, card: CookingCard) =
    NotificationCompat.Builder(context, CHANNEL)
      .setSmallIcon(icon(context))
      .setColor(card.accent(isDark(context)).toColorInt())
      .setContentTitle(card.recipeName)
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .setCategory(NotificationCompat.CATEGORY_PROGRESS)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setTimeoutAfter(timeout(context, card))
      .setDeleteIntent(wake(context))
      .setRequestPromotedOngoing(true)
      .setContentIntent(open(context, card))
      .apply {
        card.stepText?.let {
          setSubText(card.stepLabel)
          setContentText(it)
          setStyle(NotificationCompat.BigTextStyle().bigText(timerNote(card)?.let { note -> "$note\n$it" } ?: it))
        } ?: setContentText(timerNote(card))
        if (card.hasPrevious) addAction(0, card.previous, step(context, -1))
        if (card.hasNext) addAction(0, card.next, step(context, 1))
        val endsAt = card.timerEndsAt
        if (endsAt != null) {
          setWhen(endsAt).setShowWhen(true).setUsesChronometer(true).setChronometerCountDown(true)
        } else {
          setShowWhen(false)
          if (card.stepText != null) setShortCriticalText(card.stepShort)
        }
      }
      .build()

  /** What the header's countdown cannot say: a paused or finished timer. */
  private fun timerNote(card: CookingCard): String? =
    card.timerPausedMs?.let { "${card.paused} · ${clock(it)}" } ?: card.timeUp.takeIf { card.isTimerUp }

  private fun clock(ms: Long): String {
    val seconds = (ms + MS_PER_SECOND - 1) / MS_PER_SECOND
    val minutes = seconds / SECONDS_PER_MINUTE
    val hours = minutes / SECONDS_PER_MINUTE
    val tail = String.format(Locale.ROOT, "%02d", seconds % SECONDS_PER_MINUTE)
    return if (hours > 0) {
      String.format(Locale.ROOT, "%d:%02d:%s", hours, minutes % SECONDS_PER_MINUTE, tail)
    } else {
      "$minutes:$tail"
    }
  }

  private fun open(context: Context, card: CookingCard): PendingIntent {
    val intent = Intent(Intent.ACTION_VIEW, Uri.parse(card.link)).setPackage(context.packageName)
    return PendingIntent.getActivity(context, 0, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
  }

  private fun timeout(context: Context, card: CookingCard): Long {
    val now = System.currentTimeMillis()
    val next = listOfNotNull(card.timerEndsAt, TimerAlerts.next(context, now)).minOrNull() ?: return TIMEOUT_MS
    return max(1L, next - now)
  }

  private fun wake(context: Context): PendingIntent =
    PendingIntent.getBroadcast(
      context,
      0,
      Intent(context, CookingTimerReceiver::class.java),
      // Never one left from an earlier install: Android keeps it, and refuses to deliver it to this one.
      PendingIntent.FLAG_CANCEL_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )

  private fun step(context: Context, by: Int): PendingIntent {
    val intent = Intent(context, CookingStepReceiver::class.java).putExtra(CookingStepReceiver.EXTRA_BY, by)
    return PendingIntent.getBroadcast(context, by, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
  }

  /** The icon the app's other notifications use, else the app's own. */
  private fun icon(context: Context): Int {
    val info = context.packageManager.getApplicationInfo(context.packageName, PackageManager.GET_META_DATA)
    return info.metaData?.getInt(ICON_META_DATA, 0)?.takeIf { it != 0 } ?: info.icon
  }

  private fun isDark(context: Context) =
    context.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK == Configuration.UI_MODE_NIGHT_YES
}
