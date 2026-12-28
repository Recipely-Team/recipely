import { container } from '@core/di/container';
import { TOKENS } from '@application/di/tokens';
import type { CookingCardInterface } from '@domain/cooking/cooking-card-interface';

/** The lock-screen card's port, for `useCookingCardSync`. */
export const resolveCookingCard = (): CookingCardInterface =>
  container.resolve<CookingCardInterface>(TOKENS.CookingCard);
