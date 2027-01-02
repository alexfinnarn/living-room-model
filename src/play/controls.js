// Lets someone look around, or play as a character that the camera follows. The
// thumbstick, corner icons, options and the way a character steers come from Slop
// New York by Mr.doob, https://github.com/mrdoob/slop-newyork, MIT (see LICENSE).
//
// The page moves its own camera while someone looks around, from what `input()`
// says. It calls `frame` for every picture, and draws when told to.
import { bodies, createBody, createSolids } from "./body.js";
import { createFigure } from "./figures.js";
import { createHud } from "./hud.js";
import { findSeat } from "./seat.js";
import { TouchControls } from "./touch-controls.js";

const guides = {
  look: [
    ["W A S D", "Walk"],
    ["Drag", "Look"],
    ["Q E", "Height"],
  ],
  walks: [
    ["W S", "Walk"],
    ["A D", "Turn"],
    ["Shift", "Run"],
    ["Space", "Jump"],
  ],
  person: [
    ["W S", "Walk"],
    ["A D", "Turn"],
    ["Shift", "Run"],
    ["Space", "Jump"],
    ["R", "Sit"],
  ],
  flies: [
    ["W S", "Fly"],
    ["A D", "Turn"],
    ["E", "Up"],
    ["Q", "Down"],
    ["Shift", "Fast"],
  ],
};
const cameras = { chase: "Chase", action: "Low angle", pov: "First person" };
// An angle the short way round.
const nearest = (v) => Math.atan2(Math.sin(v), Math.cos(v));
const clamp = (v, low, high) => Math.max(low, Math.min(high, v));

