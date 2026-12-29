package net.recipely.cookingcard

import android.content.Context
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

private const val STEP_EVENT = "onStep"

/** The Android half of `modules/recipely-cooking-card`: an ongoing notification with the step and its timer. */
class RecipelyCookingCardModule : Module() {
  private val context: Context
    get() = appContext.reactContext?.applicationContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("RecipelyCookingCard")

    Events(STEP_EVENT)

    OnCreate {
      CookingCardStore.onStep = { recipeId, stepIndex ->
        sendEvent(STEP_EVENT, mapOf("recipeId" to recipeId, "stepIndex" to stepIndex))
      }
    }

    Function("show") { json: String ->
      CookingCard.parse(json)?.let { CookingCardStore.show(context, it) }
      Unit
    }

    Function("hide") {
      CookingCardStore.hide(context)
    }

    OnDestroy {
      CookingCardStore.onStep = null
    }
  }
}
