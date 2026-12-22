import * as T from 'three';
import { dedenne, palette } from '../dedenne/model';
import { plushPose } from '../dedenne/mood';
import { heightScale } from './parts';

// One room unit spans this many sprite pixels, so both views agree on size.
const pixel = Math.SQRT1_2;
export const capacity = 14000;
// The lamp's amber light would otherwise turn cream felt brown.
const pale = new Set([palette.cream, palette.belly, palette.white]);

/** Dedenne as a soft solid. Call the result to pose it for a moment. */
export function plush(parent, x, y, z) {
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
    new T.Vector3(-36, -2, -28),
    new T.Vector3(36, 56, 28),
  );
  const mesh = new T.Mesh(
    geometry,
    new T.MeshLambertMaterial({ vertexColors: true }),
  );
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  parent.add(mesh);
  const tint = new T.Color();
  function shape(pose) {
    const { position, normal, parts } = dedenne(pose);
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
  let asleep, shown, last;
  return ({ mood, age, from }) => {
    const pose = plushPose(mood, age, from);
    mesh.position.y = y + pose.hop;
    // The chair turns at full speed, but limbs need only 30 shapes a second.
    if (last?.mood === mood && age >= last.age && age < last.age + 30) return;
    last = { mood, age };
    // Dedenne sleeps most of the time. A breath only stretches the plush, so
    // scale one sleeping shape instead of rebuilding and uploading it all day.
    const dozing = mood === 'asleep' && age > 200;
    const next = dozing
      ? (asleep ??= { squash: pose.squash, ...shape(pose) })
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
  };
}
