package net.recipely.cookingcard

import android.content.Context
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

  /** Epoch ms of the next one after [now]. */
  fun next(context: Context, now: Long): Long? = scheduled(context).mapNotNull(::dueAt).filter { it > now }.minOrNull()

  /** Shows every one that is due and takes it off the schedule; false when none was. */
  fun deliverDue(context: Context, now: Long): Boolean {
    val due = scheduled(context).filter { request -> dueAt(request).let { it == null || it <= now + ROUNDING_MS } }
    due.forEach {
      NotificationsService.removeScheduledNotification(context, it.identifier)
      NotificationsService.receive(context, Notification(it))
    }
    return due.isNotEmpty()
  }

  private fun scheduled(context: Context): List<NotificationRequest> =
    SharedPreferencesNotificationsStore(context).allNotificationRequests.filter {
      it.content.body?.optString("type") in TYPES
    }

  /** Null once its moment has passed. */
  private fun dueAt(request: NotificationRequest): Long? =
    (request.trigger as? SchedulableNotificationTrigger)?.nextTriggerDate()?.time
}
