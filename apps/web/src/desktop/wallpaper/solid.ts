import * as T from 'three';
import {
  boxSize,
  createList,
  leafSize,
  lightSize,
  pattern,
  type List,
} from './list.ts';
import { buildCity, lampPosts, landEnd } from './makati.ts';
import { awake, sunPath } from './palette.ts';
import { paintSky } from './sky.ts';
import type { View, World } from './world.ts';

const unpack = /* glsl */ `
vec3 unpack(float ink) {
  vec3 color = vec3(floor(ink / 65536.0), floor(mod(ink, 65536.0) / 256.0), mod(ink, 256.0));
  return pow(color / 255.0, vec3(2.2));
}
float chance(vec2 seed) {
  return fract(sin(dot(seed, vec2(127.1, 311.7))) * 43758.5453);
}`;

type Program = T.WebGLProgramParametersWithUniforms;
type Shape = 'box' | 'tube' | 'ball';

/** Puts one copy of a cube, a tube or a ball where its row says. */
const place = (kind: Shape) => /* glsl */ `
attribute vec4 rowA;
attribute vec4 rowB;
attribute vec4 rowC;
attribute vec4 rowD;
vec3 sizeOf() { return vec3(rowA.w, rowB.xy); }
vec2 turned(vec2 at) {
  float c = cos(rowD.w), s = sin(rowD.w);
  return vec2(at.x * c - at.y * s, at.x * s + at.y * c);
}
vec3 along(vec3 at) {
  float axis = rowC.x;
  return axis < 0.5 ? vec3(at.y, -at.x, at.z)
    : axis < 1.5 ? at
    : axis < 2.5 ? vec3(at.x, -at.z, at.y)
    : axis < 3.5 ? vec3(-at.y, at.x, at.z)
    : vec3(at.x, at.z, -at.y);
}
vec3 placed() {
  vec3 at = position;
  vec2 top = vec2(rowC.w, rowD.x);
  ${kind === 'tube' ? 'at.xz *= mix(1.0, top.x, at.y + 0.5); at = along(at);' : ''}
  float up = at.y + 0.5;
  ${kind === 'box' ? 'at.xz *= mix(vec2(1.0), top, up);' : ''}
  at *= sizeOf();
  at.xz = turned(at.xz + rowD.yz * up);
  return at + rowA.xyz + vec3(0.0, rowB.x * 0.5, 0.0);
}
vec3 facing() {
  ${
    kind === 'tube'
      ? 'vec3 to = along(normal);'
      : kind === 'ball'
        ? 'vec3 to = normal;'
        : `vec3 to = normal;
  vec3 size = sizeOf();
  // A side leans outward by as much as its top lies outside its foot.
  if (abs(normal.x) > 0.5) to = vec3(normal.x * size.y, -(normal.x * rowD.y + 0.5 * size.x * (rowC.w - 1.0)), 0.0);
  else if (abs(normal.z) > 0.5) to = vec3(0.0, -(normal.z * rowD.z + 0.5 * size.z * (rowD.x - 1.0)), normal.z * size.y);`
  }
  to.xz = turned(to.xz);
  return normalize(to);
}`;

/** Shared shader inputs for wind, cloud cover and office lights */
const air = `
uniform float uTime;
uniform float uSun;
uniform float uDark;
varying vec3 cityPosition;`;

// Project a broad, soft cloud shadow onto the city without updating shadow maps.
const moved = `#include <lights_fragment_end>
#if NUM_DIR_LIGHT_SHADOWS > 1
if (receiveShadow && uMoving > 0.5) reflectedLight.directDiffuse *= getShadow(directionalShadowMap[1], directionalLightShadows[1].shadowMapSize, 1.0, directionalLightShadows[1].shadowBias, directionalLightShadows[1].shadowRadius, vDirectionalShadowCoord[1]);
#endif
float ax = cityPosition.x + cityPosition.y * .43 - uTime * 19.0;
float az = cityPosition.z - cityPosition.y * .46;
float band = cos(.012*ax + .004*az + .22*sin(.037*az)) +
  .34*cos(.03*ax - .014*az) + .12*sin(.049*ax+.055*az);
float shade = uSun * smoothstep(-.15, .86, band);
reflectedLight.directDiffuse *= 1.0 - shade * .55;
reflectedLight.indirectDiffuse *= mix(vec3(1.),vec3(.87,.92,1.),shade);`;

