import * as T from 'three';
import { hamster, palette } from '../hamster/model';
import {
  breath,
  gaitPhases,
  travel,
  nibble,
  settle,
  plushPose,
  shove,
  tap,
  whiff,
} from '../hamster/mood';
import { heightScale } from './parts';

// One room unit spans this many sprite pixels, so both views agree on size.
const pixel = Math.SQRT1_2;
export const capacity = 14000;
// He repeats these moods for minutes on end, so keep a few shapes of each.
const loops = {
  sunbathe: [2 * breath, 24],
  type: [tap, 8],
  watch: [nibble, 14],
  sniff: [whiff, 12],
  shove: [shove, 16],
};
// The lamp's amber light would otherwise turn white fur brown.
const pale = new Set([palette.milk, palette.white]);

/** The hamster as a soft solid. Call `pose` to shape it for a moment. */
export function plush() {
  const geometry = new T.BufferGeometry();
  for (const name of ['position', 'normal', 'color'])
    geometry.setAttribute(
      name,
      new T.BufferAttribute(new Float32Array(capacity * 3), 3).setUsage(
        T.DynamicDrawUsage,
      ),
    );
  // Picking only needs a loose bound around every pose.
  geometry.boundingSphere = new T.Sphere(new T.Vector3(0, 24, 0), 60);
  geometry.boundingBox = new T.Box3(
    new T.Vector3(-40, -10, -40),
    new T.Vector3(40, 60, 40),
  );
  const mesh = new T.Mesh(
    geometry,
    new T.MeshLambertMaterial({ vertexColors: true }),
  );
  mesh.castShadow = true;
  const tint = new T.Color();
  function shape(pose) {
    const { position, normal, parts } = hamster(pose);
    const color = new Float32Array(position.length);
    for (const part of parts) {
      tint.set(part.color);
      if (pale.has(part.color)) tint.multiplyScalar(1.3);
      for (let i = part.first; i < part.first + part.count; i++)
        tint.toArray(color, i * 3);
    }
    return {
      position: Float32Array.from(position),
      normal: Float32Array.from(normal),
      color,
    };
  }
  let asleep, still, shown, last;
  const kept = new Map();
  function sample(mood, step, curve) {
    const key = mood + step + '/' + curve;
    if (!kept.has(key)) {
      const age = gaitPhases[mood]
        ? gaitPhases[mood][step] * travel[mood]
        : (step * loops[mood][0]) / loops[mood][1];
      kept.set(key, shape(plushPose(mood, age, undefined, curve)));
    }
    return kept.get(key);
  }
  function pose({ mood, age, from, curve = 0 }, y) {
    const pose = plushPose(mood, age, from, curve);
    mesh.position.y = y + pose.hop;
    // Interpolate the whole animal on straight paths and bends alike.
    const phases = gaitPhases[mood];
    if (phases && age > settle) {
      const period = travel[mood];
      const phase = (age % period) / period;
      const step = phases.findLastIndex((p) => p <= phase);
      const a = sample(mood, step, curve);
      const b = sample(mood, (step + 1) % phases.length, curve);
      const f =
        (phase - phases[step]) / ((phases[step + 1] ?? 1) - phases[step]);
      mesh.scale.set(pixel, pixel / heightScale, pixel);
      const { position, normal, color } = geometry.attributes;
      for (let i = 0; i < a.position.length; i++) {
        position.array[i] = a.position[i] + (b.position[i] - a.position[i]) * f;
        normal.array[i] = a.normal[i] + (b.normal[i] - a.normal[i]) * f;
      }
      position.needsUpdate = normal.needsUpdate = true;
      if (shown !== a) {
        color.array.set(a.color);
        color.needsUpdate = true;
        geometry.setDrawRange(0, a.position.length / 3);
      }
      shown = a;
      last = undefined;
      return;
    }
    // The chair turns at full speed, but limbs need only 30 shapes a second.
    if (last?.mood === mood && age >= last.age && age < last.age + 30) return;
    last = { mood, age };
    // The hamster sleeps most of the time. A breath only stretches the plush, so
    // scale one sleeping shape instead of rebuilding and uploading it all day.
    const dozing = mood === 'asleep' && age > settle;
    const next = dozing
      ? (asleep ??= { squash: pose.squash, ...shape(pose) })
      : mood === 'stare' && !pose.twitch && age > settle
        ? (still ??= shape(pose))
        : loops[mood] && age > settle
          ? sample(
              mood,
              Math.floor(
                ((age % loops[mood][0]) / loops[mood][0]) * loops[mood][1],
              ),
              curve,
            )
          : shape(pose);
    const swell = dozing ? pose.squash / asleep.squash : 1;
    // Undo the room's flattened height, or a turning plush looks squashed.
    const wide = pixel / Math.sqrt(swell);
    mesh.scale.set(wide, (pixel / heightScale) * swell, wide);
    if (next === shown) return;
    shown = next;
    for (const [name, attribute] of Object.entries(geometry.attributes)) {
      attribute.array.set(next[name]);
      attribute.needsUpdate = true;
    }
    geometry.setDrawRange(0, next.position.length / 3);
  }
  return { mesh, pose };
}
