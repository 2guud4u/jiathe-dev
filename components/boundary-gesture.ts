export type Direction = -1 | 1;

export type BoundaryFeedback = {
  direction: Direction;
  progress: number;
  /** Page displacement in pixels, opposite the push direction. */
  pull: number;
  commit: boolean;
};

/** Virtual pixels of sustained outward input needed to cross. */
export const FULL_PUSH_PX = 175;
/** Cap per event so one large fling cannot skip the fill. */
export const MAX_INPUT_CONTRIBUTION_PX = 120;
/** Page displacement at full progress. */
export const MAX_PULL_PX = 64;
/** Exponential decay time constant for an abandoned push. */
const DECAY_TAU_MS = 500;
const ZERO_PUSH_PX = 3;
/** Fixed wall-clock window after a page change during which another page
 * *change* is blocked; scrolling is never blocked. Discarded input can
 * never extend it. */
export const RETRIGGER_MS = 250;

type InputSource = 'wheel' | 'touch';

export class BoundaryGesture {
  private direction: Direction | null = null;
  private push = 0;
  private source: InputSource | null = null;
  private lastInput = -Infinity;
  private wheelSuppressedUntil = -Infinity;
  private touchSuppressed = false;

  feed(
    delta: number,
    edge: Direction | null,
    now: number,
    source: InputSource,
  ): BoundaryFeedback | null {
    if (this.isSuppressed(source, now)) return null;
    const direction = delta > 0 ? 1 : delta < 0 ? -1 : null;
    if (direction === null || edge !== direction) {
      this.cancelPush();
      return null;
    }
    if (source !== this.source || direction !== this.direction) this.cancelPush();
    this.source = source;
    this.direction = direction;
    this.push = Math.min(
      this.push * Math.exp(-Math.max(0, now - this.lastInput) / DECAY_TAU_MS)
      + Math.min(Math.abs(delta), MAX_INPUT_CONTRIBUTION_PX),
      FULL_PUSH_PX,
    );
    this.lastInput = now;
    const progress = 1 - Math.exp(-this.push / (FULL_PUSH_PX / 2));
    const commit = this.push >= FULL_PUSH_PX;
    const feedback: BoundaryFeedback = {
      direction,
      progress: Math.round(progress * 1000) / 1000,
      pull: Math.round(MAX_PULL_PX * progress * 10) / 10,
      commit,
    };
    if (commit) {
      if (source === 'wheel') this.wheelSuppressedUntil = now + RETRIGGER_MS;
      else this.touchSuppressed = true;
      // The crossing consumes the push: leftovers never prefill the next one.
      this.cancelPush();
    }
    return feedback;
  }

  /** True while another page change is suppressed for this source. */
  isSuppressed(source: InputSource, now: number): boolean {
    return source === 'wheel' ? now < this.wheelSuppressedUntil
      : this.touchSuppressed;
  }

  /** Decay an abandoned push; returns the state to render, or null when
   * the boundary bar is no longer visible. Must run every animation frame. */
  tick(now: number): BoundaryFeedback | null {
    if (this.direction === null || this.push <= 0) return null;
    this.push *= Math.exp(-Math.max(0, now - this.lastInput) / DECAY_TAU_MS);
    this.lastInput = now;
    if (this.push < ZERO_PUSH_PX) {
      this.cancelPush();
      return null;
    }
    const progress = 1 - Math.exp(-this.push / (FULL_PUSH_PX / 2));
    return {
      direction: this.direction,
      progress: Math.round(progress * 1000) / 1000,
      pull: Math.round(MAX_PULL_PX * progress * 10) / 10,
      commit: false,
    };
  }

  /** Current push state without advancing decay; null when inactive. */
  peek(): BoundaryFeedback | null {
    if (this.direction === null || this.push <= 0) return null;
    const progress = 1 - Math.exp(-this.push / (FULL_PUSH_PX / 2));
    return {
      direction: this.direction,
      progress: Math.round(progress * 1000) / 1000,
      pull: Math.round(MAX_PULL_PX * progress * 10) / 10,
      commit: false,
    };
  }

  /** A fresh deliberate touch is a new intent: rearm touch and end the
   * wheel window early. */
  beginTouch(now: number): void {
    this.cancelPush();
    this.source = 'touch';
    this.touchSuppressed = false;
    this.wheelSuppressedUntil = Math.min(this.wheelSuppressedUntil, now);
  }

  /** The active touch ended without crossing; touch paging is live again. */
  releaseTouch(): void {
    this.touchSuppressed = false;
  }

  /** After any page change: block another change (both sources) for a fixed
   * window measured from this call, so ignored events cannot renew it. */
  suppress(now: number): void {
    this.cancelPush();
    this.wheelSuppressedUntil = now + RETRIGGER_MS;
    this.touchSuppressed = true;
  }

  cancelPush(): void {
    this.direction = null;
    this.push = 0;
    this.source = null;
    this.lastInput = -Infinity;
  }
}
