import { height as ceilingY, length, sx, sz, width } from "./dimensions.js";
import { scene, loading, glossy, lit, views, free } from "./scene.js";
import { applyLayout } from "./lightmap.js";
import { seatAt } from "./seats.js";
import { ideas, materials, parse, show } from "./cat-furniture.js";
import { createPlay } from "./play/controls.js";
import { scale } from "./baked/lightmap.json";
import image_light from "./baked/lightmap.webp";
import layout from "./baked/layout.bin";
import * as T from "three/webgpu";
const $ = (s) => document.querySelector(s),
  cam = new T.PerspectiveCamera(72, 1, 0.025, 30);
// Startup: WebGPU renderer with automatic WebGL 2 fallback.
const renderer = new T.WebGPURenderer({
  canvas: $("canvas"),
  antialias: true,
  forceWebGL: !navigator.gpu,
});
renderer.toneMapping = T.AgXToneMapping;
renderer.toneMappingExposure = 2.8;
let dirty = true;
loading.onProgress = () => (dirty = true);
loading.onError = (url) =>
  console.error("An image did not load: " + url.slice(0, 80));
// What dark surfaces, and everything the baked light does not know, reflect.
const mirror = new T.CubeRenderTarget(256, { type: T.HalfFloatType });
const loaded = new Promise((done) => (loading.onLoad = done));

// Attach the pre-baked ray-traced light map. The image stores irradiance
// divided by scale; UV1 layouts are stored separately so packing matches.
async function illuminate() {
  if (!(await applyLayout(lit, layout))) {
    console.warn("The baked light does not fit this scene. Run npm run bake.");
    scene.add(new T.HemisphereLight(0xfff5e6, 0xbfa991, 3));
    return;
  }
  const map = await new T.TextureLoader().loadAsync(image_light);
  map.colorSpace = T.SRGBColorSpace;
  map.flipY = false;
  map.generateMipmaps = false;
  map.minFilter = T.LinearFilter;
  map.channel = 1;
  for (const { material } of lit) {
    material.lightMap = map;
    material.lightMapIntensity = scale;
  }
}
// Dark glossy surfaces show little baked light, so they mirror the room instead.
// It is captured once from standing height after every image has loaded.
function reflect() {
  const eye = new T.CubeCamera(0.05, 20, mirror);
  eye.position.set(0, 1.2, 0);
  eye.update(renderer, scene);
  for (const m of [...glossy, ...materials]) {
    m.envMap = mirror.texture;
    m.needsUpdate = true;
  }
  dirty = true;
}
// The camera while someone looks around. Playing as a character is in src/play.
let x,
  z,
  yaw,
  pitch,
  eye = 1.48;
