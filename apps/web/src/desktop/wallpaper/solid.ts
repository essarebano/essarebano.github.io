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

/**
 * Boxes stay as plain numbers. The graphics card places them, colors them and
 * draws their windows, so a frame only copies one array.
 */
function paintBoxes(uniforms: Record<string, T.IUniform>) {
  const place = (shader: T.WebGLProgramParametersWithUniforms) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute vec3 center;
attribute vec3 size;
attribute vec4 ink;
attribute float seed;
flat varying vec4 vInk;
flat varying float vSeed;
varying vec3 vSpot;
varying vec3 vSide;`,
      )
      .replace(
        '#include <begin_vertex>',
        `vec3 transformed = position * size + center + vec3(0.0, size.y * 0.5, 0.0);
vInk = ink;
vSeed = seed;
vSide = normal;
vSpot = (position + 0.5) * size;`,
      );
  };
  const solid = new T.MeshLambertMaterial();
  solid.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    place(shader);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
flat varying vec4 vInk;
flat varying float vSeed;
varying vec3 vSpot;
varying vec3 vSide;
uniform float uAwake;
uniform float uDark;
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
  lit = on * mix(vec3(1.0, 0.62, 0.24), vec3(0.55, 0.76, 0.9), step(0.8, chance(room.yx + vSeed))) * pane * min(1.0, uDark * 1.4 + 0.1) * 0.75;
}`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `totalEmissiveRadiance = diffuseColor.rgb * shine + lit;
diffuseColor.rgb *= 1.0 - shine;`,
      )
      .replace('#include <dithering_fragment>', dither);
  };
  const shadow = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
  shadow.onBeforeCompile = place;
  return { solid, shadow };
}
// Fewer shades and an ordered pattern keep the look of pixel art.
const dither = `
const float steps[16] = float[16](${pattern.map((step) => step.toFixed(5)).join(', ')});
ivec2 grid = ivec2(gl_FragCoord.xy) & 3;
gl_FragColor.rgb = floor(gl_FragColor.rgb * 26.0 + steps[grid.y * 4 + grid.x]) / 26.0;`;

function paintLeaves() {
  const place = (shader: T.WebGLProgramParametersWithUniforms) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute vec4 clump;
attribute float leaf;
flat varying float vLeaf;`,
      )
      .replace(
        '#include <begin_vertex>',
        `vLeaf = leaf;
vec3 transformed = position * clump.w * (1.0 + 0.16 * sin(position.x * 9.0 + clump.x) * cos(position.z * 8.0 + clump.z)) + clump.xyz;`,
      );
  };
  const solid = new T.MeshLambertMaterial({ flatShading: true });
  solid.onBeforeCompile = (shader) => {
    place(shader);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
flat varying float vLeaf;
${unpack}`,
      )
      .replace('#include <color_fragment>', 'diffuseColor.rgb = unpack(vLeaf);')
      .replace('#include <dithering_fragment>', dither);
  };
  const shadow = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
  shadow.onBeforeCompile = place;
  return { solid, shadow };
}

/** A flat pool on the ground, or a round halo for lamps in the air */
const glowMaterial = () =>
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

