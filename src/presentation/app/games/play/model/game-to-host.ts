/** What the host acts on from a game (Game Kit v1). Anything else is ignored. */
export type GameToHost = { type: 'ready' } | { type: 'exit' } | { type: 'haptic'; pattern: string } | { type: 'score.submit' };
