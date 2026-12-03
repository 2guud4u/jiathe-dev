import assert from 'node:assert/strict';
import test from 'node:test';
import { BoundaryGesture } from './boundary-gesture.ts';

test('ordinary content does not accumulate a boundary push', () => {
  const gesture = new BoundaryGesture();
  assert.equal(gesture.feed(56, null, 0, 'wheel'), null);
  assert.equal(gesture.feed(56, null, 10, 'wheel'), null);
  assert.deepEqual(gesture.feed(56, 1, 20, 'wheel'), {
    direction: 1, progress: 0.5, commit: false,
  });
});

test('a deliberate push shows a cue before committing at 112 pixels', () => {
  const gesture = new BoundaryGesture();
  assert.deepEqual(gesture.feed(28, 1, 0, 'wheel'), {
    direction: 1, progress: 0.25, commit: false,
  });
  assert.deepEqual(gesture.feed(28, 1, 10, 'wheel'), {
    direction: 1, progress: 0.5, commit: false,
  });
  assert.deepEqual(gesture.feed(56, 1, 20, 'wheel'), {
    direction: 1, progress: 1, commit: true,
  });
});

test('one large wheel event cannot skip the cue', () => {
  const gesture = new BoundaryGesture();
  assert.deepEqual(gesture.feed(1000, 1, 0, 'wheel'), {
    direction: 1, progress: 0.5, commit: false,
  });
  assert.deepEqual(gesture.feed(56, 1, 1, 'wheel'), {
    direction: 1, progress: 1, commit: true,
  });
});

test('momentum extends the lock until a complete quiet gap', () => {
  const gesture = new BoundaryGesture();
  gesture.feed(56, 1, 0, 'wheel');
  gesture.feed(56, 1, 10, 'wheel');
  for (const now of [200, 400, 600, 800, 1000]) {
    assert.equal(gesture.feed(200, 1, now, 'wheel'), null);
  }
  assert.equal(gesture.feed(56, 1, 1239, 'wheel'), null);
  assert.deepEqual(gesture.feed(56, 1, 1479, 'wheel'), {
    direction: 1, progress: 0.5, commit: false,
  });
  assert.deepEqual(gesture.feed(56, 1, 1480, 'wheel'), {
    direction: 1, progress: 1, commit: true,
  });
});

test('direction reversal cancels the old push', () => {
  const gesture = new BoundaryGesture();
  gesture.feed(56, 1, 0, 'wheel');
  assert.deepEqual(gesture.feed(-28, -1, 10, 'wheel'), {
    direction: -1, progress: 0.25, commit: false,
  });
  assert.deepEqual(gesture.feed(28, 1, 20, 'wheel'), {
    direction: 1, progress: 0.25, commit: false,
  });
});

test('short pages accept an immediate edge but missing adjacent pages never cue', () => {
  const gesture = new BoundaryGesture();
  assert.deepEqual(gesture.feed(-56, -1, 0, 'wheel'), {
    direction: -1, progress: 0.5, commit: false,
  });
  assert.equal(gesture.feed(-56, null, 10, 'wheel'), null);
  assert.deepEqual(gesture.feed(-56, -1, 20, 'wheel'), {
    direction: -1, progress: 0.5, commit: false,
  });
  assert.equal(gesture.feed(56, -1, 30, 'wheel'), null);
});

test('partial wheel progress expires after 650 milliseconds of silence', () => {
  const gesture = new BoundaryGesture();
  gesture.feed(56, 1, 0, 'wheel');
  assert.deepEqual(gesture.feed(28, 1, 650, 'wheel'), {
    direction: 1, progress: 0.25, commit: false,
  });
});

test('touch uses actual distance and commits only once until a new touch', () => {
  const gesture = new BoundaryGesture();
  gesture.beginTouch();
  assert.deepEqual(gesture.feed(112, 1, 0, 'touch'), {
    direction: 1, progress: 1, commit: true,
  });
  assert.equal(gesture.feed(224, 1, 1000, 'touch'), null);
  gesture.endTouch();
  assert.equal(gesture.feed(112, 1, 2000, 'touch'), null);
  gesture.beginTouch();
  assert.deepEqual(gesture.feed(-112, -1, 2001, 'touch'), {
    direction: -1, progress: 1, commit: true,
  });
});

test('ending a partial touch cancels its push', () => {
  const gesture = new BoundaryGesture();
  gesture.beginTouch();
  gesture.feed(84, 1, 0, 'touch');
  gesture.endTouch();
  gesture.beginTouch();
  assert.deepEqual(gesture.feed(28, 1, 10, 'touch'), {
    direction: 1, progress: 0.25, commit: false,
  });
});

test('explicit navigation locks trailing wheel and touch input', () => {
  const gesture = new BoundaryGesture();
  gesture.feed(56, 1, 0, 'wheel');
  gesture.lock(10);
  assert.equal(gesture.feed(112, 1, 20, 'touch'), null);
  gesture.endTouch();
  assert.equal(gesture.feed(112, 1, 30, 'touch'), null);
  assert.equal(gesture.feed(1000, 1, 200, 'wheel'), null);
  assert.equal(gesture.feed(1000, 1, 400, 'wheel'), null);
  assert.deepEqual(gesture.feed(56, 1, 640, 'wheel'), {
    direction: 1, progress: 0.5, commit: false,
  });
  gesture.beginTouch();
  assert.deepEqual(gesture.feed(28, 1, 650, 'touch'), {
    direction: 1, progress: 0.25, commit: false,
  });
});

test('input-source changes cancel partial pushes in both directions', () => {
  const gesture = new BoundaryGesture();
  gesture.feed(56, 1, 0, 'wheel');
  assert.deepEqual(gesture.feed(28, 1, 10, 'touch'), {
    direction: 1, progress: 0.25, commit: false,
  });
  assert.deepEqual(gesture.feed(28, 1, 20, 'wheel'), {
    direction: 1, progress: 0.25, commit: false,
  });
});

test('abandoning a cue clears its push without unlocking committed momentum', () => {
  const gesture = new BoundaryGesture();
  gesture.feed(56, 1, 0, 'wheel');
  gesture.cancelPush();
  assert.deepEqual(gesture.feed(56, 1, 10, 'wheel'), {
    direction: 1, progress: 0.5, commit: false,
  });
  gesture.feed(56, 1, 20, 'wheel');
  gesture.cancelPush();
  assert.equal(gesture.isLocked('wheel'), true);
  assert.equal(gesture.feed(56, 1, 30, 'wheel'), null);
});

test('committed wheel leftovers stay locked inside the newly entered content', () => {
  const gesture = new BoundaryGesture();
  gesture.feed(56, 1, 0, 'wheel');
  gesture.feed(56, 1, 10, 'wheel');
  assert.equal(gesture.isLocked('wheel'), true);
  assert.equal(gesture.feed(56, null, 200, 'wheel'), null);
  assert.equal(gesture.isLocked('wheel'), true);
  assert.equal(gesture.feed(56, null, 439, 'wheel'), null);
  assert.equal(gesture.isLocked('wheel'), true);
  assert.equal(gesture.feed(56, null, 679, 'wheel'), null);
  assert.equal(gesture.isLocked('wheel'), false);
});

test('explicit lock exposes both sources and a new touch rearms only touch', () => {
  const gesture = new BoundaryGesture();
  gesture.lock(0);
  assert.equal(gesture.isLocked('wheel'), true);
  assert.equal(gesture.isLocked('touch'), true);
  gesture.beginTouch();
  assert.equal(gesture.isLocked('touch'), false);
  assert.equal(gesture.isLocked('wheel'), true);
});