/** One geometry whose copies read their place from a growing array */
function copies(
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
const boxParts = [
  ['center', 3, 0],
  ['size', 3, 3],
  ['ink', 4, 6],
  ['seed', 1, 10],
] as const;
const leafParts = [
  ['clump', 4, 0],
  ['leaf', 1, 4],
] as const;
const lightParts = [
  ['clump', 4, 0],
  ['leaf', 2, 4],
] as const;

/** The same city through a camera on a high floor */
export function createSolid(
  world: World,
  context: WebGL2RenderingContext,
  lost: () => void,
) {
  const canvas = context.canvas as HTMLCanvasElement;
  const renderer = new T.WebGLRenderer({ canvas, context });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  canvas.addEventListener('webglcontextlost', lost);

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(36, 1, 20, 3200);
  const fog = new T.Fog(0xffffff, 620, 2300);
  scene.fog = fog;
  const sky = new T.HemisphereLight(0xffffff, 0x8a8f98, 1);
  const sun = new T.DirectionalLight(0xffffff, 1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.6;
  Object.assign(sun.shadow.camera, {
    left: -460,
    right: 460,
    top: 330,
    bottom: -330,
    near: 10,
    far: 1500,
  });
  sun.target.position.set(320, 0, -190);
  scene.add(sky, sun, sun.target);

  const uniforms = {
    uAwake: { value: 0 },
    uDark: { value: 0 },
    uSky: { value: new T.Color() },
  };
  const boxes = paintBoxes(uniforms);
  const leaves = paintLeaves();
  const cube = new T.BoxGeometry(1, 1, 1);
  const ball = new T.IcosahedronGeometry(1, 1);
  const card = new T.PlaneGeometry(2, 2);
  function add(
    geometry: T.BufferGeometry,
    material: T.Material,
    shadow?: T.Material,
    casts = true,
  ) {
    const mesh = new T.Mesh(geometry, material);
    mesh.frustumCulled = false;
    if (shadow) {
      mesh.customDepthMaterial = shadow;
      mesh.castShadow = casts;
      mesh.receiveShadow = true;
    }
    scene.add(mesh);
  }
  function still(list: List, casts: boolean) {
    const walls = copies(cube, boxSize, boxParts);
    walls.fill(list.boxes, list.boxCount, true);
    add(walls.geometry, boxes.solid, boxes.shadow, casts);
    const green = copies(ball, leafSize, leafParts);
    green.fill(list.leaves, list.leafCount, true);
    add(green.geometry, leaves.solid, leaves.shadow, casts);
  }
  still(world.city, true);
  const distance = createList();
  buildCity(distance, true);
  still(distance, false);
  const moving = copies(cube, boxSize, boxParts);
  add(moving.geometry, boxes.solid, boxes.shadow);
  const lights = copies(card, lightSize, lightParts);
  add(lights.geometry, glowMaterial());

  let whole = new Uint32Array(1);
  let backdrop = new T.DataTexture(new Uint8Array(4), 1, 1);
  let horizon = 0;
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
    spot.set(312 + narrow * 60, 230, 350 - narrow * 40);
    focus.set(326 + narrow * 78, 0, -408);
    aim(0);
    backdrop.dispose();
    whole = new Uint32Array(width * height);
    backdrop = new T.DataTexture(
      new Uint8Array(whole.buffer),
      width,
      height,
      T.RGBAFormat,
    );
    backdrop.colorSpace = T.SRGBColorSpace;
    backdrop.magFilter = backdrop.minFilter = T.NearestFilter;
    backdrop.generateMipmaps = false;
    backdrop.flipY = true;
    scene.background = backdrop;
    // The sky reaches down to the row where the land stops.
    const end = new T.Vector3(focus.x, 0, landEnd).project(camera);
    horizon = Math.max(8, Math.round((height / 2) * (1 - end.y)));
  }

  /** The view drifts as if someone shifted their weight at the window. */
  function aim(seconds: number) {
    camera.position.set(
      spot.x + Math.sin(seconds * 0.045) * 16,
      spot.y + Math.sin(seconds * 0.031) * 5,
      spot.z,
    );
    camera.lookAt(focus);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  let frame = 0;
  return {
    canvas,
    resize,
    paint(view: View) {
      const { colors, dark, rain, hour, seconds, list } = view;
      aim(seconds);
      paintSky(whole, canvas.width, horizon + 7, view);
      backdrop.needsUpdate = true;
      color(colors.skyLow, fog.color, 0.96);
      color(colors.skyMiddle, uniforms.uSky.value);
      uniforms.uAwake.value = awake(hour);
      uniforms.uDark.value = dark;

      const path = Math.min(0.94, Math.max(0.06, sunPath(hour)));
      const clear = 1 - Math.max(dark * 0.75, rain * 0.75);
      sun.position
        .set(
          -Math.cos(path * Math.PI) * 420,
          170 + Math.sin(path * Math.PI) * 420,
          300,
        )
        .add(sun.target.position);
      color(colors.light, sun.color);
      sun.intensity = 0.4 + clear * 2;
      color(colors.light, sky.color);
      color(colors.light, sky.groundColor, 0.62);
      sky.intensity = 2.15 + dark * 0.9 + rain * 0.4;

      // Street lamps join the lights that move.
      for (const x of dark > 0 ? lampPosts : [])
        for (const z of [-190, -248])
          list.light(x, 1, z, 46, 0xffc27a, dark * 1.1);
      moving.fill(list.boxes, list.boxCount);
      lights.fill(list.lights, list.lightCount);
      renderer.shadowMap.needsUpdate = frame++ % 2 === 0;
      renderer.render(scene, camera);
    },
    dispose() {
      canvas.removeEventListener('webglcontextlost', lost);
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
