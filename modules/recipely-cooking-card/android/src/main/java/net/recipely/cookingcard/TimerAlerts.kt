package net.recipely.cookingcard

import android.app.AlarmManager
import android.content.Context
import android.os.Build
import expo.modules.notifications.notifications.interfaces.SchedulableNotificationTrigger
import expo.modules.notifications.notifications.model.Notification
import expo.modules.notifications.notifications.model.NotificationRequest
import expo.modules.notifications.service.NotificationsService
import expo.modules.notifications.service.delegates.SharedPreferencesNotificationsStore

/**
 * The timers' "1 minute left" and "time's up" notifications, brought on time by the card.
 *
 * @remarks
 * - They are scheduled by expo-notifications (`notification-service.ts`). Without a permission that is
 *   off by default, Android may bring those late by up to three quarters of the timer; the card's
 *   timeout is exact. Without a card they still come, only late.
 */
internal object TimerAlerts {
  /** `TIMER_COMPLETE` and `TIMER_WARNING` in `src/domain`. */
  private val TYPES = setOf("timer-complete", "timer-warning")

  /** Expo schedules in whole seconds, so an alert can be set up to one second after its moment. */
  private const val ROUNDING_MS = 1000L

  /** Epoch ms of the next one after [now]; [delivered] ones may still be on Expo's schedule. */
  fun next(context: Context, now: Long, delivered: Set<String>): Long? =
    scheduled(context).filter { it.identifier !in delivered }.mapNotNull(::dueAt).filter { it > now }.minOrNull()

  /** Shows every one that is due, takes it off the schedule, and returns their identifiers. */
  fun deliverDue(context: Context, now: Long): Set<String> {
    val due = scheduled(context).filter { request -> dueAt(request).let { it == null || it <= now + ROUNDING_MS } }
    due.forEach {
      NotificationsService.removeScheduledNotification(context, it.identifier)
      NotificationsService.receive(context, Notification(it))
    }
    return due.map { it.identifier }.toSet()
  }

  /** None where Expo's own alarms are exact: both would ring. */
  private fun scheduled(context: Context): List<NotificationRequest> {
    if (areAlarmsExact(context)) return emptyList()
    return SharedPreferencesNotificationsStore(context).allNotificationRequests.filter {
      it.content.body?.optString("type") in TYPES
    }
  }

  private fun areAlarmsExact(context: Context): Boolean =
    Build.VERSION.SDK_INT < Build.VERSION_CODES.S ||
      context.getSystemService(AlarmManager::class.java).canScheduleExactAlarms()

  /** Null once its moment has passed. */
  private fun dueAt(request: NotificationRequest): Long? =
    (request.trigger as? SchedulableNotificationTrigger)?.nextTriggerDate()?.time
}
