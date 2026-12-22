import assert from 'node:assert/strict';
import { test } from 'node:test';
import { beside } from '../../apps/web/src/office/beside.js';
import { labelOf, names } from '../../apps/web/src/office/objects.js';
import { frameRoom, slideRoom } from '../../apps/web/src/office/view.js';

test('every label starts with the one name of its object', () => {
  assert.equal(new Set(Object.values(names)).size, Object.keys(names).length);
  for (const on of [true, false])
    for (const sleeping of [true, false])
      for (const key of Object.keys(names)) {
        const state = {
          sleeping,
          portraitOn: on,
          deckOn: on,
          lights: on,
          playing: on,
          empty: on,
          bagOpen: on,
        };
        const [name] = labelOf(key, state, !on).split(' · ');
        assert.equal(name, names[key]);
      }
});

test('labels say where the two doors lead', () => {
  assert.match(labelOf('robot', {}), /Projects$/);
  assert.match(labelOf('bag', {}), /Profile$/);
});

const overlaps = (a, b) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

test('a message sits next to its object, on screen and off the controls', () => {
  const size = { width: 200, height: 40 };
  for (const [width, height] of [
    [390, 844],
    [1440, 900],
    [320, 568],
  ]) {
    const screen = { width, height };
    const controls = [
      { left: width - 240, top: 16, right: width - 16, bottom: 60 },
      { left: 16, top: height - 60, right: width - 16, bottom: height - 16 },
    ];
    for (let x = 0; x < width; x += 30)
      for (let y = 70; y < height - 130; y += 30) {
        const object = { left: x, top: y, right: x + 60, bottom: y + 60 };
        const box = beside(object, size, screen, controls);
        assert.ok(box.left >= 8 && box.right <= width - 8);
        assert.ok(box.top >= 8 && box.bottom <= height - 8);
        for (const other of [object, ...controls])
          assert.ok(!overlaps(box, other), `${width} ${x} ${y}`);
        const apart = Math.max(
          object.left - box.right,
          box.left - object.right,
          object.top - box.bottom,
          box.top - object.bottom,
        );
        assert.ok(apart <= 10, `${width} ${x} ${y} is ${apart} away`);
      }
  }
});

test('a phone crops the room and a drag reaches both sides before turning', () => {
  assert.equal(frameRoom(1440, 900).spare, 0);
  assert.equal(frameRoom(768, 1024).spare, 0);
  const phone = frameRoom(390, 844);
  assert.ok((418 / phone.tall) * 844 >= 422);
  assert.ok(phone.spare > 0);
  const [near, unused] = slideRoom(0, -0.1, phone);
  assert.ok(near > 0 && near < phone.spare);
  assert.ok(Math.abs(unused) < 1e-9);
  const [end, rest] = slideRoom(0, -1, phone);
  assert.equal(end, phone.spare);
  assert.ok(rest < 0 && rest > -1);
});
