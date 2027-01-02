import * as T from "three/webgpu";
import doorSide from "./textures/door-side.webp";
import windowSide from "./textures/window-side.webp";
import blankEnd from "./textures/blank-end.webp";
import cargo from "./textures/cargo-doors.webp";
import plywood from "./textures/plywood.webp";
import grass from "./textures/grass.webp";
import { door, width } from "./dimensions.js";
import { reflectance, summary } from "./estimate.js";
import { choices, parse, today } from "./options.js";
import { createWorld, free, standingAt, views } from "./scene.js";
import { skyPicture, sun } from "./site.js";

const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
const cam = new T.PerspectiveCamera(60, 1, 0.05, 900),
  scene = new T.Scene();
const renderer = new T.WebGPURenderer({
  canvas: $("canvas"),
  antialias: true,
  forceWebGL: !navigator.gpu,
});
// Keeps siding colors close to the ones chosen.
renderer.toneMapping = T.NeutralToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;

const lamp = new T.DirectionalLight(0xffffff, 1);
lamp.castShadow = true;
lamp.shadow.mapSize.set(2048, 2048);
lamp.shadow.normalBias = 0.03;
Object.assign(lamp.shadow.camera, {
  ...{ left: -9, right: 9, top: 8, bottom: -8, near: 5, far: 45 },
});
scene.add(lamp, lamp.target);
const lights = {
  cloudy: { lamp: 0.8, color: 0xfffaf2, sky: 2, exposure: 1 },
  sunny: { lamp: 4.6, color: 0xffeed6, sky: 1.15, exposure: 0.95 },
};
const skies = {};
function light(kind) {
  const { lamp: strength, color, sky, exposure } = lights[kind];
  skies[kind] ??= skyPicture(kind);
  // Light from the painted blue sky would turn every shaded wall blue, so the
  // cloudy sky lights the scene either way.
  skies.cloudy ??= skyPicture("cloudy");
  scene.background = skies[kind];
  scene.environment = skies.cloudy;
  scene.environmentIntensity = sky;
  lamp.intensity = strength;
  lamp.color.set(color);
  lamp.position.copy(sun[kind]).multiplyScalar(24);
  renderer.toneMappingExposure = exposure;
}

let world,
  state = parse(location.hash.slice(1)),
  dirty = true;

// The choices, shown as buttons. The page address always names the combination.
const panel = $("#options");
for (const [key, { label, values }] of Object.entries(choices)) {
  const row = document.createElement("div"),
    title = document.createElement("span");
  row.dataset.row = key;
  title.textContent = label;
  row.append(title);
  for (const [value, { name, color }] of Object.entries(values)) {
    const button = document.createElement("button");
    button.dataset.key = key;
    button.dataset.value = value;
    button.textContent = name;
    if (color !== undefined) {
      const swatch = document.createElement("i");
      swatch.style.background = "#" + color.toString(16).padStart(6, "0");
      button.prepend(swatch);
      const light = document.createElement("small");
      light.textContent = Math.round(reflectance(color));
      light.title = "Percent of light reflected (LRV)";
      button.append(light);
    }
    button.onclick = () => choose({ [key]: value });
    row.append(button);
  }
  panel.append(row);
}
const facts = document.createElement("p");
facts.setAttribute("aria-live", "polite");
panel.append(facts);
$("#toggle").onclick = () => document.body.classList.toggle("open");
function choose(change) {
  state = { ...state, ...change };
  const changed = Object.entries(state).filter(([k, v]) => v !== today[k]);
  history.replaceState(
    null,
    "",
    "#" + changed.map((pair) => pair.join("=")).join("&"),
  );
  apply();
}
function apply() {
  world.show(state);
  light(state.light);
  for (const b of $$("#options button")) {
    const on = state[b.dataset.key] === b.dataset.value;
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", on);
  }
  // Only show choices that change something.
  $('[data-row="color"]').hidden = state.finish === "none";
  $('[data-row="boards"]').hidden = state.finish !== "vinyl";
  facts.textContent = summary(state).join("\n");
  // A new part may now stand where the viewer is.
  if (!free(x, z, state)) jump(0);
  dirty = true;
}
onhashchange = () => {
  state = parse(location.hash.slice(1));
  apply();
};

