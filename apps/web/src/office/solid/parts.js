import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { context2d, start } from '../pixel';

// At 45 degrees azimuth and 30 degrees elevation this scale projects the
// room onto the same 2:1 pixel grid used by the Canvas fallback.
export const heightScale = Math.sqrt(2 / 3);

export function group(parent, name = '', x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  g.name = name;
  parent.add(g);
  return g;
}

// Dimensions and centres are in room coordinates. Build each rigid assembly
// once, baking the local transforms into one coloured triangle mesh.
const paint = new T.MeshLambertMaterial({
  vertexColors: true,
  flatShading: true,
});
/** What a solid is made of until bake() joins it with the others */
class Solid extends T.Object3D {
  constructor(geometry, color) {
    super();
    this.geometry = geometry;
    this.color = new T.Color(color);
  }
}
function part(parent, geometry, x, y, z, color) {
  const object = new Solid(geometry, color);
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}
export function box(parent, x, y, z, w, h, d, color, bevel = 0) {
  return part(
    parent,
    bevel >= 0.7
      ? new RoundedBoxGeometry(w, h, d, 1, bevel)
      : new T.BoxGeometry(w, h, d),
    x,
    y,
    z,
    color,
  );
}
export function drum(parent, x, y, z, r, h, color, top = r, sides = 12) {
  return part(parent, new T.CylinderGeometry(top, r, h, sides), x, y, z, color);
}
export function ball(parent, x, y, z, w, h, d, color) {
  return part(
    parent,
    new T.SphereGeometry(1, 10, 7).scale(w / 2, h / 2, d / 2),
    x,
    y,
    z,
    color,
  );
}
export function ring(parent, x, y, z, r, thickness, color) {
  return part(parent, new T.TorusGeometry(r, thickness, 6, 20), x, y, z, color);
}
export function rod(parent, a, b, r, color) {
  const direction = new T.Vector3(...b).sub(new T.Vector3(...a));
  const mid = a.map((n, i) => (n + b[i]) / 2);
  const shaft = drum(parent, ...mid, r, direction.length(), color, r, 8);
  shaft.quaternion.setFromUnitVectors(
    new T.Vector3(0, 1, 0),
    direction.normalize(),
  );
  return shaft;
}
export function bake(parent) {
  const vertices = [],
    colors = [];
  for (const child of [...parent.children]) {
    if (child.isGroup) bake(child);
    if (!child.color) continue;
    child.updateMatrix();
    const geo = child.geometry.applyMatrix4(child.matrix);
    const pos = geo.attributes.position;
    for (let i = 0; i < (geo.index?.count ?? pos.count); i++) {
      const j = geo.index ? geo.index.getX(i) : i;
      vertices.push(pos.getX(j), pos.getY(j), pos.getZ(j));
      colors.push(child.color.r, child.color.g, child.color.b);
    }
    parent.remove(child);
    geo.dispose();
  }
  if (!vertices.length) return;
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const mesh = new T.Mesh(geometry, paint);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
}

// Only the artwork on a surface is rasterised. Its housing, supports and
// controls are separate solids and occlude the pixels through the depth buffer.
export function surface(parent, x, y, z, w, h, draw, lit = false) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = context2d(canvas);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.magFilter = map.minFilter = T.NearestFilter;
  map.generateMipmaps = false;
  const Material = lit ? T.MeshLambertMaterial : T.MeshBasicMaterial;
  const mesh = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new Material({ map, alphaTest: 0.4 }),
  );
  mesh.receiveShadow = lit;
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return Object.assign(mesh, {
    paint(t = 0, pan = 0) {
      ctx.clearRect(0, 0, w, h);
      start(ctx, 352);
      draw(t, pan, ctx);
      map.needsUpdate = true;
    },
  });
}

function fade(inner, outer) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = context2d(canvas);
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'white');
  gradient.addColorStop(inner, outer);
  gradient.addColorStop(1, '#fff0');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  return new T.CanvasTexture(canvas);
}
const contact = fade(0.62, '#ffffffc0');
const halo = fade(0.36, '#ffffff68');
export function shadow(parent, x, y, z, w, d, opacity = 0.55) {
  const mesh = new T.Mesh(
    new T.PlaneGeometry(w, d),
    new T.MeshBasicMaterial({
      map: contact,
      color: '#351327',
      transparent: true,
      depthWrite: false,
      opacity,
    }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}
export function glow(parent, x, y, z, size, color, opacity) {
  const sprite = new T.Sprite(
    new T.SpriteMaterial({
      map: halo,
      blending: T.AdditiveBlending,
      color,
      opacity,
      transparent: true,
      depthWrite: false,
    }),
  );
  sprite.position.set(x, y, z);
  sprite.scale.setScalar(size);
  parent.add(sprite);
  return sprite;
}