const steep = (v) => Math.max(-1.46, Math.min(1.46, v));
function jump(i) {
  play.choose(null);
  [x, z, yaw, pitch] = views[i];
  eye = i === 3 ? 1.05 : i === 4 ? 1.15 : 1.48;
  play.hud.markView(i);
  dirty = true;
}
// Where each character starts, as x, z and the height to look for a floor from.
// The cat takes the place of the one in the hall.
const starts = {
  human: { at: [-0.3, 0.75, 0], heading: Math.PI },
  cat: { at: [1.35, 1.05, 0], heading: -1.9 },
};
const play = createPlay({
  ...{ T, cam, canvas: $("canvas"), root: scene, blob: true },
  parent: unstretched(scene),
  cast: {
    human: { label: "Person", icon: "walk", outfit: "pajamas" },
    cat: { label: "Cat", icon: "cat" },
  },
  enter: (who) => ({
    ...starts[who],
    ignore: who === "cat" ? ["cat"] : [],
    land: {
      limit: (x, z) => Math.abs(x) < width / 2 && Math.abs(z) < length / 2,
      ceiling: ceilingY,
      seatAt,
    },
  }),
  onChange(who) {
    scene.getObjectByName("cat").visible = who !== "cat";
    remember();
    dirty = true;
  },
  onFigure(materials) {
    for (const m of materials) m.envMap = mirror.texture;
  },
  groups: [
    {
      ...{ id: "cat", label: "Cat furniture", key: "F" },
      pick(idea) {
        choose(idea);
        remember();
      },
      items: Object.entries(ideas).map(([value, { name }]) => ({
        value,
        label: value === "none" ? "No cat furniture" : name,
        short:
          value === "none" ? "No ramp" : value === "behind" ? "Cat ramp" : name,
        icon: value === "none" ? "none" : "ramp",
      })),
    },
  ],
  views: ["Entry", "Guitar", "TV", "Low view", "Hall"],
  onView: jump,
  onDrag(dx, dy) {
    yaw -= dx * 0.004;
    pitch = steep(pitch - dy * 0.004);
    dirty = true;
  },
});
// The room is stretched sideways. Figures are made in metres.
function unstretched(scene) {
  const group = new T.Group();
  group.name = "player";
  group.scale.set(1 / sx, 1, 1 / sz);
  scene.add(group);
  return group;
}
// Cat furniture to try out. The address names the idea and the character, so that
// both can be shared.
let idea = "none";
function choose(next) {
  idea = next;
  show(scene, idea);
  play.hud.mark("cat", idea);
  play.changed();
  dirty = true;
}
function remember() {
  const parts = [
    ...(idea === "none" ? [] : ["cat=" + idea]),
    ...(play?.who ? ["as=" + play.who] : []),
  ];
  history.replaceState(null, "", "#" + parts.join("&"));
}
onhashchange = () => {
  const given = location.hash.slice(1);
  choose(parse(given));
  play.choose(new URLSearchParams(given).get("as"));
};
function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight, false);
  cam.aspect = innerWidth / innerHeight;
  cam.fov = cam.aspect < 1 ? 87 : 71;
  cam.updateProjectionMatrix();
  dirty = true;
}
// Render on demand when input, resize, or texture loading marks the frame dirty.
let prev = 0;
function frame(now) {
  const dt = Math.min(0.055, (now - prev) / 1000);
  prev = now;
  const { f, r, turn, tilt, lift, any } = play.input();
  if (play.who) {
    if (play.frame(dt)) dirty = true;
  } else if (any && !play.hud.open) {
    const v = dt * 1.37;
    yaw += dt * 1.7 * turn;
    pitch = steep(pitch + dt * tilt);
    const a = x + (v * (r * Math.cos(yaw) - f * Math.sin(yaw))) / sx,
      c = z - (v * (r * Math.sin(yaw) + f * Math.cos(yaw))) / sz;
    if (free(a, z)) x = a;
    if (free(x, c)) z = c;
    eye = Math.max(0.69, Math.min(ceilingY - 0.12, eye + dt * lift));
    dirty = true;
  }
  if (dirty) {
    if (!play.who) {
      cam.position.set(x * sx, eye, z * sz);
      cam.rotation.set(pitch, yaw, 0, "YXZ");
      // Where the viewer is, in metres, as src/play writes it for characters.
      renderer.domElement.dataset.at = cam.position
        .toArray()
        .map((v) => v.toFixed(3))
        .join(" ");
    }
    renderer.render(scene, cam);
    play.hud.drew(dt);
    dirty = false;
  }
  requestAnimationFrame(frame);
}
Promise.all([renderer.init(), illuminate(), loaded])
  .then(() => {
    // What is drawing, for the tests. WebGL looks slightly different.
    renderer.domElement.dataset.backend = renderer.backend.isWebGPUBackend
      ? "webgpu"
      : "webgl";
    onresize = resize;
    resize();
    reflect();
    jump(0);
    // After the reflection, so that nothing new appears in it.
    onhashchange();
    frame(0);
    $("output").remove();
  })
  .catch((e) => ($("output").textContent = e.message));