/**
 * Shapes stay as plain numbers. The graphics card places them, colors them and
 * draws their windows, so a frame only copies a few arrays.
 */
function paintShapes(kind: Shape, uniforms: Record<string, T.IUniform>) {
  const put = (shader: Program) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
${place(kind)}
flat varying vec4 vInk;
${air}
flat varying float vSeed;
varying vec3 vSpot;
varying vec3 vSide;`,
      )
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = facing();')
      .replace(
        '#include <begin_vertex>',
        `vec3 transformed = placed();
cityPosition = transformed;
vInk = vec4(rowB.zw, ${kind === 'box' ? 'rowC.xy' : '0.0, 0.0'});
vSeed = rowC.z;
vSide = normal;
vSpot = (position + 0.5) * sizeOf();`,
      );
  };
  const solid = new T.MeshLambertMaterial({
    flatShading: kind !== 'box',
    // Boxes have no underside, so the sides that face the sun cast the shadow.
    shadowSide: T.FrontSide,
  });
  solid.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    put(shader);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
flat varying vec4 vInk;
${air}
flat varying float vSeed;
varying vec3 vSpot;
varying vec3 vSide;
uniform float uMoving;
uniform float uAwake;
uniform vec3 uSky;
${unpack}`,
      )
      .replace(
        '#include <color_fragment>',
        `diffuseColor.rgb = unpack(vInk.x);
float shine = vInk.y;
vec3 lit = vec3(0.0);
if (vInk.z > 0.5 && abs(vSide.y) < 0.5) {
  // Rooms are larger than in 2D, so that each one covers a few pixels.
  vec2 cell = 1.5 * (vInk.z < 1.5 ? vec2(4.0, 5.0) : vInk.z < 2.5 ? vec2(7.0, 5.0) : vInk.z < 3.5 ? vec2(4.0, 12.0) : vec2(6.0, 6.0));
  vec2 edge = vInk.z < 1.5 ? vec2(0.25, 0.4) : vInk.z < 2.5 ? vec2(0.0, 0.4) : vInk.z < 3.5 ? vec2(0.25, 0.09) : vec2(0.33, 0.33);
  float along = abs(vSide.x) > 0.5 ? vSpot.z : vSpot.x;
  vec2 spot = vec2(along, vSpot.y) / cell;
  // Far windows are smaller than a pixel, so they melt into the wall.
  vec2 blur = clamp(fwidth(spot) * 1.2, 0.001, 1.0);
  vec2 inside = smoothstep(edge - blur, edge + blur, fract(spot));
  float melt = clamp(max(blur.x, blur.y) * 1.4 - 0.4, 0.0, 1.0);
  float pane = mix(inside.x * inside.y, (1.0 - edge.x) * (1.0 - edge.y), melt);
  vec2 room = vec2(floor(spot.x), floor(vSpot.y / (vInk.z > 2.5 && vInk.z < 3.5 ? 9.0 : cell.y)));
  float turn = chance(room + vSeed + vSide.x * 3.0);
  vec3 glass = mix(unpack(vInk.w), uSky, 0.18);
  diffuseColor.rgb = mix(diffuseColor.rgb, glass, pane);
  float on = mix(step(turn, uAwake), uAwake, melt);
  // Neighboring offices change hands together, a few desks at a time.
  float groupSeed = chance(vec2(vSeed + room.y, floor(room.x/3.0)+vSide.x));
  float phase = mod(uTime + groupSeed*101.0, 41.0+groupSeed*35.0) - mod(room.x,3.0)*.35;
  float shift = smoothstep(0.,1.1,phase)*(1.-smoothstep(13.,14.,phase));
  on = mix(on,step(.84,groupSeed),uDark*(1.-melt)*step(.69,groupSeed)*shift);
  lit = on * mix(vec3(1.0, 0.62, 0.24), vec3(0.55, 0.76, 0.9), step(0.8, chance(room.yx + vSeed))) * pane * min(1.0, uDark * 1.4 + 0.1) * 0.75;
}`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `totalEmissiveRadiance = diffuseColor.rgb * shine + lit;
diffuseColor.rgb *= 1.0 - shine;`,
      )
      .replace('#include <lights_fragment_end>', moved)
      .replace('#include <dithering_fragment>', dither);
  };
  const shadow = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
  shadow.onBeforeCompile = put;
  // Each kind has its own program, although the materials look alike.
  solid.customProgramCacheKey = shadow.customProgramCacheKey = () => kind;
  return { solid, shadow };
}
// Fewer shades and an ordered pattern keep the look of pixel art.
const dither = `
const float steps[16] = float[16](${pattern.map((step) => step.toFixed(5)).join(', ')});
ivec2 grid = ivec2(gl_FragCoord.xy) & 3;
gl_FragColor.rgb = floor(gl_FragColor.rgb * 26.0 + steps[grid.y * 4 + grid.x]) / 26.0;`;

