import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BoundaryGesture,
  FULL_PUSH_PX,
  GESTURE_GAP_MS,
  MAX_INPUT_CONTRIBUTION_PX,
  MAX_PULL_PX,
  REST_MAX_MS,
} from './boundary-gesture.ts';

const SCALE = FULL_PUSH_PX / 2;
const rounded = (push) => Math.round((1 - Math.exp(-push / SCALE)) * 1000) / 1000;
const step = Math.min(MAX_INPUT_CONTRIBUTION_PX, FULL_PUSH_PX - 0.001);
const eventsToCross = Math.ceil(FULL_PUSH_PX / step);

/** Drive a full cross-committing push with capped per-event input. */
const cross = (gesture, direction = 1, source = 'wheel', start = 0) => {
  let feedback = null;
  for (let i = 0; !feedback?.commit; i++) {
    feedback = gesture.feed(step * direction, direction, start, source);
    assert.ok(feedback, 'uncommitted capped input must always feed');
  }
  return feedback;
};

/** Feed roughly half the crossing effort without committing. */
const halfPush = (gesture, direction = 1, source = 'wheel', start = 0) => {
  let feedback = null;
  do {
    feedback = gesture.feed(step * direction, direction, start, source);
  } while (feedback && feedback.progress < 0.4);
  assert.ok(!feedback.commit);
  return feedback;
};

test('ordinary content contributes nothing at no edge', () => {
  const gesture = new BoundaryGesture();
  assert.equal(gesture.feed(56, null, 0, 'wheel'), null);
  assert.equal(gesture.feed(56, null, 10, 'wheel'), null);
});

test('progress damps sub-linearly and the page pull tracks it', () => {
  const gesture = new BoundaryGesture();
  const first = gesture.feed(step / 4, 1, 0, 'wheel');
  const second = gesture.feed(step / 4, 1, 0, 'wheel');
  assert.ok(first && second && !first.commit && !second.commit);
  assert.ok(second.progress - first.progress < first.progress,
    'later input must add less progress');
  assert.equal(first.pull, Math.round(MAX_PULL_PX * first.progress * 10) / 10);
});

test(`${FULL_PUSH_PX} sustained pixels crosses exactly on the last event`, () => {
  const gesture = new BoundaryGesture();
  let accumulated = 0;
  for (let i = 0; i < eventsToCross; i++) {
    accumulated += step;
    const feedback = gesture.feed(step * 1, 1, 0, 'wheel');
    assert.ok(feedback);
    assert.equal(feedback.commit, i === eventsToCross - 1);
    assert.equal(feedback.progress, rounded(Math.min(accumulated, FULL_PUSH_PX)));
  }
  const last = gesture.feed(0, 1, 0, 'wheel');
  assert.ok(!last, 'crossing consumed the push');
});

test('one large wheel event cannot exceed the per-event contribution cap', () => {
  const gesture = new BoundaryGesture();
  const big = gesture.feed(FULL_PUSH_PX * 100, 1, 0, 'wheel');
  assert.ok(big);
  assert.equal(big.progress, rounded(Math.min(MAX_INPUT_CONTRIBUTION_PX, FULL_PUSH_PX)));
  assert.equal(big.commit, MAX_INPUT_CONTRIBUTION_PX >= FULL_PUSH_PX);
});

test('abandoned progress decays exponentially to zero', () => {
  const gesture = new BoundaryGesture();
  gesture.feed(step, 1, 0, 'wheel');
  const after = gesture.tick(500);
  const expected = rounded(step / Math.E);
  assert.ok(after && Math.abs(after.progress - expected) < 0.002,
    `expected ${expected}, got ${after?.progress}`);
  let now = 500;
  while (gesture.tick(now)) now += 500;
  assert.equal(gesture.tick(now), null);
});

test('a committed wheel push pins the page while the stream keeps arriving', () => {
  const gesture = new BoundaryGesture();
  cross(gesture, 1, 'wheel', 0);
  assert.equal(gesture.isSuppressed('wheel', 100), true);
  // The stream keeps arriving within the gap, so the page stays at rest.
  assert.equal(gesture.isSuppressed('wheel', 200), true);
  // A quiet gap longer than GESTURE_GAP_MS ends the rest.
  assert.equal(gesture.isSuppressed('wheel', 400), false);
});

test('a continuous stream is held at rest but never longer than the cap', () => {
  const gesture = new BoundaryGesture();
  cross(gesture, 1, 'wheel', 0);
  for (let now = 50; now < REST_MAX_MS; now += 50) {
    assert.equal(gesture.feed(step, 1, now, 'wheel'), null);
    assert.equal(gesture.isSuppressed('wheel', now), true);
  }
  // Even mid-stream, the hard cap releases the page so no source starves.
  assert.equal(gesture.isSuppressed('wheel', REST_MAX_MS), false);
  const small = step / 3;
  const feedback = gesture.feed(small, 1, REST_MAX_MS, 'wheel');
  assert.ok(feedback && feedback.direction === 1 && !feedback.commit,
    'rearmed with zero progress');
  assert.equal(feedback.progress, rounded(small),
    'dropped events accumulated nothing');
});

test('direction reversal restarts the push', () => {
  const gesture = new BoundaryGesture();
  halfPush(gesture, 1, 'wheel', 0);
  const reversed = gesture.feed(-step / 6, -1, 10, 'wheel');
  assert.ok(reversed && reversed.direction === -1);
  assert.equal(reversed.progress, rounded(step / 6), 'old progress must not carry');
});

test('input away from the edge cancels the push', () => {
  const gesture = new BoundaryGesture();
  halfPush(gesture, 1, 'wheel', 0);
  assert.equal(gesture.feed(56, null, 10, 'wheel'), null);
  const back = gesture.feed(step, 1, 20, 'wheel');
  assert.equal(back?.progress, rounded(step), 'restart from zero after leaving edge');
});

test('touch commits once and rearms on the next touchstart', () => {
  const gesture = new BoundaryGesture();
  gesture.beginTouch(0);
  cross(gesture, 1, 'touch', 0);
  assert.equal(gesture.isSuppressed('touch', 0), true);
  assert.equal(gesture.feed(step, 1, 10, 'touch'), null);
  gesture.beginTouch(20);
  assert.equal(gesture.isSuppressed('touch', 20), false);
  cross(gesture, -1, 'touch', 20);
});

test('an abandoned touch rearms without any new touchstart', () => {
  const gesture = new BoundaryGesture();
  gesture.beginTouch(0);
  cross(gesture, 1, 'touch', 0);
  gesture.releaseTouch();
  assert.equal(gesture.isSuppressed('touch', 0), false);
});

test('navigation pins only the landing source; a new touch rearms touch', () => {
  const gesture = new BoundaryGesture();
  gesture.suppress(100);
  assert.equal(gesture.isSuppressed('wheel', 100), true);
  assert.equal(gesture.isSuppressed('touch', 100), false,
    'a wheel landing does not pin touch');
  gesture.suppress(100, 'touch');
  assert.equal(gesture.isSuppressed('touch', 100), true);
  gesture.beginTouch(120);
  assert.equal(gesture.isSuppressed('touch', 120), false);
});
