export type Direction = -1 | 1;

export type BoundaryFeedback = {
  direction: Direction;
  progress: number;
  commit: boolean;
};

const PUSH_THRESHOLD_PX = 112;
const MAX_WHEEL_CONTRIBUTION_PX = 56;
const WHEEL_REARM_SILENCE_MS = 240;
const PARTIAL_WHEEL_EXPIRY_MS = 650;

type InputSource = 'wheel' | 'touch';

export class BoundaryGesture {
  private direction: Direction | null = null;
  private push = 0;
  private source: InputSource | null = null;
  private lastWheel = -Infinity;
  private wheelLocked = false;
  private touchLocked = false;

  feed(
    delta: number,
    edge: Direction | null,
    now: number,
    source: InputSource,
  ): BoundaryFeedback | null {
    if (source === 'wheel') {
      const silence = now - this.lastWheel;
      this.lastWheel = now;
      if (this.wheelLocked) {
        if (silence < WHEEL_REARM_SILENCE_MS) return null;
        this.wheelLocked = false;
      }
      if (silence >= PARTIAL_WHEEL_EXPIRY_MS) this.cancelPush();
    } else if (this.touchLocked) {
      return null;
    }

    if (source !== this.source) this.cancelPush();
    this.source = source;

    const direction = delta > 0 ? 1 : delta < 0 ? -1 : null;
    if (edge === null || direction !== edge) {
      this.cancelPush();
      return null;
    }
    if (direction !== this.direction) this.cancelPush();
    this.direction = direction;
    this.push += source === 'wheel'
      ? Math.min(Math.abs(delta), MAX_WHEEL_CONTRIBUTION_PX)
      : Math.abs(delta);

    const commit = this.push >= PUSH_THRESHOLD_PX;
    const progress = Math.min(this.push / PUSH_THRESHOLD_PX, 1);
    if (commit) {
      if (source === 'wheel') this.wheelLocked = true;
      else this.touchLocked = true;
      this.cancelPush();
    }
    return { direction, progress, commit };
  }

  isLocked(source: InputSource): boolean {
    return source === 'wheel' ? this.wheelLocked : this.touchLocked;
  }

  beginTouch(): void {
    this.cancelPush();
    this.source = 'touch';
    this.touchLocked = false;
  }

  endTouch(): void {
    this.cancelPush();
  }

  lock(now: number): void {
    this.cancelPush();
    this.wheelLocked = true;
    this.lastWheel = now;
    this.touchLocked = true;
  }

  cancelPush(): void {
    this.direction = null;
    this.push = 0;
  }
}
