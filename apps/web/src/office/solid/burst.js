import * as T from 'three';
import { context2d } from '../pixel';
import { chairPose } from '../chair';
import { effects, marks } from '../effects';
import { heightScale } from './parts';
/** @import { OfficeState } from '../state' */

const capacity = 120;
const ignore = () => {};

// Glyph textures are cached by their rows, which never change.
const textures = new Map();
function texture(rows) {
  if (!textures.has(rows)) {
    const canvas = document.createElement('canvas');
    canvas.width = rows[0].length;
    canvas.height = rows.length;
    const ctx = context2d(canvas);
    ctx.fillStyle = 'white';
    rows.forEach((row, y) =>
      [...row].forEach((mark, x) => mark === '#' && ctx.fillRect(x, y, 1, 1)),
    );
    const map = new T.CanvasTexture(canvas);
    map.magFilter = map.minFilter = T.NearestFilter;
    map.generateMipmaps = false;
    textures.set(rows, map);
  }
  return textures.get(rows);
}

/**
 * Launch smoke, landing dust and the signs over the hamster's head.
 * @param {OfficeState} state
 */
export function burst(root, state, [x, y, z]) {
  const batch = (geometry, material) => {
    const mesh = new T.InstancedMesh(geometry, material, capacity);
    mesh.setColorAt(0, new T.Color());
    mesh.frustumCulled = false;
    mesh.raycast = ignore;
    mesh.count = 0;
    root.add(mesh);
    return mesh;
  };
  const clouds = batch(
    new T.IcosahedronGeometry(1, 1),
    new T.MeshLambertMaterial({ flatShading: true }),
  );
  const embers = batch(new T.BoxGeometry(), new T.MeshBasicMaterial());
  const signs = Array.from({ length: 5 }, () => {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({ transparent: true, depthTest: false }),
    );
    sprite.raycast = ignore;
    sprite.renderOrder = 2;
    root.add(sprite);
    return sprite;
  });
  const matrix = new T.Matrix4(),
    tint = new T.Color();
  function fill(mesh, list, grow) {
    mesh.count = Math.min(capacity, list.length);
    mesh.visible = mesh.count > 0;
    if (!mesh.visible) return;
    for (let i = 0; i < mesh.count; i++) {
      const { u, d, h, size, color } = list[i];
      const r = Math.max(0.01, size * grow);
      matrix.makeScale(r, r / heightScale, r);
      matrix.setPosition(x + (u + d) / 2, y + h, z + (d - u) / 2);
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, tint.set(color));
    }
    mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
  }
  return (doing, yaw) => {
    const now = performance.now();
    const still = state.reduceMotion;
    const { puffs, sparks } = effects(still ? null : state.push?.motion, now);
    fill(clouds, puffs, Math.SQRT1_2);
    fill(embers, sparks, Math.SQRT1_2);
    const pose = !still && state.motion && chairPose(state.motion, now);
    const list = still || !doing ? [] : marks(doing);
    const spot = doing?.spot;
    signs.forEach((sprite, i) => {
      sprite.visible = Boolean(list[i]);
      if (!sprite.visible) return;
      const { rows, u, h, color } = list[i];
      sprite.material.map = texture(rows);
      sprite.material.color.set(color);
      sprite.scale.set(
        rows[0].length * Math.SQRT1_2,
        (rows.length * Math.SQRT1_2) / heightScale,
        1,
      );
      // Keep hearts and stars spread across the screen at every camera angle.
      const offset = pose ? pose.offset / 2 : 0;
      const angle = Math.PI / 4 + yaw;
      sprite.position.set(
        (spot ? spot.x : x + offset) + u * Math.SQRT1_2 * Math.cos(angle),
        (spot ? spot.y : y + 45 + (pose ? pose.lift - pose.sink : 0)) + h,
        (spot ? spot.z : z - offset) - u * Math.SQRT1_2 * Math.sin(angle),
      );
    });
  };
}
