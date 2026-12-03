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
export const MAX_PULL_PX = 225;
/** Exponential decay time constant for an abandoned push. */
const DECAY_TAU_MS = 500;
const ZERO_PUSH_PX = 3;
/** Input gap that ends the post-page-change rest: silence this long means
 * the crossing gesture is over, and the next input is a new gesture. */
export const GESTURE_GAP_MS = 150;
/** Hard cap on the rest window even while a stream keeps arriving, so no
 * input source can be starved indefinitely. */
export const REST_MAX_MS = 1500;

type InputSource = 'wheel' | 'touch';

export class BoundaryGesture {
  private direction: Direction | null = null;
  private push = 0;
  private source: InputSource | null = null;
  private lastInput = -Infinity;
  private restActive = false;
  private restAnchor = -Infinity;
  private restLastInput = -Infinity;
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
      if (source === 'touch') this.touchSuppressed = true;
      else this.beginRest(now);
      // The crossing consumes the push: leftovers never prefill the next one.
      this.cancelPush();
    }
    return feedback;
  }

  /** True while wheel input after a page change is dropped (the page is
   * at rest). Calling this records the event's arrival: a continuous
   * stream keeps the page at rest — that IS the stop — until the gesture
   * ends. Rest ends after GESTURE_GAP_MS of silence, or unconditionally
   * at REST_MAX_MS so no stream can starve the page. */
  isSuppressed(source: InputSource, now: number): boolean {
    if (source === 'touch') return this.touchSuppressed;
    if (!this.restActive) return false;
    if (now - this.restLastInput < GESTURE_GAP_MS
      && now - this.restAnchor < REST_MAX_MS) {
      this.restLastInput = now;
      return true;
    }
    this.restActive = false;
    return false;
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

  /** A fresh deliberate touch is a new intent: it ends any rest, and only
   * its own gesture counts afterward. */
  beginTouch(now: number): void {
    this.cancelPush();
    this.source = 'touch';
    this.touchSuppressed = false;
    this.restActive = false;
  }

  /** The active touch ended without crossing; touch paging is live again. */
  releaseTouch(): void {
    this.touchSuppressed = false;
  }

  /** Start the post-page-change rest: the page is pinned at its new
   * position (velocity zero) while the crossing gesture's stream keeps
   * arriving; the next deliberate gesture after the gap starts scrolling.
   * Touch rests end only on the next touchstart, never on a timer. */
  private beginRest(now: number): void {
    this.restActive = true;
    this.restAnchor = now;
    this.restLastInput = now;
  }

  /** After any page change: pin the page for this source. A fresh touch
   * ends the touch rest; wheel/keyboard rest ends with the gesture gap or
   * at REST_MAX_MS, whichever comes first. */
  suppress(now: number, source: InputSource = 'wheel'): void {
    this.cancelPush();
    if (source === 'touch') this.touchSuppressed = true;
    else this.beginRest(now);
  }

  cancelPush(): void {
    this.direction = null;
    this.push = 0;
    this.source = null;
    this.lastInput = -Infinity;
  }
}
