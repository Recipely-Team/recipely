package net.recipely.cookingcard

import org.json.JSONException
import org.json.JSONObject

/** The card as JavaScript describes it (`src/domain/cooking/cooking-card.ts`). */
internal class CookingCard private constructor(private val json: JSONObject) {
  private val steps = json.getJSONArray("steps")
  private val words = json.getJSONObject("words")
  private val accent = json.getJSONObject("accent")
  private val timer = json.optJSONObject("timer")

  val recipeId: String = json.getString("recipeId")
  val recipeName: String = json.getString("recipeName")
  val stepIndex: Int = json.getInt("stepIndex")
  val stepText: String? = if (stepIndex in 0 until steps.length()) steps.getString(stepIndex) else null
  val hasPrevious = stepText != null && stepIndex > 0
  val hasNext = stepText != null && stepIndex + 1 < steps.length()
  val stepShort = "${stepIndex + 1}/${steps.length()}"
  val stepLabel: String =
    words.getString("step").replace("{n}", (stepIndex + 1).toString()).replace("{total}", steps.length().toString())

  /** Epoch ms a running timer ends at. */
  val timerEndsAt: Long? = timer?.takeIf { it.getString("status") == "running" }?.getLong("ms")
  val timerPausedMs: Long? = timer?.takeIf { it.getString("status") == "paused" }?.getLong("ms")
  val isTimerUp = timer?.getString("status") == "up"

  val link: String = json.getString("link").let { if (stepText == null) it else "$it?step=${stepIndex + 1}" }
  val next: String = words.getString("next")
  val previous: String = words.getString("previous")
  val paused: String = words.getString("paused")
  val timeUp: String = words.getString("timeUp")
  val channel: String = words.getString("channel")

  fun accent(isDark: Boolean): String = accent.getString(if (isDark) "dark" else "light")

  /** The same card [by] steps on, or null when there is no such step. */
  fun moved(by: Int): CookingCard? {
    val target = stepIndex + by
    if (target !in 0 until steps.length()) return null
    return CookingCard(JSONObject(json.toString()).put("stepIndex", target))
  }

  /** The same card with its timer at zero, or null when no timer has run out by [now]. */
  fun timeUp(now: Long): CookingCard? {
    if (timerEndsAt == null || timerEndsAt > now) return null
    return CookingCard(JSONObject(json.toString()).put("timer", JSONObject().put("status", "up")))
  }

  override fun toString(): String = json.toString()

  companion object {
    fun parse(json: String): CookingCard? =
      try {
        CookingCard(JSONObject(json))
      } catch (_: JSONException) {
        null
      }
  }
}