function paintLeaves(uniforms: Record<string, T.IUniform>) {
  const put = (shader: Program, animate: boolean) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute vec4 clump;
attribute float leaf;
${air}
flat varying float vLeaf;`,
      )
      .replace(
        '#include <begin_vertex>',
        `vLeaf = leaf;
vec3 transformed = position * clump.w * (1.0 + 0.16 * sin(position.x * 9.0 + clump.x) * cos(position.z * 8.0 + clump.z)) + clump.xyz;
cityPosition = transformed;
${
  animate
    ? `
float q = uTime - .020*clump.x + .005*clump.z;
float wind = .16 + .84*pow(.5+.5*sin(q*.64 + .65*sin(q*.38)),3.0);
float a = uTime * 2.35 - clump.x*.041 + clump.z*.055;
float sway = wind * (.125+.079*sin(a)+.025*sin(2.26*a+position.y));
transformed.x += sway * clump.w * (.93+.36*position.y);
transformed.y -= .17*sway * clump.w;
transformed.z += wind*.05*clump.w*sin(a*.83);`
    : ''
}`,
      );
  };
  const solid = new T.MeshLambertMaterial({ flatShading: true });
  solid.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    put(shader, true);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uMoving;
${air}
flat varying float vLeaf;
${unpack}`,
      )
      .replace('#include <color_fragment>', 'diffuseColor.rgb = unpack(vLeaf);')
      .replace('#include <lights_fragment_end>', moved)
      .replace('#include <dithering_fragment>', dither);
  };
  const shadow = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
  // The city shadow map is cached until the sun moves. Keep the canopy centered.
  shadow.onBeforeCompile = (shader) => put(shader, false);
  solid.customProgramCacheKey = shadow.customProgramCacheKey = () => 'leaf';
  return { solid, shadow };
}

