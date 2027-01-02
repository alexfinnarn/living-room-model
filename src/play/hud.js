// The icons in the corner, the options and the hints at the bottom. Adapted from
// js/interface.js in Slop New York by Mr.doob, MIT (see LICENSE in this folder).
import style from "./hud.css";
import markup from "./hud.html";

const arrows = {
  ...{ ArrowUp: "up", ArrowDown: "down" },
  ...{ ArrowLeft: "left", ArrowRight: "right" },
};
const icon = (name, caption) =>
  `<svg class="icon" aria-hidden="true"><use href="#i-${name}"/></svg>` +
  (caption
    ? `<span class="hud-label" aria-hidden="true">${caption}</span>`
    : "");

// groups: [{ id, label, key, pick, items: [{ value, label, icon }] }]. Each shows
// what is on and unfolds to the rest. buttons: [{ id, label, key, icon, press }].
export function createHud({
  groups,
  buttons = [],
  views,
  onView,
  onCamera,
  onMenu,
}) {
  const sheet = document.createElement("style");
  sheet.textContent = style;
  // First, so that the page's own styles win.
  document.head.prepend(sheet);
  document.body.insertAdjacentHTML("beforeend", markup);
  const $ = (s) => document.querySelector(s),
    $$ = (s) => [...document.querySelectorAll(s)],
    button = (parent, name, label, inside) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = name;
      b.ariaLabel = b.title = label;
      b.innerHTML = inside;
      parent.append(b);
      return b;
    },
    mark = (all, on) => {
      for (const b of all) {
        b.classList.toggle("active", on(b));
        b.setAttribute("aria-pressed", on(b));
      }
    };

  for (const { id, label, items, pick } of groups) {
    const group = document.createElement("div");
    group.className = "quick-group";
    group.id = "quick-" + id;
    group.role = "group";
    group.ariaLabel = label;
    for (const item of items) {
      const b = button(
        group,
        "",
        item.label,
        icon(item.icon, item.short ?? item.label),
      );
      b.dataset.value = item.value;
      b.onclick = () => {
        pick(item.value);
        notify(item.label);
      };
    }
    $("#quick").append(group);
    // A mouse over a group unfolds it, and so does a tap on what is on. A click
    // this soon was aimed at the folded icon, not at the choice in its place.
    let since = 0;
    group.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse") return;
      group.classList.add("open");
      since = performance.now();
    });
    group.addEventListener("pointerleave", (e) => {
      if (e.pointerType === "mouse") group.classList.remove("open");
    });
    group.addEventListener(
      "click",
      (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        const on = b.classList.contains("active"),
          mouse = e.pointerType === "mouse";
        if (!mouse)
          group.classList.toggle(
            "open",
            on && !group.classList.contains("open"),
          );
        if (on || (mouse && performance.now() - since < 250))
          e.stopPropagation();
      },
      true,
    );
  }
  for (const { id, label, short, icon: name, press } of buttons) {
    const b = button(
      $("#quick"),
      "quick-button",
      label,
      icon(name, short ?? label),
    );
    b.id = id;
    b.onclick = press;
  }
  document.addEventListener(
    "pointerdown",
    (e) => {
      for (const group of $$(".quick-group"))
        if (!group.contains(e.target)) group.classList.remove("open");
    },
    true,
  );
  // A click must not leave the focus on a button, or the space bar would press it
  // again instead of jumping.
  document.addEventListener("click", (e) => {
    const b = e.target.closest?.("button");
    if (b && e.detail > 0) b.blur();
  });

  // A line at the bottom that fades by itself.
  let timer, guide;
  function hint(items, seconds) {
    const line = $("#hud-hint");
    line.replaceChildren(
      ...items.map(([key, action]) => {
        const item = document.createElement("span");
        if (key) {
          const kbd = document.createElement("kbd");
          kbd.textContent = key;
          item.append(kbd, " ");
        }
        item.append(action);
        return item;
      }),
    );
    line.classList.add("visible");
    clearTimeout(timer);
    timer = setTimeout(() => line.classList.remove("visible"), seconds * 1000);
  }
  const notify = (text) => open || hint([[null, text]], 2);

  // The options, over the scene.
  const menu = $("#menu");
  let open = false;
  function show(on) {
    if (open === on) return;
    open = on;
    menu.classList.toggle("hidden", !on);
    document.body.classList.toggle("menu-open", on);
    $("#hud-hint").classList.remove("visible");
    onMenu(on);
    if (on)
      menu.querySelector(".active, .choice").focus({ preventScroll: true });
    else if (menu.contains(document.activeElement))
      document.activeElement.blur();
  }
  $("#btn-menu").onclick = () => show(true);
  $("#menu-close").onclick = () => show(false);
  menu.addEventListener("click", (e) => {
    if (e.target === menu || e.target.classList.contains("menu-pane"))
      show(false);
  });
  views.forEach((name, i) => {
    const b = button(
      $("#menu-views"),
      "choice",
      name,
      `${name} <kbd>${i + 1}</kbd>`,
    );
    b.dataset.view = i;
    b.onclick = () => {
      onView(i);
      show(false);
    };
  });
  for (const b of $$("[data-camera]"))
    b.onclick = () => {
      onCamera(b.dataset.camera);
      show(false);
    };
  // To the nearest control in a direction.
  function moveFocus(way) {
    const all = [...menu.querySelectorAll("button, a")].filter(
        (o) => o.offsetParent,
      ),
      from = document.activeElement;
    if (!all.includes(from)) return all[0].focus();
    const centre = (o) => {
        const r = o.getBoundingClientRect();
        return [r.left + r.width / 2, r.top + r.height / 2];
      },
      [x, y] = centre(from),
      flat = way === "left" || way === "right",
      sign = way === "left" || way === "up" ? -1 : 1;
    let best,
      least = Infinity;
    for (const o of all) {
      const [u, v] = centre(o),
        along = sign * (flat ? u - x : v - y),
        score = along + Math.abs(flat ? v - y : u - x) * 3;
      if (o !== from && along > 4 && score < least) [best, least] = [o, score];
    }
    best?.focus();
  }

  const option = (id, on) => {
    $(id).setAttribute("aria-pressed", on);
    $(id + " .value").textContent = on ? "On" : "Off";
  };
  const toggleHud = () =>
      option("#opt-hud", !document.body.classList.toggle("hud-off")),
    toggleFps = () =>
      option("#opt-fps", !($("#hud-fps").hidden = !$("#hud-fps").hidden));
  $("#opt-hud").onclick = toggleHud;
  $("#opt-fps").onclick = toggleFps;

  // Returns whether the key was one of these, so that it does nothing else.
  function press(e) {
    if (e.key === "Escape") show(!open);
    else if (open && e.key === "Tab") {
      const all = [...menu.querySelectorAll("button, a")].filter(
        (o) => o.offsetParent,
      );
      if (!all.length) return true;
      e.preventDefault();
      const at = all.indexOf(document.activeElement);
      const next = (at + (e.shiftKey ? -1 : 1) + all.length) % all.length;
      all[next].focus();
    } else if (open && arrows[e.key]) {
      e.preventDefault();
      moveFocus(arrows[e.key]);
    } else if (e.repeat) return open;
    else if (e.key.toLowerCase() === "h") toggleHud();
    else if (e.key.toLowerCase() === "p") toggleFps();
    else return open;
    return true;
  }

  let drawn = 0,
    time = 0;
  return {
    ...{ press, notify },
    get open() {
      return open;
    },
    mark: (id, value) =>
      mark(
        $$(`#quick-${id} button`),
        (b) => b.dataset.value === String(value ?? ""),
      ),
    markView: (i) => mark($$("[data-view]"), (b) => +b.dataset.view === i),
    markCamera: (id) =>
      mark($$("[data-camera]"), (b) => b.dataset.camera === id),
    // The next choice in a group, for its key.
    next(id) {
      const all = $$(`#quick-${id} button`),
        at = all.findIndex((b) => b.classList.contains("active"));
      all[(at + 1) % all.length].click();
    },
    // The keys for a character. They show for a moment, and stay in the options.
    keys(own, shared, follow, touch) {
      for (const o of $$("[data-follow]")) o.hidden = !follow;
      $("#menu-keys").replaceChildren(
        ...[...own, ...shared].map(([key, action]) => {
          const line = document.createElement("div"),
            dt = document.createElement("dt"),
            dd = document.createElement("dd");
          dt.textContent = key;
          dd.textContent = action;
          line.append(dt, dd);
          return line;
        }),
      );
      guide = [...own, ["Esc", "Options"]];
      if (!touch && !open) hint(guide, 9);
    },
    // Counts pictures. The scene is only drawn when something changes, so this is
    // the rate while it does.
    drew(dt) {
      drawn++;
      time += dt;
      if (time < 0.25) return;
      $("#hud-fps").textContent = `${Math.round(drawn / time)} fps`;
      drawn = time = 0;
    },
  };
}
