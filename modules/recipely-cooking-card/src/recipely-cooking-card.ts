import { requireOptionalNativeModule } from 'expo';

const STEP_EVENT = 'onStep';

interface StepEvent {
  readonly recipeId: string;
  readonly stepIndex: number;
}

interface NativeModuleShape {
  show(card: string): void;
  hide(): void;
  addListener(event: string, listener: (event: StepEvent) => void): { remove(): void };
}

/**
 * The JavaScript half of `RecipelyCookingCardModule`.
 *
 * @remarks
 * - **The card is one JSON string**: the native half keeps it, so "Next step" on the lock screen
 *   works while this JavaScript is asleep or gone.
 * - **Optional on purpose**: absent on the web and in a build made before the module existed.
 */
const native = requireOptionalNativeModule<NativeModuleShape>('RecipelyCookingCard');

export function show(card: string): void {
  native?.show(card);
}

export function hide(): void {
  native?.hide();
}

export function addStepListener(listener: (step: StepEvent) => void): () => void {
  if (native === null) return () => undefined;
  const subscription = native.addListener(STEP_EVENT, listener);
  return () => subscription.remove();
}