/** A flat pool on the ground, or a round halo for lamps in the air */
export const glowMaterial = () =>
  new T.ShaderMaterial({
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
attribute vec4 clump;
attribute vec2 leaf;
varying vec2 vSpot;
varying vec3 vColor;
${unpack}
void main() {
  vSpot = position.xy;
  vColor = unpack(leaf.x) * leaf.y;
  vec4 spot;
  if (clump.y < 3.0) spot = viewMatrix * vec4(clump.xyz + vec3(position.x, 0.0, position.y) * clump.w + vec3(0.0, 0.8, 0.0), 1.0);
  else spot = viewMatrix * vec4(clump.xyz, 1.0) + vec4(position.xy * clump.w * 0.8, clump.w * 0.3, 0.0);
  gl_Position = projectionMatrix * spot;
}`,
    fragmentShader: `
varying vec2 vSpot;
varying vec3 vColor;
void main() {
  const float steps[16] = float[16](${pattern.map((step) => step.toFixed(5)).join(', ')});
  ivec2 grid = ivec2(gl_FragCoord.xy) & 3;
  float fall = max(0.0, 1.0 - length(vSpot));
  fall = floor(fall * fall * 9.0 + steps[grid.y * 4 + grid.x]) / 9.0;
  if (fall <= 0.0) discard;
  gl_FragColor = vec4(vColor * fall * 0.75, 1.0);
}`,
  });

/** Joins corners that meet, since the card finds the flat faces by itself. */
function weld(round: T.BufferGeometry) {
  const from = round.getAttribute('position');
  const corners = new Map<string, number>();
  const places: number[] = [];
  const index = Array.from({ length: from.count }, (_, i) => {
    const at = [from.getX(i), from.getY(i), from.getZ(i)];
    const key = at.map((part) => part.toFixed(4)).join();
    const known = corners.get(key);
    if (known !== undefined) return known;
    corners.set(key, places.length / 3);
    places.push(...at);
    return places.length / 3 - 1;
  });
  const joined = new T.BufferGeometry();
  const position = new T.Float32BufferAttribute(places, 3);
  joined.setIndex(index);
  joined.setAttribute('position', position);
  joined.setAttribute('normal', position);
  return joined;
}

/** A box without its underside, which nobody can see from up here */
function openBox() {
  const box = new T.BoxGeometry(1, 1, 1);
  const { start, count } = box.groups[3];
  const index = [...box.index!.array];
  index.splice(start, count);
  box.setIndex(index);
  return box;
}

/** Rows from the nearest to the farthest, so that hidden walls cost nothing */
function nearFirst(data: Float32Array, count: number) {
  const front = (i: number) =>
    data[i * boxSize + 2] + data[i * boxSize + 5] / 2;
  const order = Array.from({ length: count }, (_, i) => i);
  // Wide ground lies under everything else.
  const flat = (i: number) => Number(data[i * boxSize + 4] < 3);
  order.sort((a, b) => flat(a) - flat(b) || front(b) - front(a));
  const sorted = new Float32Array(count * boxSize);
  order.forEach((from, to) =>
    sorted.set(
      data.subarray(from * boxSize, (from + 1) * boxSize),
      to * boxSize,
    ),
  );
  return sorted;
}

/** One geometry whose copies read their place from a growing array */
export function copies(
  shape: T.BufferGeometry,
  stride: number,
  parts: readonly (readonly [string, number, number])[],
) {
  const geometry = new T.InstancedBufferGeometry();
  geometry.setIndex(shape.index);
  for (const [name, attribute] of Object.entries(shape.attributes))
    geometry.setAttribute(name, attribute);
  let buffer: T.InstancedInterleavedBuffer | undefined;
  return {
    geometry,
    fill(data: Float32Array, count: number, still = false) {
      if (!buffer || buffer.array.length < data.length) {
        geometry.dispose();
        buffer = new T.InstancedInterleavedBuffer(data, stride);
        buffer.setUsage(still ? T.StaticDrawUsage : T.DynamicDrawUsage);
        for (const [name, size, offset] of parts)
          geometry.setAttribute(
            name,
            new T.InterleavedBufferAttribute(buffer, size, offset),
          );
      }
      buffer.array = data;
      buffer.clearUpdateRanges();
      buffer.addUpdateRange(0, count * stride);
      buffer.needsUpdate = true;
      geometry.instanceCount = count;
    },
  };
}
export const shapeParts = [
  ['rowA', 4, 0],
  ['rowB', 4, 4],
  ['rowC', 4, 8],
  ['rowD', 4, 12],
] as const;
export const leafParts = [
  ['clump', 4, 0],
  ['leaf', 1, 4],
] as const;
export const lightParts = [
  ['clump', 4, 0],
  ['leaf', 2, 4],
] as const;

/** Things that stay, and things that move, cast shadows on different maps. */
const layers = { still: 1, moving: 2 };
/** How far the sun moves before the city casts new shadows, in radians */
const sunStep = 0.012;
/** Seconds that one picture of the sky lasts */
const skyTime = 0.14;

/** The shapes and materials of the city, which Storybook shows too */
export function createPaint(moving: 0 | 1) {
  const uniforms = {
    uTime: { value: 0 },
    uSun: { value: 0 },
    uMoving: { value: moving as number },
    uAwake: { value: 0 },
    uDark: { value: 0 },
    uSky: { value: new T.Color() },
  };
  return {
    uniforms,
    inks: {
      box: paintShapes('box', uniforms),
      tube: paintShapes('tube', uniforms),
      ball: paintShapes('ball', uniforms),
    },
    leaves: paintLeaves(uniforms),
    shapes: {
      box: openBox(),
      tube: new T.CylinderGeometry(0.54, 0.54, 1, 8),
      ball: weld(new T.IcosahedronGeometry(0.53, 1)),
    },
    clump: weld(new T.IcosahedronGeometry(1, 1)),
  };
}

/** The same city through a camera on a high floor */
export function createSolid(
  world: World,
  context: WebGL2RenderingContext,
  lost: (reason: unknown) => void,
) {
  const canvas = context.canvas as HTMLCanvasElement;
  const renderer = new T.WebGLRenderer({ canvas, context });
  renderer.shadowMap.enabled = true;
  // One look per pixel is enough, because a pixel is larger than its texel.
  renderer.shadowMap.type = T.BasicShadowMap;
  canvas.addEventListener('webglcontextlost', lost);

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(36, 1, 20, 3200);
  const fog = new T.Fog(0xffffff, 620, 2300);
  scene.fog = fog;
  const sky = new T.HemisphereLight(0xffffff, 0x8a8f98, 1);
  scene.add(sky);
  /**
   * Two suns at one place. The first one shines. Its map holds the shadows of
   * the city, which only change with the hour. The second one is dark and only
   * lends its small map to whatever moves.
   */
  const suns = ([layers.still, layers.moving] as const).map((layer, i) => {
    const sun = new T.DirectionalLight(0xffffff, 0);
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(i ? 1024 : 2048);
    sun.shadow.bias = i ? -0.0012 : -0.0006;
    sun.shadow.normalBias = i ? 0.3 : 0.6;
    sun.shadow.autoUpdate = false;
    Object.assign(sun.shadow.camera, {
      left: -460,
      right: 460,
      top: 330,
      bottom: -330,
      near: 10,
      far: 1500,
    });
    sun.shadow.camera.layers.set(layer);
    sun.target.position.set(320, 0, -190);
    scene.add(sun, sun.target);
    return sun;
  });

  const { uniforms, inks, leaves, shapes, clump } = createPaint(1);
  const card = new T.PlaneGeometry(2, 2);
  function add(geometry: T.BufferGeometry, material: T.Material) {
    const mesh = new T.Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  }
  /** Something that only casts shadows, on the map of its layer */
  function shade(
    geometry: T.BufferGeometry,
    { solid, shadow }: { solid: T.Material; shadow: T.Material },
    layer: number,
  ) {
    const mesh = add(geometry, solid);
    mesh.customDepthMaterial = shadow;
    mesh.castShadow = true;
    mesh.layers.set(layer);
  }
  const kinds = ['box', 'tube', 'ball'] as const;
  const rowsOf = (list: List, kind: Shape) =>
    kind === 'box'
      ? ([list.boxes, list.boxCount] as const)
      : kind === 'tube'
        ? ([list.tubes, list.tubeCount] as const)
        : ([list.balls, list.ballCount] as const);
  /** The left, right, bottom and top edges of the view, as planes */
  const edges = new T.Frustum();
  const lens = new T.Matrix4();
  const watch = () =>
    edges.setFromProjectionMatrix(
      lens.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
  /** Copies the rows that are in view, and returns how many there are. */
  function inView(
    from: Float32Array,
    count: number,
    to: Float32Array,
    stride: number,
    /** Room for the drift of the view */
    spare = 0,
  ) {
    const planes = edges.planes.slice(0, 4);
    let kept = 0;
    for (let i = 0; i < count * stride; i += stride) {
      const box = stride === boxSize;
      const tall = box ? from[i + 4] : 0;
      const reach =
        spare +
        (box
          ? (from[i + 3] * Math.max(1, from[i + 11]) +
              tall +
              from[i + 5] * Math.max(1, from[i + 12])) /
              2 +
            Math.abs(from[i + 13]) +
            Math.abs(from[i + 14])
          : from[i + 3] * 1.2);
      const y = from[i + 1] + tall / 2;
      let seen = true;
      for (const { normal, constant } of planes)
        if (
          normal.x * from[i] +
            normal.y * y +
            normal.z * from[i + 2] +
            constant <
          -reach
        ) {
          seen = false;
          break;
        }
      if (!seen) continue;
      const at = kept++ * stride;
      for (let k = 0; k < stride; k++) to[at + k] = from[i + k];
    }
    return kept;
  }
  /** Leaves what stays out of view out of the picture. */
  const trims: (() => void)[] = [];
  function trim(
    { fill }: ReturnType<typeof copies>,
    data: Float32Array,
    count: number,
    stride: number,
  ) {
    const rows = new Float32Array(count * stride);
    trims.push(() => fill(rows, inView(data, count, rows, stride, 30), true));
  }
  function still(list: List, casts: boolean) {
    for (const kind of kinds) {
      const [data, count] = rowsOf(list, kind);
      if (!count) continue;
      const some = copies(shapes[kind], boxSize, shapeParts);
      const sorted = nearFirst(data, count);
      trim(some, sorted, count, boxSize);
      const mesh = add(some.geometry, inks[kind].solid);
      mesh.renderOrder = casts ? 2 : 3;
      if (!casts) continue;
      // Towers out of view still cast shadows into it.
      const all = copies(shapes[kind], boxSize, shapeParts);
      all.fill(sorted, count, true);
      shade(all.geometry, inks[kind], layers.still);
    }
    const green = copies(clump, leafSize, leafParts);
    trim(green, list.leaves, list.leafCount, leafSize);
    add(green.geometry, leaves.solid).renderOrder = casts ? 1 : 3;
    if (!casts) return;
    const all = copies(clump, leafSize, leafParts);
    all.fill(list.leaves, list.leafCount, true);
    shade(all.geometry, leaves, layers.still);
  }
  still(world.city, true);
  const distance = createList();
  buildCity(distance, true);
  still(distance, false);

  const moving = kinds.map((kind) => {
    const all = copies(shapes[kind], boxSize, shapeParts);
    add(all.geometry, inks[kind].solid);
    // Only the larger parts cast a shadow. Nobody sees that of a shoe.
    const large = copies(shapes[kind], boxSize, shapeParts);
    shade(large.geometry, inks[kind], layers.moving);
    let seen = new Float32Array(boxSize * 512);
    let rows = new Float32Array(boxSize * 512);
    return (list: List, shaded: boolean) => {
      const [data, count] = rowsOf(list, kind);
      if (seen.length < data.length) seen = new Float32Array(data.length);
      all.fill(seen, inView(data, count, seen, boxSize));
      let casts = 0;
      if (shaded) {
        if (rows.length < data.length) rows = new Float32Array(data.length);
        for (let i = 0; i < count * boxSize; i += boxSize) {
          const tall = data[i + 4];
          if (tall < 1.3 || data[i + 7] > 0.8) continue;
          if (data[i + 3] * tall * data[i + 5] < 24) continue;
          const to = casts++ * boxSize;
          for (let k = 0; k < boxSize; k++) rows[to + k] = data[i + k];
        }
      }
      large.fill(rows, casts);
    };
  });
  const lights = copies(card, lightSize, lightParts);
  add(lights.geometry, glowMaterial());

  let whole = new Uint32Array(1);
  let backdrop = new T.DataTexture(new Uint8Array(4), 1, 1);
  let horizon = 0;
  let painted = -Infinity;
  let shone = NaN;
  let cut = NaN;
  const focus = new T.Vector3();
  const spot = new T.Vector3();
  const color = (from: readonly number[], to: T.Color, by = 1) =>
    to.setRGB(
      (from[0] / 255) * by,
      (from[1] / 255) * by,
      (from[2] / 255) * by,
      T.SRGBColorSpace,
    );

  function resize(width: number, height: number) {
    if (canvas.width === width && canvas.height === height && horizon) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // A tall screen looks a little closer, at the corner of EDSA.
    const narrow = Math.min(1, Math.max(0, 1.5 - camera.aspect));
    camera.fov = 40 + narrow * 12;
    camera.updateProjectionMatrix();
    spot.set(312 + narrow * 60, 230, 350 - narrow * 40);
    focus.set(326 + narrow * 78, 0, -408);
    aim(0);
    for (const one of trims) one();
    // The sky reaches down to the row where the land stops. The city hides
    // everything below, so the texture ends there.
    const end = new T.Vector3(focus.x, 0, landEnd).project(camera);
    horizon = Math.max(8, Math.round((height / 2) * (1 - end.y)));
    const rows = Math.min(height, horizon + 7);
    backdrop.dispose();
    whole = new Uint32Array(width * rows);
    backdrop = new T.DataTexture(
      new Uint8Array(whole.buffer),
      width,
      rows,
      T.RGBAFormat,
    );
    backdrop.colorSpace = T.SRGBColorSpace;
    backdrop.magFilter = backdrop.minFilter = T.NearestFilter;
    backdrop.generateMipmaps = false;
    backdrop.flipY = true;
    backdrop.repeat.y = height / rows;
    backdrop.offset.y = 1 - height / rows;
    scene.background = backdrop;
    painted = -Infinity;
  }

  /** The view drifts as if someone shifted their weight at the window. */
  function aim(seconds: number) {
    camera.position.set(
      spot.x + Math.sin(seconds * 0.045) * 16,
      spot.y + Math.sin(seconds * 0.031) * 5,
      spot.z,
    );
    camera.lookAt(focus);
    camera.updateMatrixWorld();
    watch();
  }

  function light({ colors, dark, rain, hour }: View) {
    color(colors.skyLow, fog.color, 0.96);
    color(colors.skyMiddle, uniforms.uSky.value);
    uniforms.uAwake.value = awake(hour);
    uniforms.uDark.value = dark;
    uniforms.uSun.value = (1 - dark) * (1 - rain);
    const path = Math.min(0.94, Math.max(0.06, sunPath(hour))) * Math.PI;
    // A tower only casts a new shadow once the sun has moved a little.
    if (!(Math.abs(path - shone) < sunStep)) {
      shone = path;
      for (const sun of suns)
        sun.position
          // The sun rises on the right, over the villages in the east.
          .set(Math.cos(path) * 420, 170 + Math.sin(path) * 420, 300)
          .add(sun.target.position);
      suns[0].shadow.needsUpdate = true;
    }
    const clear = 1 - Math.max(dark * 0.75, rain * 0.75);
    color(colors.light, suns[0].color);
    suns[0].intensity = 0.4 + clear * 2;
    color(colors.light, sky.color);
    color(colors.light, sky.groundColor, 0.62);
    sky.intensity = 2.15 + dark * 0.9 + rain * 0.4;
  }

  /** Whether people and vehicles cast shadows on a device that can take it */
  let shaded = true;
  function paint(view: View) {
    const { dark, seconds, list } = view;
    uniforms.uTime.value = seconds;
    aim(seconds);
    // Clouds take a second to cross a pixel, so most frames keep the sky.
    if (Math.abs(seconds - painted) >= skyTime || view.cut !== cut) {
      paintSky(whole, canvas.width, whole.length / canvas.width, view);
      backdrop.needsUpdate = true;
      painted = seconds;
    }
    cut = view.cut;
    light(view);

    // Street lamps join the lights that move.
    for (const x of dark > 0 ? lampPosts : [])
      for (const z of [-190, -248])
        list.light(x, 1, z, 46, 0xffc27a, dark * 1.1);
    for (const fill of moving) fill(list, shaded);
    lights.fill(list.lights, list.lightCount);
    suns[1].shadow.needsUpdate = shaded;
    renderer.render(scene, camera);
  }

  return {
    canvas,
    resize,
    paint,
    /** Prepares the graphics card without holding up the desktop. */
    warm: () => renderer.compileAsync(scene, camera),
    /** Leaves out the shadows of moving things. The city keeps its own. */
    simplify() {
      shaded = false;
      uniforms.uMoving.value = 0;
    },
    dispose() {
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.remove();
      backdrop.dispose();
      scene.traverse((one) => {
        if (one instanceof T.Mesh) one.geometry.dispose();
      });
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
export type Solid = ReturnType<typeof createSolid>;