let [x, z, yaw, pitch] = views[0],
  tall = 1.62;
const keys = new Set();
function jump(i) {
  [x, z, yaw, pitch] = views[i];
  tall = 1.62;
  $$("nav button").forEach((b, j) => b.classList.toggle("on", i === j));
  dirty = true;
}
$$("nav button").forEach((b, i) => (b.onclick = () => jump(i)));
onkeydown = (e) => {
  // Leave browser shortcuts alone.
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key.toLowerCase();
  keys.add(k);
  if (views[+k - 1]) jump(+k - 1);
  if (k === "h") document.body.classList.toggle("hide");
};
onkeyup = (e) => keys.delete(e.key.toLowerCase());
onblur = () => keys.clear();
const canvas = $("canvas"),
  steep = (v) => Math.max(-1.46, Math.min(1.46, v));
let px, py;
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId);
  [px, py] = [e.clientX, e.clientY];
};
canvas.onpointermove = (e) => {
  if (!canvas.hasPointerCapture(e.pointerId)) return;
  yaw -= (e.clientX - px) * 0.004;
  pitch = steep(pitch - (e.clientY - py) * 0.004);
  [px, py] = [e.clientX, e.clientY];
  dirty = true;
};
for (const b of $$("[data-k]")) {
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId);
    keys.add(b.dataset.k);
  };
  b.onlostpointercapture = () => keys.delete(b.dataset.k);
}
function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight, false);
  cam.aspect = innerWidth / innerHeight;
  cam.fov = cam.aspect < 1 ? 84 : 56;
  cam.updateProjectionMatrix();
  dirty = true;
}

let before = 0;
function frame(now) {
  const dt = Math.min(0.055, (now - before) / 1000);
  before = now;
  if (keys.size) {
    const f = keys.has("w") - keys.has("s"),
      r = keys.has("d") - keys.has("a"),
      step = (dt * 2.1) / Math.max(1, Math.hypot(f, r));
    yaw += dt * 1.7 * (keys.has("arrowleft") - keys.has("arrowright"));
    pitch = steep(pitch + dt * (keys.has("arrowup") - keys.has("arrowdown")));
    const a = x + step * (r * Math.cos(yaw) - f * Math.sin(yaw)),
      c = z - step * (r * Math.sin(yaw) + f * Math.cos(yaw));
    if (free(a, z, state)) x = a;
    if (free(x, c, state)) z = c;
    tall = Math.max(
      0.3,
      Math.min(6, tall + dt * (keys.has("e") - keys.has("q"))),
    );
    dirty = true;
  }
  if (dirty) {
    draw();
    dirty = false;
  }
  requestAnimationFrame(frame);
}
function draw() {
  // The glass door opens as someone comes close.
  const gap = Math.hypot(x - door.x, z - width / 2);
  world.swing(Math.max(0, Math.min(1, (2 - gap) / 0.9)));
  const high = Math.abs(z) < width / 2 + 0.05 && Math.abs(x) < 6 ? 2.2 : 6;
  cam.position.set(x, standingAt(x, z) + Math.min(tall, high), z);
  cam.rotation.set(pitch, yaw, 0, "YXZ");
  renderer.render(scene, cam);
}

const load = async (url) => {
  const map = await new T.TextureLoader().loadAsync(url);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
};
async function start() {
  const urls = { doorSide, windowSide, blankEnd, cargo, plywood, grass },
    maps = await Promise.all(Object.values(urls).map(load));
  await renderer.init();
  const pictures = Object.fromEntries(
    Object.keys(urls).map((name, i) => [name, maps[i]]),
  );
  pictures.plywood.wrapS = pictures.plywood.wrapT = T.MirroredRepeatWrapping;
  world = createWorld(pictures);
  scene.add(world.root);
  jump(0);
  apply();
  onresize = resize;
  resize();
  frame(0);
  $("output").remove();
}
start().catch((e) => ($("output").textContent = e.message));
