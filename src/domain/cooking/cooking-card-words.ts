/** The card's words in the user's language; the phone draws the card without asking the app. */
export interface CookingCardWords {
  /** With `{n}` and `{total}`: the step moves while the app is asleep. */
  readonly step: string;
  readonly next: string;
  readonly previous: string;
  readonly paused: string;
  readonly timeUp: string;
  /** The name of the Android notification channel. */
  readonly channel: string;
}
