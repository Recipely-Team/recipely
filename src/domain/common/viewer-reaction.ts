import { Numbers, ValueObject } from '@shared-kernel/core';

interface ViewerReactionValue {
  readonly count: number;
  readonly mine: boolean;
}

/**
 * **Viewer reaction** — a public count (likes, followers) together with whether the viewer
 * is one of them.
 *
 * @remarks
 * - **Moves by one with the viewer:** `set(true)` counts the viewer in, `set(false)` out;
 *   asking for the standing already held is a no-op, so a double tap never counts twice.
 * - **Never below zero:** a stale count from the server cannot go negative on an unlike.
 * - **`of` cannot fail:** a negative or non-finite count is read as zero, so there is no
 *   invalid reaction to report and no `Result` to unwrap.
 * - **Equality by value:** two reactions with the same count and standing are the same.
 */
export class ViewerReaction extends ValueObject<ViewerReactionValue> {
  private constructor(value: ViewerReactionValue) {
    super(value);
  }

  static of(count: number, isMine: boolean): ViewerReaction {
    const safe = Number.isFinite(count) ? Math.max(Numbers.zero, Math.trunc(count)) : Numbers.zero;
    return new ViewerReaction({ count: safe, mine: isMine });
  }

  get count(): number {
    return this.value.count;
  }

  get mine(): boolean {
    return this.value.mine;
  }

  set(isMine: boolean): ViewerReaction {
    if (isMine === this.mine) return this;
    const step = isMine ? Numbers.one : -Numbers.one;
    return ViewerReaction.of(this.count + step, isMine);
  }

  toggled(): ViewerReaction {
    return this.set(!this.mine);
  }

  override equals(other: ValueObject<ViewerReactionValue>): boolean {
    return other instanceof ViewerReaction && other.count === this.count && other.mine === this.mine;
  }
}