export function createPlay({
  T,
  cam,
  canvas,
  // Solid parts are looked for under `root`. The figure is added to `parent`.
  root,
  parent = root,
  // Who to offer: { human: { label, icon, outfit } }.
  cast,
  // For a character: { at: [x, z, height to look for a floor from], heading,
  // ignore, land }, as createBody and createSolids want them.
  enter,
  // Called with the new character, or null for looking around.
  onChange = () => {},
  // Called with the materials of a new figure.
  onFigure = () => {},
  // Draws a soft shadow, for a scene whose lights cast none.
  blob = false,
  // The page's own icons, as createHud wants them.
  groups = [],
  buttons = [],
  // Names of fixed views, and what to do when one is picked.
  views,
  onView,
  // A drag of the picture while looking around.
  onDrag,
}) {
  const keys = new Set(),
    touch = {},
    on = (...names) => names.some((k) => keys.has(k));
  let who = null,
    body,
    figure,
    shadow,
    land = {},
    stale = false,
    camera = "chase",
    // Which way it faces, from +Z toward +X, and how fast it goes and turns.
    heading = 0,
    speed = 0,
    strafe = 0,
    turning = 0,
    // The camera, around the character.
    orbit = 0,
    tilt = 0.2,
    zoom = 1,
    resting = 0,
    back = 0,
    high = 0,
    // Where it sits, and how far it has sat down, from 0 to 1.
    seat = null,
    sat = 0,
    wasDown = 0,
    dirty = false;

  const still = () => {
    keys.clear();
    pad?.reset();
    for (const k in touch) touch[k] = 0;
  };
  const hud = createHud({
    groups: [
      {
        ...{ id: "as", label: "Play as" },
        pick: (value) => choose(value || null),
        items: [
          { value: "", label: "Look around", short: "Look", icon: "eye" },
          ...Object.entries(cast).map(([value, { label, short, icon }]) => ({
            ...{ value, label, short, icon },
          })),
        ],
      },
      ...groups,
    ],
    ...{ buttons, views, onView },
    onCamera: aim,
    onMenu(open) {
      still();
      pad.setEnabled(!open);
    },
  });
  const pad = new TouchControls({
    setTouchInput: (action, value) => (touch[action] = Number(value)),
    clearTouchInput: () => {
      for (const k in touch) touch[k] = 0;
    },
  });
  const canSit = () => who === "human" && cast[who]?.sit !== false,
    kind = () =>
      !who
        ? "look"
        : bodies[who].flies
          ? "flies"
          : canSit()
            ? "person"
            : "walks",
    guide = () => {
      const pov = !!who && camera === "pov",
        own = !who
          ? [...guides.look, ["C", "Play as"], [`1–${views.length}`, "Views"]]
          : pov
            ? [
                ["W A S D", bodies[who].flies ? "Fly" : "Walk"],
                ["Drag", "Look"],
                ...(bodies[who].flies
                  ? [
                      ["E", "Up"],
                      ["Q", "Down"],
                      ["Shift", "Fast"],
                    ]
                  : [
                      ["Shift", "Run"],
                      ["Space", "Jump"],
                      ...(canSit() ? [["R", "Sit"]] : []),
                    ]),
              ]
            : guides[kind()],
        shared = [
          ...(who
            ? [
                ...(pov ? [] : [["Drag", "Look around"]]),
                ["Wheel", "Zoom"],
                ["V", "Next camera"],
              ]
            : [["Arrows", "Turn"]]),
          ...(who ? [["C", "Play as"]] : []),
          ...[...groups, ...buttons].map(({ key, label }) => [key, label]),
          ...(who ? [[`1 to ${views.length}`, "Views"]] : []),
        ];
      hud.keys(own, shared, !!who, pad.available);
    };
  pad.onAvailabilityChange = guide;
  function aim(next) {
    if (next === "pov" && who && camera !== "pov") {
      heading += orbit;
      orbit = 0;
    }
    camera = next;
    if (seat) orbit = camera === "pov" ? 0 : 2.5;
    if (who) {
      guide();
      pad.setMode(kind(), camera === "pov");
    }
    hud.markCamera(camera);
    dirty = true;
  }
  aim(camera);

  addEventListener("keydown", (e) => {
    // Leave browser shortcuts, sliders and focused buttons alone.
    if (e.metaKey || e.ctrlKey || e.altKey || e.target.matches?.("input"))
      return;
    if (hud.press(e)) {
      if (e.key.startsWith("Arrow")) e.preventDefault();
      return;
    }
    if (e.key === " " && e.target.matches?.("button, a")) return;
    const k = e.key.toLowerCase();
    keys.add(k);
    if (e.repeat) return;
    const group = groups.find(({ key }) => key.toLowerCase() === k);
    if (k === "r" && canSit()) rest();
    else if (k === "c") hud.next("as");
    else if (group) hud.next(group.id);
    else if (views[+k - 1]) onView(+k - 1);
    else if (k === "v" && who) {
      const ids = Object.keys(cameras);
      aim(ids[(ids.indexOf(camera) + 1) % ids.length]);
      hud.notify(cameras[camera]);
    } else buttons.find(({ key }) => key.toLowerCase() === k)?.press();
  });
  addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
  addEventListener("blur", still);
  document.addEventListener("visibilitychange", still);

  // One finger or the mouse looks around, and two fingers or the wheel zoom.
  const pointers = new Map(),
    nearer = (v) => {
      zoom = clamp(v, 0.45, 2.4);
      dirty = true;
    },
    apart = () => {
      const [a, b] = [...pointers.values()];
      return Math.hypot(a.x - b.x, a.y - b.y);
    };
  canvas.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || pointers.size > 1) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const before = pointers.size > 1 && apart(),
      [dx, dy] = [e.clientX - p.x, e.clientY - p.y];
    Object.assign(p, { x: e.clientX, y: e.clientY });
    if (before && who) nearer((zoom * before) / Math.max(1, apart()));
    else if (!who) onDrag(dx, dy);
    else if (camera === "pov" && !seat) {
      heading -= dx * 0.0065;
      tilt = clamp(tilt + dy * 0.005, -0.9, 1.3);
      orbit = 0;
    } else {
      orbit -= dx * 0.0065;
      tilt = clamp(tilt + dy * 0.005, -0.9, 1.3);
      resting = 4;
    }
    dirty = true;
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"])
    canvas.addEventListener(type, (e) => pointers.delete(e.pointerId));
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (!who) return;
      e.preventDefault();
      nearer(zoom + e.deltaY * 0.001);
    },
    { passive: false },
  );

  // What the keys and the thumbstick ask for, each from -1 to 1.
  function input() {
    const t = (name) => touch[name] ?? 0,
      f = clamp(on("w") - on("s") + t("forward") - t("backward"), -1, 1),
      r = clamp(on("d") - on("a") + t("right") - t("left"), -1, 1),
      far = Math.max(1, Math.hypot(f, r)),
      asked = {
        ...{ f: f / far, r: r / far },
        turn: on("arrowleft") - on("arrowright"),
        tilt: on("arrowup") - on("arrowdown"),
        lift: clamp(on("e") - on("q") + t("up") - t("down"), -1, 1),
      };
    return { ...asked, any: Object.values(asked).some((v) => v !== 0) };
  }

  // Sits down nearby, or gets up again.
  function rest() {
    dirty = true;
    if (seat) return rise();
    const found = findSeat(body, heading, land);
    if (!found) return hud.notify("Nowhere to sit within reach");
    seat = found;
    speed = strafe = turning = 0;
    // Seen from in front, because there is a wall or a cushion behind.
    orbit = camera === "pov" ? 0 : 2.5;
    resting = 0;
    const inches = (v) => Math.round((v - body.me.y) / 0.0254) + " in";
    hud.notify(
      `${found.up ? `Feet up at ${inches(found.feet)}` : "Feet on the floor"}, seat at ${inches(found.seat)}, ${found.back === null ? "nothing to lean on" : "leaning back"}`,
    );
  }
  function rise() {
    orbit = 0;
    seat = { ...seat, leaving: true };
  }

  function rebuild(at) {
    const place = enter(who);
    ({ land } = place);
    root.updateMatrixWorld(true);
    body = createBody(
      bodies[who],
      createSolids(T, root, [...place.ignore, "player"]),
      land,
    );
    stale = false;
    return body.put(...at);
  }
  function choose(next) {
    if (!Object.hasOwn(cast, next ?? "")) next = null;
    const change = next !== who;
    hud.mark("as", next);
    if (!change) return;
    for (const o of [figure?.group, shadow]) o?.removeFromParent();
    figure?.dispose();
    figure = shadow = body = null;
    who = next;
    still();
    onChange(who);
    pad.setMode(kind(), !!who && camera === "pov");
    guide();
    dirty = true;
    if (!who) return;
    hud.markView(-1);
    const start = enter(who);
    rebuild(start.at);
    heading = start.heading;
    speed = strafe = turning = orbit = resting = sat = 0;
    seat = null;
    tilt = 0.2;
    zoom = 1;
    high = body.me.y;
    back = bodies[who].back;
    figure = createFigure(T, who, cast[who].outfit);
    onFigure(figure.materials);
    parent.add(figure.group);
    if (blob) parent.add((shadow = softShadow(T, bodies[who].width * 1.7)));
  }

  // Moves for a moment. Returns whether the picture has to be drawn again.
  function frame(dt) {
    if (!who || hud.open) return false;
    const spec = bodies[who];
    if (stale) {
      // Something was added or moved. Step aside if it is now in the way.
      const { x, y, z } = body.me;
      if (!rebuild([x, z, y])) rebuild(enter(who).at);
      // What it sat on may be gone.
      seat = null;
      sat = 0;
      dirty = true;
    }
    const { me } = body,
      asked = input(),
      { turn, tilt: nod, lift } = asked,
      // Someone sitting gets up before walking off.
      [f, r] = seat ? [0, 0] : [asked.f, asked.r],
      // The thumbstick goes from a walk, halfway out, to a run.
      analog = touch.forward && !on("w"),
      pace =
        f < 0
          ? spec.walk * 0.7 * f
          : on("shift") || touch.sprint
            ? spec.run * f
            : analog && f > 0.5
              ? spec.walk + (spec.run - spec.walk) * (f - 0.5) * 2
              : analog
                ? spec.walk * 2 * f
                : spec.walk * f,
      ease = (rate) => 1 - Math.exp(-dt * rate),
      jump = !!touch.up || on(" ");
    if (canSit() && touch.down && !wasDown) rest();
    wasDown = touch.down;
    if (seat && !seat.leaving && (asked.f || asked.r || jump)) rise();
    if (seat) {
      sat = clamp(sat + (seat.leaving ? -dt : dt) / 0.7, 0, 1);
      dirty ||= sat < 1;
      if (seat.leaving && sat === 0) seat = null;
    }
    const pov = camera === "pov";
    speed += (pace - speed) * ease(9);
    if (Math.abs(speed) < 0.01 && !f) speed = 0;
    if (pov && !seat) {
      const sideAnalog = touch.right && !on("d"),
        sideLeft = touch.left && !on("a"),
        sideMag = Math.abs(r),
        sidePace =
          (sideAnalog || sideLeft) && sideMag > 0.5
            ? (spec.walk + (spec.run - spec.walk) * (sideMag - 0.5) * 2) *
              Math.sign(r)
            : on("shift") || touch.sprint
              ? spec.run * r
              : sideAnalog || sideLeft
                ? spec.walk * 2 * r
                : spec.walk * r;
      strafe += (sidePace - strafe) * ease(9);
      if (Math.abs(strafe) < 0.01 && !r) strafe = 0;
      turning = 0;
      heading += turn * 1.7 * dt;
      orbit = 0;
    } else {
      strafe = 0;
      turning += (-2.6 * r - turning) * ease(14);
      if (Math.abs(turning) < 0.01 && !r) turning = 0;
      heading += turning * dt;
      orbit += turn * 1.7 * dt;
    }
    tilt = clamp(tilt - nod * dt, -0.9, 1.3);
    if (turn || nod) resting = 4;
    // After a drag, the camera settles behind it again once it walks on.
    if (pointers.size === 0) resting = Math.max(0, resting - dt);
    if (!pov && !resting && Math.abs(speed) > 0.1) {
      orbit -= Math.round(orbit / (2 * Math.PI)) * 2 * Math.PI;
      orbit -= orbit * ease(2.2);
    }
    const was = me.y,
      gone = body.move(dt, {
        x: Math.sin(heading) * speed - Math.cos(heading) * strafe,
        z: Math.cos(heading) * speed + Math.sin(heading) * strafe,
        climb: spec.flies ? clamp(lift + on(" "), -1, 1) : 0,
        jump: jump && !seat,
      });
    // Steps and the grips on a ramp would shake the camera.
    high += (me.y - high) * ease(14);
    if (Math.abs(me.y - high) < 0.0005) high = me.y;
    const legs = figure.animate(dt, {
        gone: gone * Math.sign(speed || 1) || Math.abs(turning) * dt * 0.1,
        speed: Math.max(gone / (dt || 1), Math.abs(turning) * 0.1),
        standing: me.standing || !!spec.flies,
        ...{ seat, sat },
      }),
      sliding = follow(ease);
    const redraw =
      dirty ||
      speed ||
      strafe ||
      turning ||
      turn ||
      nod ||
      legs ||
      sliding ||
      figure.busy ||
      was !== me.y ||
      high !== me.y;
    dirty = false;
    return !!redraw;
  }

  // Behind the character, as far as there is room.
  function follow(ease) {
    const spec = bodies[who],
      { me } = body,
      // Halfway down, it is halfway between where it stood and the seat.
      part = sat * sat * (3 - 2 * sat),
      mix = (a, b) => a + (b - a) * part,
      at = {
        x: mix(me.x, seat?.x ?? me.x),
        z: mix(me.z, seat?.z ?? me.z),
        facing: heading + part * nearest((seat?.heading ?? heading) - heading),
      },
      pov = camera === "pov",
      low = camera === "action",
      yaw = at.facing + orbit + (low ? 0.45 : 0),
      down = pov ? tilt - 0.2 : low ? 0.02 : tilt,
      top = mix(
        high + spec.eye * (low ? 0.6 : 1),
        (seat?.seat ?? high) + 0.44 * spec.height,
      ),
      // A phone held upright shows less to the sides, so it stays farther back.
      want = spec.back * zoom * Math.min(1, cam.aspect) ** -0.3,
      way = [
        -Math.sin(yaw) * Math.cos(down),
        Math.sin(down),
        -Math.cos(yaw) * Math.cos(down),
      ],
      spot = (d) => [at.x + way[0] * d, top + way[1] * d, at.z + way[2] * d];
    let far = 0;
    if (!pov)
      for (let d = 0.03; d <= want; d += 0.03) {
        const [x, y, z] = spot(d);
        if (body.solids.hit(x, z, 0.04, y - 0.04, y + 0.04)) break;
        if (y < (land.ground?.(x, z) ?? -Infinity) + 0.06) break;
        far = d;
      }
    const before = back;
    // In at once, and out again gently.
    back = far < back ? far : back + (far - back) * ease(5);
    if (Math.abs(far - back) < 0.002) back = far;
    const { group } = figure;
    // Too close to see past it, so look through its eyes.
    group.visible = back > spec.width * 0.9;
    group.position.set(at.x, mix(high, figure.rests(seat) ?? high), at.z);
    group.rotation.order = "YXZ";
    group.rotation.y = at.facing;
    if (shadow) {
      const floor = body.below();
      shadow.visible = group.visible && !sat && Number.isFinite(floor);
      shadow.position.set(me.x, floor + 0.006, me.z);
      shadow.material.opacity = Math.max(0.1, 1 - (high - floor) / 1.5);
    }
    // For tests, and for anyone curious.
    canvas.dataset.at = [at.x, high, at.z].map((v) => v.toFixed(2)).join(" ");
    cam.position.set(...spot(back));
    cam.rotation.set(-down, yaw + Math.PI, 0, "YXZ");
    return back !== before;
  }

  hud.mark("as", "");
  guide();
  return {
    ...{ hud, input, choose, frame },
    get who() {
      return who;
    },
    get me() {
      return body?.me;
    },
    // The scene changed, so look at what is solid again before the next step.
    changed: () => (stale = true),
  };
}

function softShadow(T, size) {
  const picture = document.createElement("canvas");
  picture.width = picture.height = 64;
  const g = picture.getContext("2d"),
    fade = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  fade.addColorStop(0, "#000a");
  fade.addColorStop(1, "#0000");
  g.fillStyle = fade;
  g.fillRect(0, 0, 64, 64);
  const mesh = new T.Mesh(
    new T.PlaneGeometry(size, size).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(picture),
      transparent: true,
      depthWrite: false,
    }),
  );
  mesh.name = "player";
  return mesh;
}
